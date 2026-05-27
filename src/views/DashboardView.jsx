import React, { useState, useEffect } from 'react';
import { getAIInsights, adjustStock, transferStock, getLogs, getProducts, getSuppliers, getStores } from '../utils/dbService';

// Premium SVG Sparkline Component
function Sparkline({ data, positive }) {
  const points = data.map((val, idx) => `${idx * 15},${30 - (val / Math.max(...data, 1)) * 25}`).join(' ');
  const strokeColor = positive ? '#80bea6' : '#ba1a1a';
  const fillColor = positive ? 'rgba(128, 190, 166, 0.1)' : 'rgba(186, 26, 26, 0.05)';

  return (
    <svg width="100" height="30" style={{ overflow: 'visible' }}>
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
      <polygon
        fill={fillColor}
        points={`0,30 ${points} 90,30`}
      />
    </svg>
  );
}

export default function DashboardView({ activeStore, onRefresh, operator }) {
  const [products, setProducts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load data asynchronously on mount and store change
  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [prodList, logList, supList, storeList] = await Promise.all([
        getProducts(),
        getLogs(),
        getSuppliers(),
        getStores()
      ]);
      setProducts(prodList);
      setLogs(logList);
      setSuppliers(supList);
      setStores(storeList);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [activeStore]);

  // Filter products by selected store quantities
  const storeProducts = products.filter(p => {
    if (activeStore === 'all') return true;
    return p.quantities && p.quantities[activeStore] !== undefined;
  });

  // Calculate KPIs
  const totalProducts = storeProducts.length;
  
  const valuation = storeProducts.reduce((acc, p) => {
    if (activeStore === 'all') {
      const totalQty = Object.values(p.quantities || {}).reduce((s, q) => s + q, 0);
      return acc + (p.costPrice * totalQty);
    }
    const qty = p.quantities[activeStore] || 0;
    return acc + (p.costPrice * qty);
  }, 0);

  const lowStockCount = storeProducts.filter(p => {
    if (activeStore === 'all') {
      return Object.values(p.quantities || {}).some(q => q <= p.lowStockThreshold);
    }
    const qty = p.quantities[activeStore] || 0;
    return qty <= p.lowStockThreshold && qty > 0;
  }).length;

  const outOfStockCount = storeProducts.filter(p => {
    if (activeStore === 'all') {
      return Object.values(p.quantities || {}).every(q => q === 0);
    }
    return (p.quantities[activeStore] || 0) === 0;
  }).length;

  // AI Insights list (requires loaded datasets)
  const insights = getAIInsights(activeStore, products, stores, suppliers, logs);

  const handleExecuteInsight = async (insight) => {
    const { type, actionData } = insight;
    let res;
    if (type === 'transfer') {
      res = await transferStock(
        actionData.productId,
        actionData.fromStoreId,
        actionData.toStoreId,
        actionData.qty,
        operator,
        'AI suggested balance transfer'
      );
    } else if (type === 'reorder') {
      res = await adjustStock(
        actionData.productId,
        actionData.storeId,
        actionData.qty,
        'restock',
        actionData.notes,
        operator
      );
    } else if (type === 'promo') {
      res = await adjustStock(
        actionData.productId,
        actionData.storeId,
        0, // dummy adjustment
        'update',
        `Clearance Promo Active: 15% discount applied. notes: ${actionData.notes}`,
        operator
      );
    }

    if (res && (res.success || res.product)) {
      alert(`Successfully executed action: ${insight.title}`);
      loadDashboardData();
      onRefresh();
    } else {
      alert(`Action failed: ${res?.error || 'Unknown error'}`);
    }
  };

  // Recent logs (limited to 5)
  const recentLogs = logs
    .filter(l => activeStore === 'all' || l.storeId === activeStore)
    .slice(0, 5);

  if (loading) {
    return (
      <div style={{ padding: 'var(--space-2xl) 0', textAlign: 'center', color: 'var(--on-surface-variant)' }}>
        <h3 className="headline-sm">Analyzing inventory data logs...</h3>
        <p style={{ marginTop: 'var(--space-sm)' }}>Loading cockpit stats...</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
      {/* Top metrics grids */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Total Products</span>
            <div className="kpi-icon-wrapper">📦</div>
          </div>
          <div className="kpi-value">{totalProducts}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
            <span className="kpi-trend positive">Stable</span>
            <Sparkline data={[5, 6, 6, 7, 6, 8, 8]} positive={true} />
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Inventory Valuation</span>
            <div className="kpi-icon-wrapper">💰</div>
          </div>
          <div className="kpi-value">${valuation.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
            <span className="kpi-trend positive">+8.2% vs last month</span>
            <Sparkline data={[3, 4, 3, 5, 6, 8, 10]} positive={true} />
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Low Stock Items</span>
            <div className="kpi-icon-wrapper" style={{ color: 'var(--error)' }}>⚠️</div>
          </div>
          <div className="kpi-value" style={{ color: lowStockCount > 0 ? 'var(--accent-amber-dark)' : 'inherit' }}>
            {lowStockCount}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
            <span className={`kpi-trend ${lowStockCount > 2 ? 'negative' : 'positive'}`}>
              {lowStockCount > 2 ? 'Needs Restock' : 'Healthy'}
            </span>
            <Sparkline data={[8, 7, 5, 4, 6, 3, 2]} positive={lowStockCount <= 2} />
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Out of Stock</span>
            <div className="kpi-icon-wrapper" style={{ color: 'var(--error)' }}>🚨</div>
          </div>
          <div className="kpi-value" style={{ color: outOfStockCount > 0 ? 'var(--error)' : 'inherit' }}>
            {outOfStockCount}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
            <span className={`kpi-trend ${outOfStockCount > 0 ? 'negative' : 'positive'}`}>
              {outOfStockCount > 0 ? 'Loss Potential' : 'Optimal'}
            </span>
            <Sparkline data={[4, 3, 2, 2, 1, 1, 0]} positive={outOfStockCount === 0} />
          </div>
        </div>
      </div>

      {/* AI Insights banner */}
      <div className="insights-panel">
        <div className="insights-header">
          <span className="insights-badge">StockPilot AI</span>
          <span className="insights-title">Smart Copilot Insights</span>
        </div>
        <div className="insights-list">
          {insights.length > 0 ? (
            insights.map((insight) => (
              <div className="insight-card" key={insight.id}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontWeight: '600', fontSize: '14px', color: insight.priority === 'high' ? 'var(--on-tertiary-container)' : 'var(--on-primary-container)' }}>
                    ✦ {insight.title}
                  </span>
                  <p className="insight-desc">{insight.description}</p>
                </div>
                <button className="insight-action-btn" onClick={() => handleExecuteInsight(insight)}>
                  {insight.type === 'transfer' ? 'Execute Transfer' : insight.type === 'reorder' ? 'Reorder Now' : 'Activate Promo'}
                </button>
              </div>
            ))
          ) : (
            <div style={{ padding: 'var(--space-md) 0', textAlign: 'center', opacity: 0.8 }}>
              No critical stock alarms or warnings. Your inventory levels look optimal.
            </div>
          )}
        </div>
      </div>

      {/* Main Widgets layout */}
      <div className="dashboard-grid">
        {/* Recent logs timeline */}
        <div className="widget-card">
          <div className="widget-header">
            <h3 className="widget-title">Recent Stock Movement Activity</h3>
            <span style={{ fontSize: '12px', color: 'var(--on-surface-variant)' }}>Latest 5 events</span>
          </div>
          <div className="widget-content">
            {recentLogs.length > 0 ? (
              <div className="timeline">
                {recentLogs.map((log) => (
                  <div className="timeline-item" key={log.id}>
                    <div className={`timeline-dot ${
                      log.type === 'restock' || log.type === 'return' || log.type === 'transfer_in' 
                        ? 'badge-success' 
                        : 'badge-danger'
                    }`}>
                      {log.type === 'restock' && '📥'}
                      {log.type === 'deduct' && '📤'}
                      {log.type === 'transfer_in' && '🔄'}
                      {log.type === 'transfer_out' && '🔄'}
                      {log.type === 'damage' && '💥'}
                      {log.type === 'return' && '⏪'}
                    </div>
                    <div className="timeline-content">
                      <div className="timeline-header">
                        <span className="timeline-title">
                          <strong>{log.productName}</strong> ({log.qtyChanged > 0 ? `+${log.qtyChanged}` : log.qtyChanged} units)
                        </span>
                        <span className="timeline-time">
                          {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <span className="timeline-desc">
                        {log.notes} | Branch: {log.storeName} | By: {log.operator}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', color: 'var(--on-surface-variant)', padding: 'var(--space-xl) 0' }}>
                No stock movement registered for this store branch.
              </div>
            )}
          </div>
        </div>

        {/* Inventory distribution overview */}
        <div className="widget-card">
          <div className="widget-header">
            <h3 className="widget-title">Stock Alarms Breakdown</h3>
          </div>
          <div className="widget-content" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span>Healthy stock items</span>
                <strong>{totalProducts - lowStockCount - outOfStockCount} / {totalProducts}</strong>
              </div>
              <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--surface-container)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${((totalProducts - lowStockCount - outOfStockCount) / Math.max(totalProducts, 1)) * 100}%`,
                  backgroundColor: 'var(--surface-tint)'
                }} />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span>Low Stock Items</span>
                <strong>{lowStockCount} / {totalProducts}</strong>
              </div>
              <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--surface-container)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${(lowStockCount / Math.max(totalProducts, 1)) * 100}%`,
                  backgroundColor: 'var(--accent-amber)'
                }} />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span>Out of stock items</span>
                <strong>{outOfStockCount} / {totalProducts}</strong>
              </div>
              <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--surface-container)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${(outOfStockCount / Math.max(totalProducts, 1)) * 100}%`,
                  backgroundColor: 'var(--error)'
                }} />
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--surface-container)', paddingTop: 'var(--space-md)', marginTop: 'var(--space-sm)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', color: 'var(--on-surface-variant)' }}>Need restocking from suppliers:</span>
                <span className="badge badge-danger">{lowStockCount + outOfStockCount} items</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
