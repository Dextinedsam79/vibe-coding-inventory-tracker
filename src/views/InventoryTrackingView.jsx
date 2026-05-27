import React, { useState, useEffect } from 'react';
import { getProducts, getStores, adjustStock, transferStock } from '../utils/dbService';

export default function InventoryTrackingView({ activeStore, onRefresh, operator }) {
  const [products, setProducts] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);

  // Adjustment States
  const [adjProductId, setAdjProductId] = useState('');
  const [adjStoreId, setAdjStoreId] = useState('');
  const [adjType, setAdjType] = useState('restock'); // restock, deduct, damage, return
  const [adjQty, setAdjQty] = useState(1);
  const [adjNotes, setAdjNotes] = useState('');

  // Transfer States
  const [transProductId, setTransProductId] = useState('');
  const [transFromStoreId, setTransFromStoreId] = useState('');
  const [transToStoreId, setTransToStoreId] = useState('');
  const [transQty, setTransQty] = useState(1);
  const [transNotes, setTransNotes] = useState('');

  // Load products & stores
  const loadTrackingData = async () => {
    setLoading(true);
    try {
      const [prodList, storeList] = await Promise.all([
        getProducts(),
        getStores()
      ]);
      setProducts(prodList);
      setStores(storeList);

      // Set default selected items
      if (prodList.length > 0) {
        setAdjProductId(prodList[0].id);
        setTransProductId(prodList[0].id);
      }
      if (storeList.length > 0) {
        const initialStore = activeStore === 'all' ? storeList[0].id : activeStore;
        setAdjStoreId(initialStore);
        setTransFromStoreId(storeList[0].id);
        setTransToStoreId(storeList[1]?.id || storeList[0].id);
      }
    } catch (err) {
      console.error('Error fetching stores and catalog list:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrackingData();
  }, [activeStore]);

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!adjProductId || !adjStoreId || adjQty <= 0) {
      alert('Please fill out all fields correctly.');
      return;
    }

    const multiplier = (adjType === 'deduct' || adjType === 'damage') ? -1 : 1;
    const finalDelta = adjQty * multiplier;

    const res = await adjustStock(adjProductId, adjStoreId, finalDelta, adjType, adjNotes, operator);
    
    if (res.success) {
      alert('Stock adjusted successfully!');
      setAdjQty(1);
      setAdjNotes('');
      loadTrackingData();
      onRefresh();
    } else {
      alert(`Error: ${res.error}`);
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    if (!transProductId || !transFromStoreId || !transToStoreId || transQty <= 0) {
      alert('Please fill out all fields.');
      return;
    }

    if (transFromStoreId === transToStoreId) {
      alert('Error: Source and Destination stores cannot be identical.');
      return;
    }

    const res = await transferStock(transProductId, transFromStoreId, transToStoreId, transQty, operator, transNotes);

    if (res.success) {
      alert('Stock transferred successfully!');
      setTransQty(1);
      setTransNotes('');
      loadTrackingData();
      onRefresh();
    } else {
      alert(`Error: ${res.error}`);
    }
  };

  const selectedProductAdj = products.find(p => p.id === adjProductId);
  const availableQtyAdj = selectedProductAdj?.quantities[adjStoreId] || 0;

  const selectedProductTrans = products.find(p => p.id === transProductId);
  const availableQtyTrans = selectedProductTrans?.quantities[transFromStoreId] || 0;

  if (loading) {
    return (
      <div style={{ padding: 'var(--space-2xl) 0', textAlign: 'center', color: 'var(--on-surface-variant)' }}>
        <h3 className="headline-sm">Preparing transaction desks...</h3>
        <p style={{ marginTop: 'var(--space-sm)' }}>Synchronizing with database...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-grid">
      {/* Stock Adjustments Widget */}
      <div className="widget-card">
        <div className="widget-header">
          <h3 className="widget-title">⚙️ Stock Quantity Adjustments</h3>
        </div>
        <div className="widget-content">
          <form onSubmit={handleAdjust} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <div className="form-group">
              <label className="form-label">Product to Adjust</label>
              <select
                className="form-input"
                value={adjProductId}
                onChange={(e) => setAdjProductId(e.target.value)}
              >
                {products.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Store Branch</label>
                <select
                  className="form-input"
                  value={adjStoreId}
                  onChange={(e) => setAdjStoreId(e.target.value)}
                  disabled={activeStore !== 'all'}
                >
                  {stores.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Adjustment Type</label>
                <select
                  className="form-input"
                  value={adjType}
                  onChange={(e) => setAdjType(e.target.value)}
                >
                  <option value="restock">📥 Restock / Addition</option>
                  <option value="deduct">📤 Dispatch / Sales Deduction</option>
                  <option value="damage">💥 Write-off / Damaged Goods</option>
                  <option value="return">⏪ Customer Returns</option>
                </select>
              </div>
            </div>

            <div className="form-row" style={{ alignItems: 'center' }}>
              <div className="form-group">
                <label className="form-label">Quantity</label>
                <input
                  type="number"
                  min="1"
                  className="form-input"
                  value={adjQty}
                  onChange={(e) => setAdjQty(Math.max(1, parseInt(e.target.value) || 0))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" style={{ opacity: 0.8 }}>Current Stock Qty</label>
                <div className="code-font" style={{ padding: '10px 14px', backgroundColor: 'var(--surface-container-low)', borderRadius: 'var(--radius-md)', fontWeight: '600' }}>
                  {availableQtyAdj} units
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Reason / Operator Notes</label>
              <textarea
                className="form-input"
                style={{ minHeight: '80px', resize: 'vertical' }}
                placeholder="Write reason (e.g., weekly shelf inventory check, dispatch error, damage in transit)"
                value={adjNotes}
                onChange={(e) => setAdjNotes(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start', marginTop: 'var(--space-sm)' }}>
              Apply Adjustment
            </button>
          </form>
        </div>
      </div>

      {/* Cross-Branch Inventory Transfer Widget */}
      <div className="widget-card">
        <div className="widget-header">
          <h3 className="widget-title">🔄 Cross-Branch Stock Transfers</h3>
        </div>
        <div className="widget-content">
          <form onSubmit={handleTransfer} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <div className="form-group">
              <label className="form-label">Product to Transfer</label>
              <select
                className="form-input"
                value={transProductId}
                onChange={(e) => setTransProductId(e.target.value)}
              >
                {products.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Source Branch (From)</label>
                <select
                  className="form-input"
                  value={transFromStoreId}
                  onChange={(e) => setTransFromStoreId(e.target.value)}
                >
                  {stores.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Destination Branch (To)</label>
                <select
                  className="form-input"
                  value={transToStoreId}
                  onChange={(e) => setTransToStoreId(e.target.value)}
                >
                  {stores.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row" style={{ alignItems: 'center' }}>
              <div className="form-group">
                <label className="form-label">Transfer Quantity</label>
                <input
                  type="number"
                  min="1"
                  className="form-input"
                  value={transQty}
                  onChange={(e) => setTransQty(Math.max(1, parseInt(e.target.value) || 0))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" style={{ opacity: 0.8 }}>Available at Source</label>
                <div className="code-font" style={{ padding: '10px 14px', backgroundColor: 'var(--surface-container-low)', borderRadius: 'var(--radius-md)', fontWeight: '600' }}>
                  {availableQtyTrans} units
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Transfer Notes</label>
              <textarea
                className="form-input"
                style={{ minHeight: '80px', resize: 'vertical' }}
                placeholder="e.g. Lagos branch overstock transferred to Abuja due to stock shortages"
                value={transNotes}
                onChange={(e) => setTransNotes(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-secondary"
              style={{
                alignSelf: 'flex-start',
                marginTop: 'var(--space-sm)',
                borderColor: 'var(--primary)',
                color: 'var(--primary)',
                fontWeight: '600'
              }}
              disabled={availableQtyTrans < transQty}
            >
              🚀 Transfer Stock
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
