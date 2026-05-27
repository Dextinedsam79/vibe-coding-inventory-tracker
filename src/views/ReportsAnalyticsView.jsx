import React, { useState, useEffect } from 'react';
import { getProducts, getLogs, getStores } from '../utils/dbService';

export default function ReportsAnalyticsView({ activeStore }) {
  const [activeTab, setActiveTab] = useState('valuation'); // valuation, low-stock, movement, fast-moving, dead-stock
  const [products, setProducts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load analytical data
  const loadReportsData = async () => {
    setLoading(true);
    try {
      const [prodList, logList, storeList] = await Promise.all([
        getProducts(),
        getLogs(),
        getStores()
      ]);
      setProducts(prodList);
      setLogs(logList);
      setStores(storeList);
    } catch (err) {
      console.error('Error fetching analytics report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReportsData();
  }, [activeStore]);

  // Helper to format values
  const fmtCurrency = (val) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // Filter products by selected store
  const getProductStoreQty = (prod, storeId) => {
    if (storeId === 'all') {
      return Object.values(prod.quantities || {}).reduce((s, q) => s + q, 0);
    }
    return prod.quantities[storeId] || 0;
  };

  // --- 1. VALUATION DATA ---
  const valuationData = products.map(prod => {
    const qty = getProductStoreQty(prod, activeStore);
    const value = prod.costPrice * qty;
    const potentialRevenue = prod.sellingPrice * qty;
    const potentialProfit = potentialRevenue - value;
    return {
      sku: prod.sku,
      name: prod.name,
      qty,
      costPrice: prod.costPrice,
      value,
      sellingPrice: prod.sellingPrice,
      potentialRevenue,
      potentialProfit
    };
  });

  const totals = valuationData.reduce((acc, curr) => {
    acc.qty += curr.qty;
    acc.value += curr.value;
    acc.revenue += curr.potentialRevenue;
    acc.profit += curr.potentialProfit;
    return acc;
  }, { qty: 0, value: 0, revenue: 0, profit: 0 });

  // --- 2. LOW STOCK DATA ---
  const lowStockData = products.filter(prod => {
    const qty = getProductStoreQty(prod, activeStore);
    return qty <= prod.lowStockThreshold && qty > 0;
  });

  // --- 3. MOVEMENT LOGS ---
  const movementLogs = logs.filter(log => activeStore === 'all' || log.storeId === activeStore);

  // --- 4. FAST MOVING ITEMS ---
  const fastMovingData = products.map(prod => {
    const prodLogs = logs.filter(l => 
      l.productId === prod.id && 
      l.type === 'deduct' && 
      (activeStore === 'all' || l.storeId === activeStore)
    );
    const unitsSold = Math.abs(prodLogs.reduce((sum, l) => sum + l.qtyChanged, 0));
    return {
      sku: prod.sku,
      name: prod.name,
      category: prod.category,
      unitsSold,
      revenueGenerated: unitsSold * prod.sellingPrice
    };
  }).sort((a, b) => b.unitsSold - a.unitsSold);

  // --- 5. DEAD STOCK DATA ---
  const deadStockData = products.filter(prod => {
    const qty = getProductStoreQty(prod, activeStore);
    if (qty < prod.lowStockThreshold) return false;
    const prodSales = logs.some(l => 
      l.productId === prod.id && 
      l.type === 'deduct' && 
      (activeStore === 'all' || l.storeId === activeStore)
    );
    return !prodSales;
  }).map(prod => {
    const qty = getProductStoreQty(prod, activeStore);
    return {
      sku: prod.sku,
      name: prod.name,
      qty,
      capitalLocked: qty * prod.costPrice,
      expiryDate: prod.expiryDate
    };
  });

  // CSV DOWNLOAD EXPORTER
  const handleExportCSV = () => {
    let headers = [];
    let rows = [];
    let filename = `stockpilot-${activeTab}-report.csv`;

    if (activeTab === 'valuation') {
      headers = ['SKU', 'Product Name', 'Quantity', 'Cost Price ($)', 'Valuation ($)', 'Selling Price ($)', 'Potential Revenue ($)', 'Potential Profit ($)'];
      rows = valuationData.map(v => [v.sku, v.name, v.qty, v.costPrice, v.value, v.sellingPrice, v.potentialRevenue, v.potentialProfit]);
    } else if (activeTab === 'low-stock') {
      headers = ['SKU', 'Product Name', 'Current Quantity', 'Threshold Limit', 'Expiry Date'];
      rows = lowStockData.map(l => [l.sku, l.name, getProductStoreQty(l, activeStore), l.lowStockThreshold, l.expiryDate || 'N/A']);
    } else if (activeTab === 'movement') {
      headers = ['Timestamp', 'Product Name', 'Store Branch', 'Adjustment Type', 'Quantity Delta', 'Operator', 'Notes'];
      rows = movementLogs.map(m => [m.timestamp, m.productName, m.storeName, m.type, m.qtyChanged, m.operator, m.notes]);
    } else if (activeTab === 'fast-moving') {
      headers = ['SKU', 'Product Name', 'Category', 'Units Dispatched', 'Sales Revenue ($)'];
      rows = fastMovingData.map(f => [f.sku, f.name, f.category, f.unitsSold, f.revenueGenerated]);
    } else if (activeTab === 'dead-stock') {
      headers = ['SKU', 'Product Name', 'Quantity Handheld', 'Capital Locked ($)', 'Expiry Date'];
      rows = deadStockData.map(d => [d.sku, d.name, d.qty, d.capitalLocked, d.expiryDate || 'N/A']);
    }

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(val => `"${val.toString().replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 'var(--space-2xl) 0', textAlign: 'center', color: 'var(--on-surface-variant)' }}>
        <h3 className="headline-sm">Compiling audit analytics reports...</h3>
        <p style={{ marginTop: 'var(--space-sm)' }}>Aggregating rows from database...</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
      {/* Tabs navigation & Export Button */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-md)' }}>
        <div className="tab-list">
          <button className={`tab-btn ${activeTab === 'valuation' ? 'active' : ''}`} onClick={() => setActiveTab('valuation')}>
            💰 Valuation Report
          </button>
          <button className={`tab-btn ${activeTab === 'low-stock' ? 'active' : ''}`} onClick={() => setActiveTab('low-stock')}>
            ⚠️ Low Stock Alert
          </button>
          <button className={`tab-btn ${activeTab === 'movement' ? 'active' : ''}`} onClick={() => setActiveTab('movement')}>
            📜 Movement Audit
          </button>
          <button className={`tab-btn ${activeTab === 'fast-moving' ? 'active' : ''}`} onClick={() => setActiveTab('fast-moving')}>
            📈 Fast Moving
          </button>
          <button className={`tab-btn ${activeTab === 'dead-stock' ? 'active' : ''}`} onClick={() => setActiveTab('dead-stock')}>
            ⏳ Dead Stock
          </button>
        </div>

        <button className="btn btn-secondary" onClick={handleExportCSV}>
          📥 Export CSV Report
        </button>
      </div>

      {/* TABS VIEWS */}
      
      {/* 1. VALUATION VIEW */}
      {activeTab === 'valuation' && (
        <div className="widget-card">
          <div className="widget-header">
            <h3 className="widget-title">Inventory Asset Valuation Report</h3>
            <span style={{ fontSize: '12px' }}>Branch: {activeStore === 'all' ? 'All Branches' : stores.find(s => s.id === activeStore)?.name}</span>
          </div>
          <div className="widget-content" style={{ padding: 0 }}>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>SKU / Product</th>
                    <th style={{ textAlign: 'right' }}>Stock Qty</th>
                    <th style={{ textAlign: 'right' }}>Cost Price</th>
                    <th style={{ textAlign: 'right' }}>Valuation (Cost)</th>
                    <th style={{ textAlign: 'right' }}>Selling Price</th>
                    <th style={{ textAlign: 'right' }}>Pot. Revenue</th>
                    <th style={{ textAlign: 'right' }}>Pot. Profit Margin</th>
                  </tr>
                </thead>
                <tbody>
                  {valuationData.map(v => (
                    <tr key={v.sku}>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <strong>{v.name}</strong>
                          <span className="code-font" style={{ fontSize: '11px', color: 'var(--on-surface-variant)' }}>{v.sku}</span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: '600' }}>{v.qty}</td>
                      <td style={{ textAlign: 'right' }} className="code-font">{fmtCurrency(v.costPrice)}</td>
                      <td style={{ textAlign: 'right', fontWeight: '600' }} className="code-font">{fmtCurrency(v.value)}</td>
                      <td style={{ textAlign: 'right' }} className="code-font">{fmtCurrency(v.sellingPrice)}</td>
                      <td style={{ textAlign: 'right' }} className="code-font">{fmtCurrency(v.potentialRevenue)}</td>
                      <td style={{ textAlign: 'right', color: 'var(--primary-container)', fontWeight: '600' }} className="code-font">
                        {fmtCurrency(v.potentialProfit)}
                      </td>
                    </tr>
                  ))}
                  <tr style={{ backgroundColor: 'var(--surface-container-low)', fontWeight: '700' }}>
                    <td>Total Summary</td>
                    <td style={{ textAlign: 'right' }}>{totals.qty}</td>
                    <td style={{ textAlign: 'right' }}>-</td>
                    <td style={{ textAlign: 'right' }} className="code-font">{fmtCurrency(totals.value)}</td>
                    <td style={{ textAlign: 'right' }}>-</td>
                    <td style={{ textAlign: 'right' }} className="code-font">{fmtCurrency(totals.revenue)}</td>
                    <td style={{ textAlign: 'right', color: 'var(--primary-container)' }} className="code-font">{fmtCurrency(totals.profit)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. LOW STOCK VIEW */}
      {activeTab === 'low-stock' && (
        <div className="widget-card">
          <div className="widget-header">
            <h3 className="widget-title">Safety Threshold Low Stock Items</h3>
            <span style={{ fontSize: '12px', color: 'var(--error)' }}>{lowStockData.length} items needing attention</span>
          </div>
          <div className="widget-content" style={{ padding: 0 }}>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>SKU / Product</th>
                    <th style={{ textAlign: 'right' }}>Current Quantity</th>
                    <th style={{ textAlign: 'right' }}>Safety Threshold</th>
                    <th>Restock Suggestion</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockData.length > 0 ? (
                    lowStockData.map(l => {
                      const qty = getProductStoreQty(l, activeStore);
                      return (
                        <tr key={l.sku}>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <strong>{l.name}</strong>
                              <span className="code-font" style={{ fontSize: '11px', color: 'var(--on-surface-variant)' }}>{l.sku}</span>
                            </div>
                          </td>
                          <td style={{ textAlign: 'right', color: 'var(--error)', fontWeight: '600' }}>{qty}</td>
                          <td style={{ textAlign: 'right' }}>{l.lowStockThreshold}</td>
                          <td style={{ color: 'var(--primary-container)', fontWeight: '500' }}>
                            Order 40 units immediately
                          </td>
                          <td>
                            <span className="badge badge-warning">Low Stock Alert</span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: 'var(--space-xl) 0', color: 'var(--on-surface-variant)' }}>
                        No low stock items registered for this branch.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. MOVEMENT AUDIT VIEW */}
      {activeTab === 'movement' && (
        <div className="widget-card">
          <div className="widget-header">
            <h3 className="widget-title">Inventory Operations Audit History Log</h3>
          </div>
          <div className="widget-content" style={{ padding: 0 }}>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Product</th>
                    <th>Branch</th>
                    <th>Activity</th>
                    <th style={{ textAlign: 'right' }}>Qty Adjustment</th>
                    <th style={{ textAlign: 'right' }}>Closing Qty</th>
                    <th>Manager Name</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {movementLogs.length > 0 ? (
                    movementLogs.map(m => (
                      <tr key={m.id}>
                        <td style={{ fontSize: '13px' }}>{new Date(m.timestamp).toLocaleString()}</td>
                        <td>
                          <strong>{m.productName}</strong>
                        </td>
                        <td>{m.storeName}</td>
                        <td>
                          <span className={`badge ${
                            m.type === 'restock' || m.type === 'return' || m.type === 'transfer_in' 
                              ? 'badge-success' 
                              : 'badge-danger'
                          }`}>
                            {m.type.toUpperCase().replace('_', ' ')}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: '600' }} className="code-font">
                          {m.qtyChanged > 0 ? `+${m.qtyChanged}` : m.qtyChanged}
                        </td>
                        <td style={{ textAlign: 'right' }} className="code-font">{m.newQty}</td>
                        <td>{m.operator}</td>
                        <td style={{ fontSize: '13px', color: 'var(--on-surface-variant)', maxWidth: '240px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                          {m.notes}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: 'var(--space-xl) 0', color: 'var(--on-surface-variant)' }}>
                        No activities logged for this branch.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. FAST MOVING ITEMS VIEW */}
      {activeTab === 'fast-moving' && (
        <div className="widget-card">
          <div className="widget-header">
            <h3 className="widget-title">Fast-Moving Inventory Analysis</h3>
            <span style={{ fontSize: '12px' }}>Items ranked by total dispatches / sales</span>
          </div>
          <div className="widget-content" style={{ padding: 0 }}>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Product Name / SKU</th>
                    <th>Category</th>
                    <th style={{ textAlign: 'right' }}>Units Dispatched</th>
                    <th style={{ textAlign: 'right' }}>Generated Revenue (Sales)</th>
                  </tr>
                </thead>
                <tbody>
                  {fastMovingData.map((f, idx) => (
                    <tr key={f.sku}>
                      <td>
                        <span style={{ fontWeight: '700', color: idx === 0 ? 'var(--accent-amber-dark)' : 'inherit' }}>
                          #{idx + 1}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <strong>{f.name}</strong>
                          <span className="code-font" style={{ fontSize: '11px', color: 'var(--on-surface-variant)' }}>{f.sku}</span>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-info">{f.category}</span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: '600' }}>{f.unitsSold}</td>
                      <td style={{ textAlign: 'right', fontWeight: '600', color: 'var(--primary-container)' }} className="code-font">
                        {fmtCurrency(f.revenueGenerated)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. DEAD STOCK VIEW */}
      {activeTab === 'dead-stock' && (
        <div className="widget-card">
          <div className="widget-header">
            <h3 className="widget-title">Dead Stock (Zero Dispatch Activity)</h3>
            <span style={{ fontSize: '12px', color: 'var(--error)' }}>
              Capital locked in inactive stock
            </span>
          </div>
          <div className="widget-content" style={{ padding: 0 }}>
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>SKU / Product Name</th>
                    <th style={{ textAlign: 'right' }}>Quantity Held</th>
                    <th style={{ textAlign: 'right' }}>Capital Locked (Cost Value)</th>
                    <th>Expiry Date</th>
                    <th>Clearance Campaign Recommendations</th>
                  </tr>
                </thead>
                <tbody>
                  {deadStockData.length > 0 ? (
                    deadStockData.map(d => (
                      <tr key={d.sku}>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <strong>{d.name}</strong>
                            <span className="code-font" style={{ fontSize: '11px', color: 'var(--on-surface-variant)' }}>{d.sku}</span>
                          </div>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: '600' }}>{d.qty}</td>
                        <td style={{ textAlign: 'right', color: 'var(--error)', fontWeight: '600' }} className="code-font">
                          {fmtCurrency(d.capitalLocked)}
                        </td>
                        <td>{d.expiryDate ? new Date(d.expiryDate).toLocaleDateString() : 'N/A'}</td>
                        <td style={{ color: 'var(--primary)', fontWeight: '500' }}>
                          Propose 15% clear discount code
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: 'var(--space-xl) 0', color: 'var(--on-surface-variant)' }}>
                        No dead stock detected. All catalog items have active transaction logs.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
