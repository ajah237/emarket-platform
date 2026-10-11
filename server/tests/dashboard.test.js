'use strict';

const { app, request, startDb, stopDb, clearDb, makeUser, makeProduct, address } = require('./helpers');
const Transaction = require('../src/models/Transaction');
const User = require('../src/models/User');

beforeAll(startDb);
afterAll(stopDb);
afterEach(clearDb);

async function orderFrom(buyer, lines) {
  for (const [product, quantity] of lines) {
    await request(app).post('/api/cart').set(buyer.auth).send({ productId: String(product._id), quantity });
  }
  const res = await request(app).post('/api/orders').set(buyer.auth).send({ paymentMethod: 'cod', shippingAddress: address });
  return res.body.order;
}

describe('dashboard', () => {
  test('buyers are forbidden; sellers and admins allowed', async () => {
    const buyer = await makeUser('buyer');
    const seller = await makeUser('seller');
    expect((await request(app).get('/api/dashboard/analytics').set(buyer.auth)).status).toBe(403);
    expect((await request(app).get('/api/dashboard/analytics').set(seller.auth)).status).toBe(200);
  });

  test('sellers only see their own products, order lines and sales', async () => {
    const s1 = await makeUser('seller');
    const s2 = await makeUser('seller');
    const admin = await makeUser('admin');
    const buyer = await makeUser('buyer');
    const p1 = await makeProduct(s1.user, { name: 'S1 item', price: 10, stock: 10 });
    const p2 = await makeProduct(s2.user, { name: 'S2 item', price: 100, stock: 10 });
    await orderFrom(buyer, [[p1, 2], [p2, 1]]);

    const prods = await request(app).get('/api/dashboard/products').set(s1.auth);
    expect(prods.body.items.map((p) => p.name)).toEqual(['S1 item']);

    const orders = await request(app).get('/api/dashboard/orders').set(s1.auth);
    expect(orders.body.items).toHaveLength(1);
    expect(orders.body.items[0].items.map((i) => i.name)).toEqual(['S1 item']);
    expect(orders.body.items[0].sellerSubtotal).toBe(20);

    const a1 = await request(app).get('/api/dashboard/analytics').set(s1.auth);
    expect(a1.body.summary).toMatchObject({ orders: 1, grossSales: 20, unitsSold: 2, products: 1 });
    expect(a1.body.users).toBeUndefined();
    expect(a1.body.daily).toHaveLength(30);
    expect(a1.body.daily.at(-1).sales).toBe(20);

    const all = await request(app).get('/api/dashboard/analytics').set(admin.auth);
    expect(all.body.summary).toMatchObject({ orders: 1, grossSales: 120, unitsSold: 3, products: 2 });
    expect(all.body.users).toMatchObject({ buyer: 1, seller: 2, admin: 1 });
    expect(all.body.ordersByStatus.pending).toBe(1);
  });

  test('order fulfilment flow: transitions are enforced and COD is collected on delivery', async () => {
    const seller = await makeUser('seller');
    const otherSeller = await makeUser('seller');
    const buyer = await makeUser('buyer');
    const p = await makeProduct(seller.user, { stock: 5 });
    const order = await orderFrom(buyer, [[p, 1]]);
    const patch = (who, body) => request(app).patch(`/api/dashboard/orders/${order._id}/status`).set(who.auth).send(body);

    expect((await patch(otherSeller, { status: 'processing' })).status).toBe(404);
    expect((await patch(seller, { status: 'delivered' })).status).toBe(400);
    expect((await patch(seller, { status: 'processing' })).body.status).toBe('processing');
    const shipped = await patch(seller, { status: 'shipped', trackingNumber: 'TRK123' });
    expect(shipped.body).toMatchObject({ status: 'shipped', trackingNumber: 'TRK123' });
    expect((await patch(seller, { status: 'cancelled' })).status).toBe(400);
    const delivered = await patch(seller, { status: 'delivered' });
    expect(delivered.body).toMatchObject({ status: 'delivered', paymentStatus: 'paid' });
    expect(delivered.body.statusHistory.map((h) => h.status)).toEqual(['pending', 'processing', 'shipped', 'delivered']);
    expect((await Transaction.findOne({ order: order._id })).status).toBe('succeeded');

    // Buyer sees tracking info.
    const view = await request(app).get(`/api/orders/${order._id}`).set(buyer.auth);
    expect(view.body.trackingNumber).toBe('TRK123');

    // A delivered purchase marks the review as verified.
    const review = await request(app).post(`/api/products/${p._id}/reviews`).set(buyer.auth).send({ rating: 5 });
    expect(review.body.verifiedPurchase).toBe(true);
  });

  test('unpaid online orders cannot be shipped', async () => {
    const seller = await makeUser('seller');
    const buyer = await makeUser('buyer');
    const p = await makeProduct(seller.user, { stock: 5 });
    await request(app).post('/api/cart').set(buyer.auth).send({ productId: String(p._id), quantity: 1 });
    const { body } = await request(app).post('/api/orders').set(buyer.auth).send({ paymentMethod: 'stripe', shippingAddress: address });
    const url = `/api/dashboard/orders/${body.order._id}/status`;
    await request(app).patch(url).set(seller.auth).send({ status: 'processing' });
    expect((await request(app).patch(url).set(seller.auth).send({ status: 'shipped' })).status).toBe(400);
  });

  test('admin-only endpoints: users, transactions, role/status management', async () => {
    const admin = await makeUser('admin');
    const seller = await makeUser('seller');
    const buyer = await makeUser('buyer');
    expect((await request(app).get('/api/dashboard/users').set(seller.auth)).status).toBe(403);
    expect((await request(app).get('/api/dashboard/transactions').set(seller.auth)).status).toBe(403);

    const users = await request(app).get('/api/dashboard/users?role=buyer').set(admin.auth);
    expect(users.body.items).toHaveLength(1);
    expect(users.body.items[0].password).toBeUndefined();

    const disable = await request(app).patch(`/api/dashboard/users/${buyer.user._id}`).set(admin.auth).send({ isActive: false });
    expect(disable.body.isActive).toBe(false);
    expect((await request(app).get('/api/auth/me').set(buyer.auth)).status).toBe(401);

    const promote = await request(app).patch(`/api/dashboard/users/${seller.user._id}`).set(admin.auth).send({ role: 'admin' });
    expect(promote.body.role).toBe('admin');
    expect((await request(app).patch(`/api/dashboard/users/${admin.user._id}`).set(admin.auth).send({ role: 'buyer' })).status).toBe(400);
    expect((await User.findById(admin.user._id)).role).toBe('admin');

    expect((await request(app).get('/api/dashboard/transactions').set(admin.auth)).status).toBe(200);
  });
});

describe('platform hardening', () => {
  test('security headers are set and x-powered-by is hidden', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toBeDefined();
  });

  test('unknown API routes return JSON 404 and malformed JSON returns 400', async () => {
    const nf = await request(app).get('/api/nope');
    expect(nf.status).toBe(404);
    expect(nf.body.message).toMatch(/not found/i);
    const bad = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(bad.status).toBe(400);
  });

  test('CORS only allows configured origins', async () => {
    const ok = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    const evil = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    expect(evil.headers['access-control-allow-origin']).toBeUndefined();
  });
});
