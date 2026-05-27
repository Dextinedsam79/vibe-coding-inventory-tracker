import React, { useState, useEffect } from 'react';
import { getSuppliers, saveSupplier, getProducts } from '../utils/dbService';

export default function SupplierManagementView({ onRefresh }) {
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // add, edit
  const [currentSupplierId, setCurrentSupplierId] = useState(null);

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [categories, setCategories] = useState('');

  // Load suppliers and products
  const loadSupplierData = async () => {
    setLoading(true);
    try {
      const [supList, prodList] = await Promise.all([
        getSuppliers(),
        getProducts()
      ]);
      setSuppliers(supList);
      setProducts(prodList);
    } catch (err) {
      console.error('Error fetching suppliers list:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSupplierData();
  }, []);

  const openAddModal = () => {
    setModalMode('add');
    setCurrentSupplierId(null);
    setName('');
    setEmail('');
    setPhone('');
    setCategories('');
    setIsModalOpen(true);
  };

  const openEditModal = (sup) => {
    setModalMode('edit');
    setCurrentSupplierId(sup.id);
    setName(sup.name);
    setEmail(sup.email);
    setPhone(sup.phone);
    setCategories(sup.categories ? sup.categories.join(', ') : '');
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name || !email) {
      alert('Supplier name and email are required.');
      return;
    }

    const savedSupplier = {
      id: currentSupplierId,
      name,
      email,
      phone,
      categories: categories ? categories.split(',').map(c => c.trim()).filter(Boolean) : []
    };

    try {
      await saveSupplier(savedSupplier);
      setIsModalOpen(false);
      loadSupplierData();
      onRefresh();
    } catch (err) {
      alert(`Save failed: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 'var(--space-2xl) 0', textAlign: 'center', color: 'var(--on-surface-variant)' }}>
        <h3 className="headline-sm">Querying suppliers directory...</h3>
        <p style={{ marginTop: 'var(--space-sm)' }}>Synchronizing with database...</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 className="headline-sm">Suppliers & Manufacturers Catalog</h3>
        <button className="btn btn-primary" onClick={openAddModal}>
          ➕ Add Supplier
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'var(--space-lg)' }}>
        {suppliers.map(sup => {
          const linkedProducts = products.filter(p => p.supplierId === sup.id);

          return (
            <div className="widget-card" key={sup.id}>
              <div className="widget-header">
                <h4 style={{ fontSize: '16px', fontWeight: '600' }}>{sup.name}</h4>
                <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => openEditModal(sup)}>
                  ✏️ Edit
                </button>
              </div>
              <div className="widget-content" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)', fontSize: '14px' }}>
                  <div>📧 <strong>Email:</strong> {sup.email}</div>
                  <div>📞 <strong>Phone:</strong> {sup.phone || 'N/A'}</div>
                  <div>📦 <strong>Categories Supplied:</strong></div>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '2px' }}>
                    {sup.categories && sup.categories.length > 0 ? (
                      sup.categories.map(cat => (
                        <span key={cat} className="badge badge-info" style={{ fontSize: '11px' }}>{cat}</span>
                      ))
                    ) : (
                      <span style={{ fontSize: '12px', color: 'var(--on-surface-variant)' }}>None listed</span>
                    )}
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--surface-container)', paddingTop: 'var(--space-sm)' }}>
                  <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--on-surface-variant)' }}>
                    SUPPLIED PRODUCTS ({linkedProducts.length})
                  </span>
                  <ul style={{ listStyle: 'none', paddingLeft: 0, marginTop: 'var(--space-xs)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {linkedProducts.length > 0 ? (
                      linkedProducts.map(p => (
                        <li key={p.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                          <span>• {p.name}</span>
                          <span className="code-font" style={{ color: 'var(--on-surface-variant)' }}>{p.sku}</span>
                        </li>
                      ))
                    ) : (
                      <li style={{ fontSize: '12px', color: 'var(--on-surface-variant)', fontStyle: 'italic' }}>
                        No catalog items assigned to this supplier.
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Supplier Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">{modalMode === 'add' ? 'Add New Supplier' : 'Edit Supplier Details'}</h3>
              <div className="modal-close" onClick={() => setIsModalOpen(false)}>✕</div>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Supplier Company Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Allied Grocers Ltd"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Contact Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. contact@grocers.com"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +234 801 234 5678"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Product Categories Supplied (comma-separated)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={categories}
                    onChange={(e) => setCategories(e.target.value)}
                    placeholder="e.g. Beverages, Grains, Bakery"
                  />
                  <span style={{ fontSize: '11px', color: 'var(--on-surface-variant)' }}>
                    Separate multiple categories with commas.
                  </span>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {modalMode === 'add' ? 'Create Supplier' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
