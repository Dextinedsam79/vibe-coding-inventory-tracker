import React, { useState, useEffect } from 'react';
import { getProducts, getSuppliers, saveProduct, deleteProduct, getStores } from '../utils/dbService';

export default function ProductManagementView({ activeStore, onRefresh }) {
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSupplier, setSelectedSupplier] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // add, edit
  const [currentProductId, setCurrentProductId] = useState(null);

  // Form Fields State
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState('Beverages');
  const [supplierId, setSupplierId] = useState('');
  const [costPrice, setCostPrice] = useState(0);
  const [sellingPrice, setSellingPrice] = useState(0);
  const [expiryDate, setExpiryDate] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState(10);
  const [initialQuantities, setInitialQuantities] = useState({}); // { storeId: qty }

  // Async load data
  const loadProductData = async () => {
    setLoading(true);
    try {
      const [prodList, supList, storeList] = await Promise.all([
        getProducts(),
        getSuppliers(),
        getStores()
      ]);
      setProducts(prodList);
      setSuppliers(supList);
      setStores(storeList);
      
      // Default supplier ID
      if (supList.length > 0 && !supplierId) {
        setSupplierId(supList[0].id);
      }
    } catch (err) {
      console.error('Error fetching products directory:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProductData();
  }, [activeStore]);

  // Search & Filter Logic
  const filteredProducts = products.filter((prod) => {
    const matchesSearch =
      prod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (prod.barcode && prod.barcode.includes(searchQuery));
      
    const matchesCategory = selectedCategory === 'all' || prod.category === selectedCategory;
    const matchesSupplier = selectedSupplier === 'all' || prod.supplierId === selectedSupplier;

    return matchesSearch && matchesCategory && matchesSupplier;
  });

  const categoriesList = ['Beverages', 'Electronics', 'Office Supplies', 'Grains', 'Health & Beauty', 'Household'];

  const openAddModal = () => {
    setModalMode('add');
    setCurrentProductId(null);
    setName('');
    setSku('SKU-' + Math.random().toString(36).substring(2, 6).toUpperCase() + '-' + Math.floor(100 + Math.random() * 900));
    setBarcode(Math.floor(1000000000 + Math.random() * 9000000000).toString());
    setCategory('Beverages');
    setSupplierId(suppliers[0]?.id || '');
    setCostPrice(1.00);
    setSellingPrice(2.00);
    setExpiryDate('');
    setLowStockThreshold(10);
    
    const qtys = {};
    stores.forEach(s => { qtys[s.id] = 10; });
    setInitialQuantities(qtys);
    
    setIsModalOpen(true);
  };

  const openEditModal = (prod) => {
    setModalMode('edit');
    setCurrentProductId(prod.id);
    setName(prod.name);
    setSku(prod.sku);
    setBarcode(prod.barcode || '');
    setCategory(prod.category);
    setSupplierId(prod.supplierId || '');
    setCostPrice(prod.costPrice);
    setSellingPrice(prod.sellingPrice);
    setExpiryDate(prod.expiryDate || '');
    setLowStockThreshold(prod.lowStockThreshold || 10);
    setInitialQuantities({ ...(prod.quantities || {}) });
    setIsModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!name || !sku || !supplierId) {
      alert('Please fill out all required fields.');
      return;
    }

    if (Number(sellingPrice) <= Number(costPrice)) {
      alert('Validation Error: Selling Price must exceed Cost Price.');
      return;
    }

    // Check SKU uniqueness for ADD mode
    if (modalMode === 'add' && products.some(p => p.sku.toLowerCase() === sku.toLowerCase())) {
      alert('Validation Error: SKU must be unique.');
      return;
    }

    const savedProduct = {
      id: currentProductId,
      name,
      sku,
      barcode,
      category,
      supplierId,
      costPrice: Number(costPrice),
      sellingPrice: Number(sellingPrice),
      expiryDate: expiryDate || null,
      lowStockThreshold: Number(lowStockThreshold),
      quantities: initialQuantities
    };

    try {
      await saveProduct(savedProduct);
      setIsModalOpen(false);
      loadProductData();
      onRefresh();
    } catch (err) {
      alert(`Save failed: ${err.message}`);
    }
  };

  const handleDeleteProduct = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete / archive "${name}"?`)) {
      try {
        await deleteProduct(id);
        loadProductData();
        onRefresh();
      } catch (err) {
        alert(`Delete failed: ${err.message}`);
      }
    }
  };

  const handleQtyChange = (storeId, value) => {
    setInitialQuantities(prev => ({
      ...prev,
      [storeId]: Math.max(0, parseInt(value) || 0)
    }));
  };

  if (loading) {
    return (
      <div style={{ padding: 'var(--space-2xl) 0', textAlign: 'center', color: 'var(--on-surface-variant)' }}>
        <h3 className="headline-sm">Querying product catalog...</h3>
        <p style={{ marginTop: 'var(--space-sm)' }}>Synchronizing with database...</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
      {/* Search & Filter section */}
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="form-input search-input"
            placeholder="Search products by SKU, name, or barcode..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <select
          className="branch-selector"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
        >
          <option value="all">All Categories</option>
          {categoriesList.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>

        <select
          className="branch-selector"
          value={selectedSupplier}
          onChange={(e) => setSelectedSupplier(e.target.value)}
        >
          <option value="all">All Suppliers</option>
          {suppliers.map(sup => (
            <option key={sup.id} value={sup.id}>{sup.name}</option>
          ))}
        </select>

        <button className="btn btn-primary" onClick={openAddModal}>
          ➕ Add Product
        </button>
      </div>

      {/* Product List Table */}
      <div className="widget-card">
        <div className="widget-header">
          <h3 className="widget-title">Product Catalog Inventory</h3>
          <span style={{ fontSize: '12px', color: 'var(--on-surface-variant)' }}>
            Showing {filteredProducts.length} products
          </span>
        </div>
        <div className="widget-content" style={{ padding: 0 }}>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Product Details</th>
                  <th>SKU / Barcode</th>
                  <th>Category</th>
                  <th>Supplier</th>
                  <th style={{ textAlign: 'right' }}>Stock Qty</th>
                  <th style={{ textAlign: 'right' }}>Cost</th>
                  <th style={{ textAlign: 'right' }}>Price</th>
                  <th>Expiry Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.length > 0 ? (
                  filteredProducts.map((prod) => {
                    let qty = 0;
                    if (activeStore === 'all') {
                      qty = Object.values(prod.quantities || {}).reduce((s, q) => s + q, 0);
                    } else {
                      qty = prod.quantities[activeStore] || 0;
                    }

                    const isOut = qty === 0;
                    const isLow = qty <= (prod.lowStockThreshold || 10);
                    
                    const supplierName = suppliers.find(s => s.id === prod.supplierId)?.name || 'N/A';

                    return (
                      <tr key={prod.id}>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <strong style={{ fontSize: '14px', color: 'var(--on-surface)' }}>{prod.name}</strong>
                            <span style={{ fontSize: '11px', color: 'var(--on-surface-variant)' }}>ID: {prod.id}</span>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span className="code-font">{prod.sku}</span>
                            <span className="code-font" style={{ fontSize: '11px', color: 'var(--on-surface-variant)' }}>{prod.barcode || 'No Barcode'}</span>
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-info">{prod.category}</span>
                        </td>
                        <td style={{ fontSize: '13px', color: 'var(--on-secondary-container)' }}>
                          {supplierName}
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: '600' }} className="code-font">
                          {qty}
                        </td>
                        <td style={{ textAlign: 'right' }} className="code-font">
                          ${prod.costPrice.toFixed(2)}
                        </td>
                        <td style={{ textAlign: 'right' }} className="code-font">
                          ${prod.sellingPrice.toFixed(2)}
                        </td>
                        <td style={{ color: prod.expiryDate && new Date(prod.expiryDate) < new Date() ? 'var(--error)' : 'inherit' }}>
                          {prod.expiryDate ? new Date(prod.expiryDate).toLocaleDateString() : 'N/A'}
                        </td>
                        <td>
                          {isOut ? (
                            <span className="badge badge-danger">Out of Stock</span>
                          ) : isLow ? (
                            <span className="badge badge-warning">Low Stock</span>
                          ) : (
                            <span className="badge badge-success">In Stock</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
                            <button
                              className="btn btn-ghost"
                              style={{ padding: '4px var(--space-sm)' }}
                              onClick={() => openEditModal(prod)}
                            >
                              ✏️
                            </button>
                            <button
                              className="btn btn-ghost"
                              style={{ padding: '4px var(--space-sm)', color: 'var(--error)' }}
                              onClick={() => handleDeleteProduct(prod.id, prod.name)}
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="10" style={{ textAlign: 'center', padding: 'var(--space-xl) 0', color: 'var(--on-surface-variant)' }}>
                      No products found matching filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add/Edit Product Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">{modalMode === 'add' ? 'Add Product to Catalog' : 'Edit Product Details'}</h3>
              <div className="modal-close" onClick={() => setIsModalOpen(false)}>✕</div>
            </div>
            <form onSubmit={handleSaveProduct}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Product Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Premium Cocoa Powder"
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">SKU *</label>
                    <input
                      type="text"
                      className="form-input code-font"
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      placeholder="e.g. SKU-COCO-001"
                      required
                      disabled={modalMode === 'edit'}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Barcode / UPC</label>
                    <input
                      type="text"
                      className="form-input code-font"
                      value={barcode}
                      onChange={(e) => setBarcode(e.target.value)}
                      placeholder="e.g. 7283918293"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select
                      className="form-input"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      {categoriesList.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Supplier *</label>
                    <select
                      className="form-input"
                      value={supplierId}
                      onChange={(e) => setSupplierId(e.target.value)}
                      required
                    >
                      <option value="" disabled>Select Supplier</option>
                      {suppliers.map(sup => (
                        <option key={sup.id} value={sup.id}>{sup.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Cost Price ($) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-input"
                      value={costPrice}
                      onChange={(e) => setCostPrice(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Selling Price ($) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-input"
                      value={sellingPrice}
                      onChange={(e) => setSellingPrice(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Low Stock Threshold *</label>
                    <input
                      type="number"
                      min="1"
                      className="form-input"
                      value={lowStockThreshold}
                      onChange={(e) => setLowStockThreshold(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expiry Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ marginTop: 'var(--space-md)', borderTop: '1px solid var(--surface-container)', paddingTop: 'var(--space-md)' }}>
                  <h4 style={{ fontSize: '13px', marginBottom: 'var(--space-sm)' }}>Branch Initial Quantities</h4>
                  <div className="form-row">
                    {stores.map(store => (
                      <div className="form-group" key={store.id}>
                        <label className="form-label" style={{ fontSize: '12px' }}>{store.name}</label>
                        <input
                          type="number"
                          min="0"
                          className="form-input code-font"
                          value={initialQuantities[store.id] || 0}
                          onChange={(e) => handleQtyChange(store.id, e.target.value)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {modalMode === 'add' ? 'Add Product' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
