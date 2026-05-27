import { supabase } from './supabaseClient';

// Initialize DB is a no-op on the live Supabase backend since tables are seeded via SQL.
export const initDB = async () => {
  return true;
};

// Retrieve stores
export const getStores = async () => {
  const { data, error } = await supabase
    .from('stores')
    .select('*')
    .order('name');
  if (error) {
    console.error('Error fetching stores:', error.message);
    return [];
  }
  return data || [];
};

// Retrieve suppliers
export const getSuppliers = async () => {
  const { data, error } = await supabase
    .from('suppliers')
    .select('*')
    .order('name');
  if (error) {
    console.error('Error fetching suppliers:', error.message);
    return [];
  }
  return data || [];
};

// Retrieve products with aggregated store stocks mapped to old format
export const getProducts = async () => {
  try {
    const { data: products, error: pErr } = await supabase
      .from('products')
      .select('*')
      .order('name');
      
    if (pErr) throw pErr;

    const { data: stock, error: sErr } = await supabase
      .from('product_stock')
      .select('*');

    if (sErr) throw sErr;

    return (products || []).map((p) => {
      const qtyMap = {};
      // Populate quantities for each store
      (stock || []).forEach((st) => {
        if (st.product_id === p.id) {
          qtyMap[st.store_id] = st.quantity;
        }
      });
      return {
        id: p.id,
        name: p.name,
        sku: p.sku,
        barcode: p.barcode,
        category: p.category,
        supplierId: p.supplier_id,
        costPrice: Number(p.cost_price),
        sellingPrice: Number(p.selling_price),
        expiryDate: p.expiry_date,
        lowStockThreshold: p.low_stock_threshold,
        quantities: qtyMap
      };
    });
  } catch (err) {
    console.error('Error in getProducts:', err.message);
    return [];
  }
};

// Retrieve audit logs
export const getLogs = async () => {
  const { data, error } = await supabase
    .from('logs')
    .select('*')
    .order('timestamp', { ascending: false });
    
  if (error) {
    console.error('Error fetching logs:', error.message);
    return [];
  }
  return (data || []).map((l) => ({
    id: l.id,
    productId: l.product_id,
    productName: l.product_name,
    storeId: l.store_id,
    storeName: l.store_name,
    type: l.type,
    qtyChanged: l.qty_changed,
    newQty: l.new_qty,
    operator: l.operator,
    notes: l.notes,
    timestamp: l.timestamp
  }));
};

// Retrieve unread alerts
export const getNotifications = async () => {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .order('timestamp', { ascending: false });

  if (error) {
    console.error('Error fetching notifications:', error.message);
    return [];
  }
  return (data || []).map((n) => ({
    id: n.id,
    productId: n.product_id,
    storeId: n.store_id,
    type: n.type,
    message: n.message,
    unread: n.unread,
    timestamp: n.timestamp
  }));
};

// Save / Edit Product details and branch quantities
export const saveProduct = async (product) => {
  const { id, name, sku, barcode, category, supplierId, costPrice, sellingPrice, expiryDate, lowStockThreshold, quantities } = product;
  const finalId = id || 'prod-' + Date.now();
  
  const productRow = {
    id: finalId,
    name,
    sku,
    barcode: barcode || null,
    category,
    supplier_id: supplierId || null,
    cost_price: Number(costPrice),
    selling_price: Number(sellingPrice),
    expiry_date: expiryDate || null,
    low_stock_threshold: Number(lowStockThreshold)
  };

  const { error: pErr } = await supabase.from('products').upsert(productRow);
  if (pErr) throw pErr;

  // Upsert quantities per branch
  if (quantities) {
    const stockRows = Object.entries(quantities).map(([storeId, qty]) => ({
      product_id: finalId,
      store_id: storeId,
      quantity: Number(qty)
    }));

    const { error: sErr } = await supabase.from('product_stock').upsert(stockRows);
    if (sErr) throw sErr;
  }

  return product;
};

// Delete Product from database
export const deleteProduct = async (id) => {
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', id);
  if (error) throw error;
};

// Save / Edit Supplier details
export const saveSupplier = async (supplier) => {
  const { id, name, email, phone, categories } = supplier;
  const finalId = id || 'sup-' + Date.now();

  const { error } = await supabase.from('suppliers').upsert({
    id: finalId,
    name,
    email,
    phone,
    categories: categories || []
  });

  if (error) throw error;
  return supplier;
};

// Mark notification alert as read
export const markNotificationRead = async (id) => {
  const { error } = await supabase
    .from('notifications')
    .update({ unread: false })
    .eq('id', id);
  if (error) console.error('Error marking notification read:', error.message);
};

// Delete all notifications
export const clearNotifications = async () => {
  const { error } = await supabase
    .from('notifications')
    .delete()
    .neq('id', 'dummy_value_to_allow_global_delete');
  if (error) console.error('Error clearing notifications:', error.message);
};

// Perform individual store adjustments (restock, deduct, damage, return)
export const adjustStock = async (productId, storeId, delta, type, notes, operator) => {
  try {
    // Select current stock level
    const { data: stockRow, error: sErr } = await supabase
      .from('product_stock')
      .select('quantity')
      .eq('product_id', productId)
      .eq('store_id', storeId)
      .maybeSingle();

    if (sErr) throw sErr;

    const currentQty = stockRow ? stockRow.quantity : 0;
    const newQty = currentQty + delta;

    if (newQty < 0) {
      return { success: false, error: 'Insufficient stock for this deduction' };
    }

    // Update quantity
    const { error: uErr } = await supabase
      .from('product_stock')
      .upsert({
        product_id: productId,
        store_id: storeId,
        quantity: newQty
      });

    if (uErr) throw uErr;

    // Fetch catalog name and branch name to write logs
    const { data: pData } = await supabase.from('products').select('name').eq('id', productId).single();
    const { data: sData } = await supabase.from('stores').select('name').eq('id', storeId).single();

    // Insert log entry
    const { error: lErr } = await supabase.from('logs').insert({
      id: 'log-' + Date.now() + Math.random().toString(36).substr(2, 5),
      product_id: productId,
      product_name: pData ? pData.name : 'Unknown Product',
      store_id: storeId,
      store_name: sData ? sData.name : 'Unknown Store',
      type,
      qty_changed: delta,
      new_qty: newQty,
      operator,
      notes
    });

    if (lErr) throw lErr;
    return { success: true };
  } catch (err) {
    console.error('Error in adjustStock:', err.message);
    return { success: false, error: err.message };
  }
};

// Transfer stock across store branches
export const transferStock = async (productId, fromStoreId, toStoreId, qty, operator, notes = '') => {
  try {
    // Fetch source stock
    const { data: fromStockRow, error: fsErr } = await supabase
      .from('product_stock')
      .select('quantity')
      .eq('product_id', productId)
      .eq('store_id', fromStoreId)
      .maybeSingle();

    if (fsErr) throw fsErr;

    const fromQty = fromStockRow ? fromStockRow.quantity : 0;
    if (fromQty < qty) {
      return { success: false, error: `Lacking sufficient stock in source branch. Available: ${fromQty}` };
    }

    // Fetch destination stock
    const { data: toStockRow, error: tsErr } = await supabase
      .from('product_stock')
      .select('quantity')
      .eq('product_id', productId)
      .eq('store_id', toStoreId)
      .maybeSingle();

    if (tsErr) throw tsErr;

    const toQty = toStockRow ? toStockRow.quantity : 0;

    const newFromQty = fromQty - qty;
    const newToQty = toQty + qty;

    // Update both branches
    const { error: u1 } = await supabase.from('product_stock').upsert({ product_id: productId, store_id: fromStoreId, quantity: newFromQty });
    const { error: u2 } = await supabase.from('product_stock').upsert({ product_id: productId, store_id: toStoreId, quantity: newToQty });
    
    if (u1) throw u1;
    if (u2) throw u2;

    // Fetch descriptions for logs
    const { data: pData } = await supabase.from('products').select('name').eq('id', productId).single();
    const { data: fromSData } = await supabase.from('stores').select('name').eq('id', fromStoreId).single();
    const { data: toSData } = await supabase.from('stores').select('name').eq('id', toStoreId).single();

    const pName = pData ? pData.name : 'Unknown Product';
    const fromSName = fromSData ? fromSData.name : 'Source';
    const toSName = toSData ? toSData.name : 'Destination';

    // Insert audit logs
    const { error: lErr } = await supabase.from('logs').insert([
      {
        id: 'log-' + Date.now() + 'a',
        product_id: productId,
        product_name: pName,
        store_id: fromStoreId,
        store_name: fromSName,
        type: 'transfer_out',
        qty_changed: -qty,
        new_qty: newFromQty,
        operator,
        notes: `Transferred to ${toSName}. ${notes}`
      },
      {
        id: 'log-' + Date.now() + 'b',
        product_id: productId,
        product_name: pName,
        store_id: toStoreId,
        store_name: toSName,
        type: 'transfer_in',
        qty_changed: qty,
        new_qty: newToQty,
        operator,
        notes: `Transferred from ${fromSName}. ${notes}`
      }
    ]);

    if (lErr) throw lErr;
    return { success: true };
  } catch (err) {
    console.error('Error in transferStock:', err.message);
    return { success: false, error: err.message };
  }
};

// AI Insights local analysis from Supabase datasets
export const getAIInsights = (selectedStoreId, products, stores, suppliers, logs) => {
  const insights = [];
  if (!products || !stores || !suppliers || !logs) return [];

  products.forEach((prod) => {
    const storeIdsToCheck = selectedStoreId === 'all' 
      ? stores.map(s => s.id) 
      : [selectedStoreId];

    storeIdsToCheck.forEach((storeId) => {
      const qty = prod.quantities[storeId] || 0;
      const currentStore = stores.find(s => s.id === storeId);
      if (!currentStore) return;
      
      // 1. Stock Outage & Internal Transfer recommendation
      if (qty === 0) {
        const surplusStore = stores.find((otherStore) => {
          if (otherStore.id === storeId) return false;
          const otherQty = prod.quantities[otherStore.id] || 0;
          return otherQty > (prod.lowStockThreshold * 2);
        });
        
        if (surplusStore) {
          insights.push({
            id: `insight-trans-${prod.id}-${storeId}`,
            type: 'transfer',
            priority: 'high',
            title: 'Internal Transfer Suggestion',
            description: `"${prod.name}" is OUT OF STOCK in ${currentStore.name}. However, ${surplusStore.name} has a surplus of ${prod.quantities[surplusStore.id]} units. Propose transferring 15 units to balance inventory.`,
            actionData: {
              productId: prod.id,
              fromStoreId: surplusStore.id,
              toStoreId: storeId,
              qty: 15
            }
          });
        }
      }

      // 2. Low Stock Reorder recommendation
      if (qty > 0 && qty <= prod.lowStockThreshold) {
        const supplier = suppliers.find(s => s.id === prod.supplierId);
        const supplierName = supplier ? supplier.name : 'associated vendor';
        
        insights.push({
          id: `insight-reorder-${prod.id}-${storeId}`,
          type: 'reorder',
          priority: 'medium',
          title: 'Restock Recommendation',
          description: `"${prod.name}" stock level in ${currentStore.name} is critical (${qty} / ${prod.lowStockThreshold} threshold). Propose reordering 40 units from ${supplierName}.`,
          actionData: {
            productId: prod.id,
            storeId: storeId,
            qty: 40,
            notes: 'Automated AI restock recommendation due to threshold alarm'
          }
        });
      }

      // 3. Expiry Warning recommendation
      if (prod.expiryDate) {
        const diffTime = new Date(prod.expiryDate) - new Date();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays > 0 && diffDays <= 120 && qty > 5) {
          insights.push({
            id: `insight-expiry-${prod.id}-${storeId}`,
            type: 'promo',
            priority: 'high',
            title: 'Inventory Expiry Warning',
            description: `"${prod.name}" in ${currentStore.name} has ${qty} units expiring on ${prod.expiryDate} (in ${diffDays} days). Suggest running a clearance campaign or bundle promotion to prevent waste.`,
            actionData: {
              productId: prod.id,
              storeId: storeId,
              notes: 'Clearance promotion for nearing expiry dates'
            }
          });
        }
      }
    });
  });
  
  // 4. Dead stock recommendation
  products.forEach(prod => {
    const storeIdsToCheck = selectedStoreId === 'all' ? stores.map(s => s.id) : [selectedStoreId];
    
    storeIdsToCheck.forEach(storeId => {
      const qty = prod.quantities[storeId] || 0;
      const currentStore = stores.find(s => s.id === storeId);
      if (!currentStore || qty < prod.lowStockThreshold * 1.5) return;
      
      const productLogs = logs.filter(l => l.productId === prod.id && l.storeId === storeId && l.type === 'deduct');
      if (productLogs.length === 0) {
        insights.push({
          id: `insight-dead-${prod.id}-${storeId}`,
          type: 'promo',
          priority: 'low',
          title: 'Dead Stock Optimization',
          description: `"${prod.name}" in ${currentStore.name} shows no sales records in logs, but holds a stock of ${qty} units. Suggest a 15% promotional discount.`,
          actionData: {
            productId: prod.id,
            storeId: storeId,
            notes: 'Dead stock clearance discount code proposal'
          }
        });
      }
    });
  });

  return insights;
};
