// API Client for E-Market
const API_BASE = '/api';

export function getToken() {
  return localStorage.getItem('emarket_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('emarket_token', token);
  else localStorage.removeItem('emarket_token');
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const token = getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
    config.body = JSON.stringify(config.body);
  }

  const res = await fetch(url, config);

  if (res.status === 204) {
    return null;
  }

  let data;
  try {
    data = await res.json();
  } catch (err) {
    data = null;
  }

  if (!res.ok) {
    const detailMessages =
      Array.isArray(data?.details) && data.details.length > 0
        ? data.details.map((d) => d.message || d.path).filter(Boolean).join('. ')
        : '';
    const errorMsg =
      detailMessages ||
      data?.message ||
      (data?.errors ? data.errors.map((e) => e.message).join(', ') : `Request failed with status ${res.status}`);
    const error = new Error(errorMsg);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  // Auth
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  getMe: () => request('/auth/me'),
  updateProfile: (body) => request('/auth/me', { method: 'PUT', body }),
  changePassword: (body) => request('/auth/me/password', { method: 'PUT', body }),

  // Catalog & Products
  getProducts: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) q.append(k, v);
    });
    return request(`/products?${q.toString()}`);
  },
  getCategories: () => request('/products/categories'),
  getProduct: (id) => request(`/products/${id}`),
  createProduct: (body) => request('/products', { method: 'POST', body }),
  updateProduct: (id, body) => request(`/products/${id}`, { method: 'PUT', body }),
  updateStock: (id, body) => request(`/products/${id}/stock`, { method: 'PATCH', body }),
  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),

  // Reviews
  getReviews: (productId) => request(`/products/${productId}/reviews`),
  addReview: (productId, body) => request(`/products/${productId}/reviews`, { method: 'POST', body }),
  deleteReview: (productId, reviewId) => request(`/products/${productId}/reviews/${reviewId}`, { method: 'DELETE' }),

  // Cart
  getCart: () => request('/cart'),
  addToCart: (productId, quantity = 1) => request('/cart', { method: 'POST', body: { productId, quantity } }),
  updateCartItem: (productId, quantity) => request(`/cart/${productId}`, { method: 'PUT', body: { quantity } }),
  removeFromCart: (productId) => request(`/cart/${productId}`, { method: 'DELETE' }),
  clearCart: () => request('/cart', { method: 'DELETE' }),

  // Wishlist
  getWishlist: () => request('/wishlist'),
  addToWishlist: (productId) => request(`/wishlist/${productId}`, { method: 'POST' }),
  removeFromWishlist: (productId) => request(`/wishlist/${productId}`, { method: 'DELETE' }),

  // Orders
  placeOrder: (body) => request('/orders', { method: 'POST', body }),
  getMyOrders: () => request('/orders/mine'),
  getOrder: (id) => request(`/orders/${id}`),
  cancelOrder: (id) => request(`/orders/${id}/cancel`, { method: 'POST' }),
  payOrder: (id) => request(`/orders/${id}/pay`, { method: 'POST' }),

  // Payments
  getPaymentConfig: () => request('/payments/config'),
  confirmDemoPayment: (orderId, body) => request(`/payments/demo/${orderId}/confirm`, { method: 'POST', body }),
  verifyStripe: (orderId, sessionId) => request('/payments/stripe/verify', { method: 'POST', body: { orderId, sessionId } }),

  // Dashboard (Seller & Admin)
  getAnalytics: (days = 30) => request(`/dashboard/analytics?days=${days}`),
  getDashboardProducts: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) q.append(k, v);
    });
    return request(`/dashboard/products?${q.toString()}`);
  },
  getDashboardOrders: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) q.append(k, v);
    });
    return request(`/dashboard/orders?${q.toString()}`);
  },
  updateOrderStatus: (id, body) => request(`/dashboard/orders/${id}/status`, { method: 'PATCH', body }),
  getUsers: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) q.append(k, v);
    });
    return request(`/dashboard/users?${q.toString()}`);
  },
  updateUser: (id, body) => request(`/dashboard/users/${id}`, { method: 'PATCH', body }),
  getTransactions: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) q.append(k, v);
    });
    return request(`/dashboard/transactions?${q.toString()}`);
  },
};
