import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import { formatCurrency } from '../utils/format';

const CATEGORIES = [
  'Electronics',
  'Fashion',
  'Home & Kitchen',
  'Books',
  'Sports',
  'Beauty',
  'Toys',
  'Groceries',
  'Other',
];

export default function DashboardPage({ onNotify }) {
  const { user, isAdmin, isSeller } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  // Analytics
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // Products state
  const [products, setProducts] = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // Product modal (Add / Edit)
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    category: 'Electronics',
    brand: '',
    price: '',
    stock: '',
    lowStockThreshold: 5,
    images: '',
    description: '',
  });

  // Stock quick adjustment modal
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [selectedStockProduct, setSelectedStockProduct] = useState(null);
  const [stockValue, setStockValue] = useState(0);

  // Orders state
  const [orders, setOrders] = useState([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [newStatus, setNewStatus] = useState('processing');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [statusNote, setStatusNote] = useState('');

  // Admin: Users & Transactions
  const [usersList, setUsersList] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [transactions, setTransactions] = useState([]);

  // Load Analytics
  const loadAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const data = await api.getAnalytics(30);
      setAnalytics(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAnalytics(false);
    }
  }, []);

  // Load Products
  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const data = await api.getDashboardProducts({
        q: productSearch || undefined,
        lowStock: lowStockFilter ? 'true' : undefined,
        limit: 50,
      });
      setProducts(data.items);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingProducts(false);
    }
  }, [productSearch, lowStockFilter]);

  // Load Orders
  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const data = await api.getDashboardOrders({
        status: orderStatusFilter || undefined,
        limit: 50,
      });
      setOrders(data.items);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingOrders(false);
    }
  }, [orderStatusFilter]);

  // Load Users (Admin)
  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const data = await api.getUsers({ q: userSearch || undefined, limit: 50 });
      setUsersList(data.items);
    } catch (err) {
      console.error(err);
    }
  }, [isAdmin, userSearch]);

  // Load Transactions (Admin)
  const loadTransactions = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const data = await api.getTransactions({ limit: 50 });
      setTransactions(data.items);
    } catch (err) {
      console.error(err);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (activeTab === 'overview') loadAnalytics();
    else if (activeTab === 'products') loadProducts();
    else if (activeTab === 'orders') loadOrders();
    else if (activeTab === 'users' && isAdmin) loadUsers();
    else if (activeTab === 'transactions' && isAdmin) loadTransactions();
  }, [activeTab, loadAnalytics, loadProducts, loadOrders, loadUsers, loadTransactions, isAdmin]);

  // Product Add/Edit Handlers
  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      category: 'Electronics',
      brand: '',
      price: '',
      stock: '',
      lowStockThreshold: 5,
      images: '',
      description: '',
    });
    setProductModalOpen(true);
  };

  const handleOpenEditProduct = (prod) => {
    setEditingProduct(prod);
    setProductForm({
      name: prod.name,
      category: prod.category,
      brand: prod.brand || '',
      price: prod.price,
      stock: prod.stock,
      lowStockThreshold: prod.lowStockThreshold || 5,
      images: (prod.images || []).join('\n'),
      description: prod.description || '',
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      const imageList = productForm.images
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        name: productForm.name,
        category: productForm.category,
        brand: productForm.brand || undefined,
        price: Number(productForm.price),
        stock: Number(productForm.stock),
        lowStockThreshold: Number(productForm.lowStockThreshold || 5),
        images: imageList,
        description: productForm.description,
      };

      if (editingProduct) {
        await api.updateProduct(editingProduct._id, payload);
        if (onNotify) onNotify('Product updated successfully', 'success');
      } else {
        await api.createProduct(payload);
        if (onNotify) onNotify('New product created!', 'success');
      }
      setProductModalOpen(false);
      loadProducts();
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await api.deleteProduct(id);
      if (onNotify) onNotify('Product deleted', 'info');
      loadProducts();
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  const handleOpenStockModal = (prod) => {
    setSelectedStockProduct(prod);
    setStockValue(prod.stock);
    setStockModalOpen(true);
  };

  const handleSaveStock = async (e) => {
    e.preventDefault();
    try {
      await api.updateStock(selectedStockProduct._id, { stock: Number(stockValue) });
      if (onNotify) onNotify('Stock quantity updated', 'success');
      setStockModalOpen(false);
      loadProducts();
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  // Order Fulfilment Status Handlers
  const handleOpenStatusModal = (order) => {
    setSelectedOrder(order);
    setNewStatus(
      order.status === 'pending'
        ? 'processing'
        : order.status === 'processing'
        ? 'shipped'
        : 'delivered',
    );
    setTrackingNumber(order.trackingNumber || '');
    setStatusNote('');
    setStatusModalOpen(true);
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    try {
      await api.updateOrderStatus(selectedOrder._id, {
        status: newStatus,
        trackingNumber: trackingNumber || undefined,
        note: statusNote || undefined,
      });
      if (onNotify) onNotify(`Order #${selectedOrder._id.slice(-8)} updated to ${newStatus}`, 'success');
      setStatusModalOpen(false);
      loadOrders();
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  // Admin user toggle
  const handleToggleUserStatus = async (u) => {
    try {
      await api.updateUser(u._id, { isActive: !u.isActive });
      if (onNotify) onNotify(`User status changed for ${u.name}`, 'info');
      loadUsers();
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  const handleChangeUserRole = async (u, newRole) => {
    try {
      await api.updateUser(u._id, { role: newRole });
      if (onNotify) onNotify(`User role updated to ${newRole}`, 'success');
      loadUsers();
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 800 }}>
            {isAdmin ? 'Marketplace Administration' : `Vendor Portal: ${user?.storeName || user?.name}`}
          </h1>
          <p style={{ color: 'var(--text-muted)' }}>
            {isAdmin ? 'System overview, vendor sales analytics, product catalog and user control' : 'Manage your store catalog, real-time inventory, and customer fulfillment'}
          </p>
        </div>

        {activeTab === 'products' && (
          <button className="btn btn-primary" onClick={handleOpenAddProduct}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add New Product
          </button>
        )}
      </div>

      {/* Dashboard Navigation Tabs */}
      <nav className="dashboard-nav">
        <button
          className={`dashboard-tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview & Analytics
        </button>
        <button
          className={`dashboard-tab ${activeTab === 'products' ? 'active' : ''}`}
          onClick={() => setActiveTab('products')}
        >
          Product Inventory
        </button>
        <button
          className={`dashboard-tab ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          Customer Orders
        </button>
        {isAdmin && (
          <>
            <button
              className={`dashboard-tab ${activeTab === 'users' ? 'active' : ''}`}
              onClick={() => setActiveTab('users')}
            >
              User Accounts
            </button>
            <button
              className={`dashboard-tab ${activeTab === 'transactions' ? 'active' : ''}`}
              onClick={() => setActiveTab('transactions')}
            >
              Transaction Ledger
            </button>
          </>
        )}
      </nav>

      {/* TAB 1: OVERVIEW & ANALYTICS */}
      {activeTab === 'overview' && (
        <div>
          {loadingAnalytics || !analytics ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>Loading sales analytics...</div>
          ) : (
            <>
              {/* Metrics Grid */}
              <div className="metrics-grid">
                <div className="metric-card">
                  <div className="metric-title">Gross Revenue (30d)</div>
                  <div className="metric-value">{formatCurrency(analytics.summary.revenue || 0)}</div>
                </div>
                <div className="metric-card">
                  <div className="metric-title">Paid Orders</div>
                  <div className="metric-value">{analytics.summary.orders || 0}</div>
                </div>
                <div className="metric-card">
                  <div className="metric-title">Average Order Value</div>
                  <div className="metric-value">{formatCurrency(analytics.summary.averageOrderValue || 0)}</div>
                </div>
                <div className="metric-card">
                  <div className="metric-title">Active Products</div>
                  <div className="metric-value">{analytics.inventory.activeProducts || 0}</div>
                </div>
                <div className="metric-card" style={{ borderColor: analytics.inventory.lowStockProducts > 0 ? 'var(--warning)' : undefined }}>
                  <div className="metric-title">Low Stock Alerts</div>
                  <div className="metric-value" style={{ color: analytics.inventory.lowStockProducts > 0 ? 'var(--warning)' : undefined }}>
                    {analytics.inventory.lowStockProducts || 0}
                  </div>
                </div>
              </div>

              {/* Top Products Table */}
              <div className="card" style={{ marginBottom: '2rem' }}>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem' }}>Top Selling Products</h3>
                {analytics.topProducts.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No completed sales recorded in this period.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Product Name</th>
                          <th>Units Sold</th>
                          <th>Total Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics.topProducts.map((p, i) => (
                          <tr key={i}>
                            <td style={{ fontWeight: 600 }}>{p.name}</td>
                            <td>{p.quantity}</td>
                            <td style={{ fontWeight: 700 }}>{formatCurrency(p.revenue)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: PRODUCT INVENTORY */}
      {activeTab === 'products' && (
        <div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
            <input
              className="form-input"
              type="text"
              placeholder="Search products by title..."
              style={{ maxWidth: '300px' }}
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
            />
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.875rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={lowStockFilter}
                onChange={(e) => setLowStockFilter(e.target.checked)}
              />
              <span>Filter Low Stock Only</span>
            </label>
          </div>

          {loadingProducts ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>Loading inventory...</div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Sold</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{p.name}</div>
                        {isAdmin && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Seller: {p.seller?.storeName || p.seller?.name}</span>}
                      </td>
                      <td><span className="badge badge-neutral">{p.category}</span></td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(p.price)}</td>
                      <td>
                        <span className={`badge ${p.stock <= 0 ? 'badge-danger' : p.stock <= (p.lowStockThreshold || 5) ? 'badge-warning' : 'badge-success'}`}>
                          {p.stock} in stock
                        </span>
                      </td>
                      <td>{p.sold || 0}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleOpenStockModal(p)}
                            title="Adjust inventory count"
                          >
                            Stock
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleOpenEditProduct(p)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => handleDeleteProduct(p._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CUSTOMER ORDERS */}
      {activeTab === 'orders' && (
        <div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1.25rem' }}>
            <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Status Filter:</label>
            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
            >
              <option value="">All Orders</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {loadingOrders ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>Loading orders...</div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o._id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>#{o._id.slice(-8).toUpperCase()}</td>
                      <td>
                        <div>{o.user?.name || o.shippingAddress?.fullName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{o.user?.email}</div>
                      </td>
                      <td>{o.items?.length || 0} item(s)</td>
                      <td style={{ fontWeight: 800 }}>{formatCurrency(o.sellerSubtotal || o.total)}</td>
                      <td>
                        <span className={`badge ${o.paymentStatus === 'paid' ? 'badge-success' : 'badge-neutral'}`}>
                          {o.paymentMethod} / {o.paymentStatus}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${o.status === 'delivered' ? 'badge-success' : o.status === 'cancelled' ? 'badge-danger' : 'badge-warning'}`}>
                          {o.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-primary btn-sm"
                          disabled={['delivered', 'cancelled'].includes(o.status)}
                          onClick={() => handleOpenStatusModal(o)}
                        >
                          Update Status
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: USERS (ADMIN ONLY) */}
      {activeTab === 'users' && isAdmin && (
        <div>
          <div style={{ marginBottom: '1.25rem' }}>
            <input
              className="form-input"
              type="text"
              placeholder="Search user name or email..."
              style={{ maxWidth: '300px' }}
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
          </div>

          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Account Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {usersList.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{u.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{u.email}</div>
                      {u.storeName && <span className="badge badge-neutral">Store: {u.storeName}</span>}
                    </td>
                    <td>
                      <select
                        className="form-select"
                        style={{ width: 'auto', padding: '0.25rem 0.5rem', fontSize: '0.8125rem' }}
                        value={u.role}
                        disabled={String(u._id) === String(user._id)}
                        onChange={(e) => handleChangeUserRole(u, e.target.value)}
                      >
                        <option value="buyer">buyer</option>
                        <option value="seller">seller</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td>
                      <span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>
                        {u.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td>
                      {String(u._id) !== String(user._id) && (
                        <button
                          className={`btn btn-sm ${u.isActive ? 'btn-outline-danger' : 'btn-secondary'}`}
                          onClick={() => handleToggleUserStatus(u)}
                        >
                          {u.isActive ? 'Disable User' : 'Enable User'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: TRANSACTIONS LEDGER (ADMIN ONLY) */}
      {activeTab === 'transactions' && isAdmin && (
        <div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Order</th>
                  <th>User</th>
                  <th>Provider</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Reference</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t._id}>
                    <td style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                      {new Date(t.createdAt).toLocaleString()}
                    </td>
                    <td style={{ fontFamily: 'monospace' }}>#{t.order?.slice(-8) || '-'}</td>
                    <td>{t.user?.name || t.user?.email || '-'}</td>
                    <td><span className="badge badge-neutral">{t.provider}</span></td>
                    <td style={{ fontWeight: 800 }}>{formatCurrency(t.amount)}</td>
                    <td>
                      <span className={`badge ${t.status === 'succeeded' ? 'badge-success' : t.status === 'failed' ? 'badge-danger' : 'badge-neutral'}`}>
                        {t.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>{t.reference || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Add / Edit Product */}
      <Modal
        isOpen={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        title={editingProduct ? 'Edit Marketplace Product' : 'Add New Product'}
        maxWidth="640px"
      >
        <form onSubmit={handleSaveProduct}>
          <div className="form-group">
            <label className="form-label">Product Name *</label>
            <input
              className="form-input"
              type="text"
              required
              value={productForm.name}
              onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
              placeholder="e.g. Wireless Noise Cancelling Headphones"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select
                className="form-select"
                value={productForm.category}
                onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Brand</label>
              <input
                className="form-input"
                type="text"
                value={productForm.brand}
                onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                placeholder="e.g. Sony, Apple, Nike"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Price (FCFA) *</label>
              <input
                className="form-input"
                type="number"
                step="1"
                min="0"
                required
                value={productForm.price}
                onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Stock Units *</label>
              <input
                className="form-input"
                type="number"
                min="0"
                required
                value={productForm.stock}
                onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Low Stock Alert</label>
              <input
                className="form-input"
                type="number"
                min="0"
                value={productForm.lowStockThreshold}
                onChange={(e) => setProductForm({ ...productForm, lowStockThreshold: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Image URLs (one per line)</label>
            <textarea
              className="form-textarea"
              rows={2}
              value={productForm.images}
              onChange={(e) => setProductForm({ ...productForm, images: e.target.value })}
              placeholder="https://images.unsplash.com/photo-..."
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              rows={3}
              value={productForm.description}
              onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
              placeholder="Detailed specifications and key features..."
            />
          </div>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setProductModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Quick Stock Adjustment */}
      <Modal
        isOpen={stockModalOpen}
        onClose={() => setStockModalOpen(false)}
        title={`Adjust Stock: ${selectedStockProduct?.name}`}
      >
        <form onSubmit={handleSaveStock}>
          <div className="form-group">
            <label className="form-label">Current Stock Count</label>
            <input
              className="form-input"
              type="number"
              min="0"
              required
              value={stockValue}
              onChange={(e) => setStockValue(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStockValue(Number(stockValue) + 5)}>+5 units</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStockValue(Number(stockValue) + 10)}>+10 units</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStockValue(Number(stockValue) + 50)}>+50 units</button>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Update Inventory
          </button>
        </form>
      </Modal>

      {/* Modal: Update Order Fulfilment Status */}
      <Modal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        title={`Update Order #${selectedOrder?._id?.slice(-8).toUpperCase()}`}
      >
        <form onSubmit={handleUpdateStatus}>
          <div className="form-group">
            <label className="form-label">Next Fulfilment Status</label>
            <select
              className="form-select"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
            >
              <option value="processing">Processing (Preparing for shipment)</option>
              <option value="shipped">Shipped (In transit with courier)</option>
              <option value="delivered">Delivered (Handed to customer)</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {newStatus === 'shipped' && (
            <div className="form-group">
              <label className="form-label">Tracking Number</label>
              <input
                className="form-input"
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="e.g. TRK9832048"
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Status Note (Optional)</label>
            <input
              className="form-input"
              type="text"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="e.g. Package dispatched via DHL Express"
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
            Confirm Status Update
          </button>
        </form>
      </Modal>
    </div>
  );
}
