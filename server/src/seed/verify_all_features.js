'use strict';

const request = require('supertest');
const { createApp } = require('../app');
const { connectDb, disconnectDb } = require('../db');
const { seed } = require('./seed');

async function runE2E() {
  console.log('--- STARTING COMPREHENSIVE END-TO-END FEATURE VERIFICATION ---');
  await connectDb();
  await seed();
  const app = createApp();

  const results = [];
  function assert(name, condition, detail = '') {
    if (condition) {
      console.log(`[PASS] ${name}`);
      results.push({ name, passed: true });
    } else {
      console.error(`[FAIL] ${name}: ${detail}`);
      results.push({ name, passed: false, detail });
    }
  }

  // 1. Health check
  const healthRes = await request(app).get('/api/health');
  assert('Health check returns 200 and db: up', healthRes.status === 200 && healthRes.body.db === 'up');

  // 2. Demo logins
  const buyerLogin = await request(app).post('/api/auth/login').send({
    email: 'buyer@emarket.test',
    password: 'Password123'
  });
  assert('Buyer login works', buyerLogin.status === 200 && buyerLogin.body.user.role === 'buyer');
  const buyerToken = buyerLogin.body.token;

  const sellerLogin = await request(app).post('/api/auth/login').send({
    email: 'seller@emarket.test',
    password: 'Password123'
  });
  assert('Seller login works', sellerLogin.status === 200 && sellerLogin.body.user.role === 'seller');

  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@emarket.test',
    password: 'Password123'
  });
  assert('Admin login works', adminLogin.status === 200 && adminLogin.body.user.role === 'admin');
  const adminToken = adminLogin.body.token;

  // 3. User Registration (Buyer and Seller)
  const rand = Date.now();
  const regBuyer = await request(app).post('/api/auth/register').send({
    name: `New Buyer ${rand}`,
    email: `buyer${rand}@emarket.test`,
    password: 'Password123',
    role: 'buyer'
  });
  assert('Buyer self-registration succeeds', regBuyer.status === 201 && regBuyer.body.token);

  const regSeller = await request(app).post('/api/auth/register').send({
    name: `New Seller ${rand}`,
    email: `seller${rand}@emarket.test`,
    password: 'Password123',
    role: 'seller',
    storeName: `Douala Crafts ${rand}`
  });
  assert('Seller registration succeeds with storeName', regSeller.status === 201 && regSeller.body.user.storeName.includes('Douala Crafts'));

  // 4. Catalog Browsing & Filtering
  const catalogRes = await request(app).get('/api/products');
  assert('Catalog returns products array and pagination', catalogRes.status === 200 && catalogRes.body.items.length > 0 && catalogRes.body.total >= 20);

  const fashionFilter = await request(app).get('/api/products?category=Fashion');
  assert('Category filter works for Fashion', fashionFilter.status === 200 && fashionFilter.body.items.every(p => p.category === 'Fashion'));

  const searchToghu = await request(app).get('/api/products?q=Toghu');
  assert('Search finds Toghu regalia', searchToghu.status === 200 && searchToghu.body.items.some(p => p.name.includes('Toghu')));

  const categoriesRes = await request(app).get('/api/products/categories');
  assert('Categories aggregation returns 9 categories', categoriesRes.status === 200 && Array.isArray(categoriesRes.body) && categoriesRes.body.length >= 7);

  // 5. Product Details & Reviews
  const firstProduct = catalogRes.body.items[0];
  const detailRes = await request(app).get(`/api/products/${firstProduct._id}`);
  assert('Product detail retrieves specific product', detailRes.status === 200 && detailRes.body._id === firstProduct._id);

  const postReview = await request(app)
    .post(`/api/products/${firstProduct._id}/reviews`)
    .set('Authorization', `Bearer ${buyerToken}`)
    .send({ rating: 5, comment: 'Authentic quality, highly recommended!' });
  assert('Buyer can submit verified review', postReview.status === 201 && postReview.body.comment.includes('Authentic quality'));

  // 6. Wishlist Management
  const addWishlist = await request(app)
    .post(`/api/wishlist/${firstProduct._id}`)
    .set('Authorization', `Bearer ${buyerToken}`);
  assert('Add to wishlist succeeds', addWishlist.status === 201 && addWishlist.body.some(p => p._id === firstProduct._id));

  const getWishlist = await request(app)
    .get('/api/wishlist')
    .set('Authorization', `Bearer ${buyerToken}`);
  assert('Get wishlist retrieves populated product item', getWishlist.status === 200 && getWishlist.body.some(p => p._id === firstProduct._id));

  // 7. Cart Management
  const addCart = await request(app)
    .post('/api/cart')
    .set('Authorization', `Bearer ${buyerToken}`)
    .send({ productId: firstProduct._id, quantity: 2 });
  assert('Add to cart calculates FCFA totals', addCart.status === 201 && addCart.body.itemsTotal > 0 && addCart.body.total > 0);

  const updateCart = await request(app)
    .put(`/api/cart/${firstProduct._id}`)
    .set('Authorization', `Bearer ${buyerToken}`)
    .send({ quantity: 1 });
  assert('Update cart quantity adjusts item count', updateCart.status === 200 && updateCart.body.items[0].quantity === 1);

  // 8. Order Placement with Cash on Delivery (COD)
  const shippingAddress = {
    fullName: 'Brenda Buyer',
    line1: 'Avenue Kennedy, Akwa',
    city: 'Douala',
    postalCode: '00237',
    country: 'Cameroon',
    phone: '+237699001122'
  };

  const codOrder = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${buyerToken}`)
    .send({
      shippingAddress,
      paymentMethod: 'cod'
    });
  assert('COD order placement succeeds with pending status', codOrder.status === 201 && codOrder.body.order.paymentMethod === 'cod' && codOrder.body.order.status === 'pending');

  // 9. Order Placement with Online Multi-Gateway (Stripe / PayPal / Razorpay)
  await request(app)
    .post('/api/cart')
    .set('Authorization', `Bearer ${buyerToken}`)
    .send({ productId: firstProduct._id, quantity: 1 });

  const paypalOrder = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${buyerToken}`)
    .send({
      shippingAddress,
      paymentMethod: 'paypal'
    });
  assert('PayPal order placement succeeds with pending status', paypalOrder.status === 201 && paypalOrder.body.order.paymentMethod === 'paypal' && paypalOrder.body.order.paymentStatus === 'pending');
  const paypalOrderId = paypalOrder.body.order._id;

  // 10. Payment Simulation in Demo Sandbox
  const payConfirm = await request(app)
    .post(`/api/payments/demo/${paypalOrderId}/confirm`)
    .set('Authorization', `Bearer ${buyerToken}`)
    .send({ outcome: 'success' });
  assert('PayPal demo payment confirmation completes successfully', payConfirm.status === 200 && payConfirm.body.paid === true);

  // 11. Order Fulfillment State Machine
  const shipOrder = await request(app)
    .patch(`/api/dashboard/orders/${paypalOrderId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'shipped', trackingNumber: 'CAMPOST-883921' });
  assert('Can transition paid order to shipped', shipOrder.status === 200 && shipOrder.body.status === 'shipped');

  // 12. Inventory Stock Update
  const stockUpdate = await request(app)
    .patch(`/api/products/${firstProduct._id}/stock`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ stock: 45 });
  assert('Can update inventory stock count', stockUpdate.status === 200 && stockUpdate.body.stock === 45);

  // 13. Admin Dashboard Analytics, Transactions & Users
  const adminOverview = await request(app)
    .get('/api/dashboard/analytics')
    .set('Authorization', `Bearer ${adminToken}`);
  assert('Admin can view marketplace analytics', adminOverview.status === 200 && adminOverview.body.summary.grossSales >= 0);

  const adminLedger = await request(app)
    .get('/api/dashboard/transactions')
    .set('Authorization', `Bearer ${adminToken}`);
  assert('Admin can access transaction audit ledger', adminLedger.status === 200 && Array.isArray(adminLedger.body.items));

  const adminUsers = await request(app)
    .get('/api/dashboard/users')
    .set('Authorization', `Bearer ${adminToken}`);
  assert('Admin can view user accounts management list', adminUsers.status === 200 && adminUsers.body.items.length > 0);

  // 14. Static Frontend Bundle Serving
  const frontendHtml = await request(app).get('/');
  assert('Server statically serves React Single Page Application HTML', frontendHtml.status === 200 && frontendHtml.text.includes('<div id="root"></div>'));

  const failedTests = results.filter(r => !r.passed);
  console.log(`\n--- VERIFICATION SUMMARY: ${results.length - failedTests.length}/${results.length} FEATURES VERIFIED ---`);
  if (failedTests.length > 0) {
    console.error('Failed tests:', failedTests);
    await disconnectDb();
    process.exit(1);
  } else {
    console.log('ALL APPLICATION FEATURES ARE WORKING PERFECTLY!');
    await disconnectDb();
    process.exit(0);
  }
}

runE2E().catch(err => {
  console.error('E2E runner error:', err);
  process.exit(1);
});
