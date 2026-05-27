import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/authContext';
import { 
  initDB, 
  getStores, 
  getNotifications, 
  markNotificationRead, 
  clearNotifications 
} from './utils/dbService';
import AuthView from './views/AuthView';
import DashboardView from './views/DashboardView';
import ProductManagementView from './views/ProductManagementView';
import InventoryTrackingView from './views/InventoryTrackingView';
import SupplierManagementView from './views/SupplierManagementView';
import ReportsAnalyticsView from './views/ReportsAnalyticsView';

function MainAppContent() {
  const { user, logout } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard, products, tracking, suppliers, reports
  const [activeStore, setActiveStore] = useState('all'); // all, store-lagos, store-abuja, etc.
  const [stores, setStores] = useState([]);
  
  // Notifications dropdown state
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Initialize DB and load stores
  useEffect(() => {
    initDB();
    const fetchStores = async () => {
      const storeList = await getStores();
      setStores(storeList);
    };
    fetchStores();
  }, []);

  // Poll/refresh notifications on actions
  useEffect(() => {
    const fetchNotifications = async () => {
      const notifList = await getNotifications();
      setNotifications(notifList);
    };
    fetchNotifications();
  }, [refreshTrigger]);

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  if (!user) {
    return <AuthView />;
  }

  const unreadNotifsCount = notifications.filter(n => n.unread).length;

  const handleReadNotif = async (id) => {
    await markNotificationRead(id);
    handleRefresh();
  };

  const handleClearAllNotifs = async () => {
    await clearNotifications();
    handleRefresh();
  };

  return (
    <div className={`app-container ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      {/* Sidebar Panel */}
      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          {!sidebarCollapsed ? (
            <div className="logo-container">
              <div className="logo-icon">SP</div>
              <span className="logo-text">StockPilot</span>
            </div>
          ) : (
            <div className="logo-icon">SP</div>
          )}
          <button 
            className="collapse-btn" 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            title={sidebarCollapsed ? "Expand menu" : "Collapse menu"}
          >
            {sidebarCollapsed ? '▶' : '◀'}
          </button>
        </div>

        <ul className="sidebar-menu">
          <li className="sidebar-menu-item">
            <div 
              className={`sidebar-link ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              <span>📊</span>
              <span>Dashboard Cockpit</span>
            </div>
          </li>
          <li className="sidebar-menu-item">
            <div 
              className={`sidebar-link ${activeTab === 'products' ? 'active' : ''}`}
              onClick={() => setActiveTab('products')}
            >
              <span>📦</span>
              <span>Product Catalog</span>
            </div>
          </li>
          <li className="sidebar-menu-item">
            <div 
              className={`sidebar-link ${activeTab === 'tracking' ? 'active' : ''}`}
              onClick={() => setActiveTab('tracking')}
            >
              <span>🔄</span>
              <span>Stock Operations</span>
            </div>
          </li>
          <li className="sidebar-menu-item">
            <div 
              className={`sidebar-link ${activeTab === 'suppliers' ? 'active' : ''}`}
              onClick={() => setActiveTab('suppliers')}
            >
              <span>🤝</span>
              <span>Suppliers Directory</span>
            </div>
          </li>
          <li className="sidebar-menu-item">
            <div 
              className={`sidebar-link ${activeTab === 'reports' ? 'active' : ''}`}
              onClick={() => setActiveTab('reports')}
            >
              <span>📈</span>
              <span>Valuation & Reports</span>
            </div>
          </li>
        </ul>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">
              {user.name ? user.name.split(' ').map(n => n[0]).join('') : 'U'}
            </div>
            <div className="user-info">
              <span className="user-name">{user.name}</span>
              <span className="user-role">{user.role}</span>
            </div>
          </div>
          <button className="logout-btn" onClick={logout}>
            <span>🚪</span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Panel Content */}
      <div className="main-content">
        {/* Glassmorphic Header */}
        <header className="main-header">
          <div className="header-title-section">
            <h1 className="header-title">
              {activeTab === 'dashboard' && 'Operations Cockpit'}
              {activeTab === 'products' && 'Product Management'}
              {activeTab === 'tracking' && 'Stock Adjustments & Transfers'}
              {activeTab === 'suppliers' && 'Supplier Catalog'}
              {activeTab === 'reports' && 'Inventory Analytics & Reports'}
            </h1>
            <span className="header-subtitle">
              Welcome, {user.name} | Managing store database
            </span>
          </div>

          <div className="header-actions">
            {/* Branch Filter dropdown */}
            <select 
              className="branch-selector"
              value={activeStore}
              onChange={(e) => {
                setActiveStore(e.target.value);
                handleRefresh();
              }}
            >
              <option value="all">All Branches (Global View)</option>
              {stores.map(st => (
                <option key={st.id} value={st.id}>{st.name}</option>
              ))}
            </select>

            {/* Notification Bell */}
            <div className="notification-bell-container">
              <button 
                className="notification-bell" 
                onClick={() => setNotifOpen(!notifOpen)}
                title="Notifications"
              >
                🔔
                {unreadNotifsCount > 0 && (
                  <span className="notification-badge">{unreadNotifsCount}</span>
                )}
              </button>

              {notifOpen && (
                <div className="notification-dropdown">
                  <div className="notification-dropdown-header">
                    <span className="notification-dropdown-title">System Alerts & Notifications</span>
                    {notifications.length > 0 && (
                      <span className="notification-dropdown-clear" onClick={handleClearAllNotifs}>
                        Clear All
                      </span>
                    )}
                  </div>
                  <ul className="notification-dropdown-list">
                    {notifications.length > 0 ? (
                      notifications.map(notif => (
                        <li 
                          key={notif.id} 
                          className={`notification-item ${notif.unread ? 'unread' : ''}`}
                          onClick={() => handleReadNotif(notif.id)}
                        >
                          <div className={`notification-item-icon ${notif.type === 'low-stock' ? 'low-stock' : 'info'}`}>
                            {notif.type === 'low-stock' ? '⚠️' : 'ℹ️'}
                          </div>
                          <div className="notification-item-content">
                            <span className="notification-item-message">{notif.message}</span>
                            <span className="notification-item-time">
                              {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </li>
                      ))
                    ) : (
                      <div className="notification-dropdown-empty">
                        No active stock alerts or notifications.
                      </div>
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* View Render Canvas */}
        <main className="page-content" onClick={() => setNotifOpen(false)}>
          {activeTab === 'dashboard' && (
            <DashboardView 
              activeStore={activeStore} 
              onRefresh={handleRefresh} 
              operator={user.name} 
            />
          )}
          {activeTab === 'products' && (
            <ProductManagementView 
              activeStore={activeStore} 
              onRefresh={handleRefresh} 
            />
          )}
          {activeTab === 'tracking' && (
            <InventoryTrackingView 
              activeStore={activeStore} 
              onRefresh={handleRefresh} 
              operator={user.name} 
            />
          )}
          {activeTab === 'suppliers' && (
            <SupplierManagementView 
              onRefresh={handleRefresh} 
            />
          )}
          {activeTab === 'reports' && (
            <ReportsAnalyticsView 
              activeStore={activeStore} 
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}
