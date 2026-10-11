'use strict';

const mongoose = require('mongoose');
const { app, request, startDb, stopDb, clearDb, makeUser, makeProduct, address } = require('./helpers');
const Product = require('../src/models/Product');
const Transaction = require('../src/models/Transaction');
const config = require('../src/config');

beforeAll(startDb);
afterAll(stopDb);
afterEach(clearDb);

async function setup({ stock = 5, price = 10 } = {}) {
  const seller = await makeUser('seller');
  const buyer = await makeUser('buyer');
  const product = await makeProduct(seller.user, { stock, price });
  return { seller, buyer, product };
}

describe('cart & wishlist', () => {
  test('add, merge, update, remove and clear cart items with totals', async () => {
    const { buyer, product } = await setup({ price: 20 });
    let res = await request(app).post('/api/cart').set(buyer.auth).send({ productId: String(product._id), quantity: 2 });
    expect(res.status).toBe(201);
    expect(res.body.items[0].quantity).toBe(2);
    expect(res.body).toMatchObject({
      itemsTotal: 40,
      shippingFee: config.shippingFlat,
      tax: 2,
      total: 40 + config.shippingFlat + 2,
    });

    res = await request(app).post('/api/cart').set(buyer.auth).send({ productId: String(product._id), quantity: 1 });
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].quantity).toBe(3);

    res = await request(app).put(`/api/cart/${product._id}`).set(buyer.auth).send({ quantity: 1 });
    expect(res.body.items[0].quantity).toBe(1);

    res = await request(app).delete(`/api/cart/${product._id}`).set(buyer.auth);
    expect(res.body.items).toHaveLength(0);
    expect(res.body.total).toBe(0);
  });

  test('cannot add more than available stock or non-existent products', async () => {
    const { buyer, product } = await setup({ stock: 2 });
    const over = await request(app).post('/api/cart').set(buyer.auth).send({ productId: String(product._id), quantity: 3 });
    expect(over.status).toBe(400);
    const ghost = await request(app)
      .post('/api/cart')
      .set(buyer.auth)
      .send({ productId: new mongoose.Types.ObjectId().toString(), quantity: 1 });
    expect(ghost.status).toBe(404);
    const zero = await request(app).post('/api/cart').set(buyer.auth).send({ productId: String(product._id), quantity: 0 });
    expect(zero.status).toBe(400);
  });

  test('wishlist add is idempotent and remove works', async () => {
    const { buyer, product } = await setup();
    await request(app).post(`/api/wishlist/${product._id}`).set(buyer.auth);
    const res = await request(app).post(`/api/wishlist/${product._id}`).set(buyer.auth);
    expect(res.body).toHaveLength(1);
    const removed = await request(app).delete(`/api/wishlist/${product._id}`).set(buyer.auth);
    expect(removed.body).toHaveLength(0);
  });

  test('cart requires authentication', async () => {
    expect((await request(app).get('/api/cart')).status).toBe(401);
  });
});

describe('orders', () => {
  async function placeCod(buyer, product, quantity = 2) {
    await request(app).post('/api/cart').set(buyer.auth).send({ productId: String(product._id), quantity });
    return request(app).post('/api/orders').set(buyer.auth).send({ paymentMethod: 'cod', shippingAddress: address });
  }

  test('placing a COD order reserves stock, clears the cart and records a pending transaction', async () => {
    const { buyer, product } = await setup({ stock: 5, price: 10 });
    const res = await placeCod(buyer, product, 2);
    expect(res.status).toBe(201);
    expect(res.body.order).toMatchObject({ status: 'pending', paymentMethod: 'cod', paymentStatus: 'pending', itemsTotal: 20 });
    expect(res.body.order.shippingAddress.line1).toBe(address.line1);
    expect(res.body.payment).toBeNull();

    const fresh = await Product.findById(product._id);
    expect(fresh.stock).toBe(3);
    expect(fresh.sold).toBe(2);
    expect((await request(app).get('/api/cart').set(buyer.auth)).body.items).toHaveLength(0);
    const tx = await Transaction.findOne({ order: res.body.order._id });
    expect(tx).toMatchObject({ provider: 'cod', status: 'pending' });

    const raw = await mongoose.connection.collection('orders').findOne({ _id: new mongoose.Types.ObjectId(res.body.order._id) });
    expect(raw.shippingAddress.phone).toMatch(/^enc:v1:/);
  });

  test('cannot order an empty cart or with missing address fields', async () => {
    const { buyer, product } = await setup();
    const empty = await request(app).post('/api/orders').set(buyer.auth).send({ paymentMethod: 'cod', shippingAddress: address });
    expect(empty.status).toBe(400);
    await request(app).post('/api/cart').set(buyer.auth).send({ productId: String(product._id), quantity: 1 });
    const bad = await request(app)
      .post('/api/orders')
      .set(buyer.auth)
      .send({ paymentMethod: 'cod', shippingAddress: { ...address, line1: '' } });
    expect(bad.status).toBe(400);
    const badMethod = await request(app)
      .post('/api/orders')
      .set(buyer.auth)
      .send({ paymentMethod: 'bitcoin', shippingAddress: address });
    expect(badMethod.status).toBe(400);
  });

  test('client-supplied prices are ignored', async () => {
    const { buyer, product } = await setup({ price: 99 });
    await request(app).post('/api/cart').set(buyer.auth).send({ productId: String(product._id), quantity: 1, price: 0.01 });
    const res = await request(app)
      .post('/api/orders')
      .set(buyer.auth)
      .send({ paymentMethod: 'cod', shippingAddress: address, total: 0.01, itemsTotal: 0.01 });
    expect(res.body.order.itemsTotal).toBe(99);
  });

  test('order fails with 409 and leaves stock untouched if stock ran out after adding to cart', async () => {
    const { seller, buyer, product } = await setup({ stock: 2 });
    const other = await makeProduct(seller.user, { name: 'Other', stock: 10 });
    await request(app).post('/api/cart').set(buyer.auth).send({ productId: String(other._id), quantity: 3 });
    await request(app).post('/api/cart').set(buyer.auth).send({ productId: String(product._id), quantity: 2 });
    await Product.updateOne({ _id: product._id }, { stock: 1 });
    const res = await request(app).post('/api/orders').set(buyer.auth).send({ paymentMethod: 'cod', shippingAddress: address });
    expect(res.status).toBe(409);
    expect((await Product.findById(other._id)).stock).toBe(10);
    expect((await Product.findById(product._id)).stock).toBe(1);
    expect((await request(app).get('/api/cart').set(buyer.auth)).body.items).toHaveLength(2);
  });

  test('concurrent checkouts never oversell', async () => {
    const seller = await makeUser('seller');
    const product = await makeProduct(seller.user, { stock: 3 });
    const buyers = await Promise.all([1, 2, 3, 4, 5].map(() => makeUser('buyer')));
    for (const b of buyers) {
      await request(app).post('/api/cart').set(b.auth).send({ productId: String(product._id), quantity: 1 });
    }
    const results = await Promise.all(
      buyers.map((b) => request(app).post('/api/orders').set(b.auth).send({ paymentMethod: 'cod', shippingAddress: address })),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect(results.filter((r) => r.status === 409)).toHaveLength(2);
    expect((await Product.findById(product._id)).stock).toBe(0);
  });

  test('history, detail access control and buyer cancellation restocks', async () => {
    const { buyer, product } = await setup({ stock: 5 });
    const stranger = await makeUser('buyer');
    const { body } = await placeCod(buyer, product, 2);
    const id = body.order._id;

    const mine = await request(app).get('/api/orders/mine').set(buyer.auth);
    expect(mine.body).toHaveLength(1);
    expect((await request(app).get(`/api/orders/${id}`).set(stranger.auth)).status).toBe(404);
    expect((await request(app).post(`/api/orders/${id}/cancel`).set(stranger.auth)).status).toBe(404);

    const cancel = await request(app).post(`/api/orders/${id}/cancel`).set(buyer.auth);
    expect(cancel.status).toBe(200);
    expect(cancel.body.status).toBe('cancelled');
    expect((await Product.findById(product._id)).stock).toBe(5);
    expect((await request(app).post(`/api/orders/${id}/cancel`).set(buyer.auth)).status).toBe(400);
    expect((await Transaction.findOne({ order: id })).status).toBe('failed');
  });

  test('online (demo Stripe) payment: checkout link, decline, then success', async () => {
    const { buyer, product } = await setup({ price: 50 });
    const other = await makeUser('buyer');
    await request(app).post('/api/cart').set(buyer.auth).send({ productId: String(product._id), quantity: 1 });
    const res = await request(app).post('/api/orders').set(buyer.auth).send({ paymentMethod: 'stripe', shippingAddress: address });
    expect(res.status).toBe(201);
    expect(res.body.payment).toMatchObject({ type: 'demo' });
    const id = res.body.order._id;
    expect(res.body.payment.url).toBe(`/payment/demo/${id}`);

    const cfg = await request(app).get('/api/payments/config');
    expect(cfg.body.mode).toBe('demo');

    const stranger = await request(app).post(`/api/payments/demo/${id}/confirm`).set(other.auth).send({ cardNumber: '4242 4242 4242 4242' });
    expect(stranger.status).toBe(404);

    const declined = await request(app).post(`/api/payments/demo/${id}/confirm`).set(buyer.auth).send({ cardNumber: '4000 0000 0000 0002' });
    expect(declined.status).toBe(402);
    expect(declined.body.order.paymentStatus).toBe('failed');

    const ok = await request(app).post(`/api/payments/demo/${id}/confirm`).set(buyer.auth).send({ cardNumber: '4242 4242 4242 4242' });
    expect(ok.status).toBe(200);
    expect(ok.body.order).toMatchObject({ paymentStatus: 'paid', status: 'processing' });
    const again = await request(app).post(`/api/payments/demo/${id}/confirm`).set(buyer.auth).send({ cardNumber: '4242 4242 4242 4242' });
    expect(again.status).toBe(400);
    expect(await Transaction.countDocuments({ order: id, status: 'succeeded' })).toBe(1);

    // Cancelling a paid order records a refund.
    const cancel = await request(app).post(`/api/orders/${id}/cancel`).set(buyer.auth);
    expect(cancel.body.paymentStatus).toBe('refunded');
    expect(await Transaction.countDocuments({ order: id, type: 'refund' })).toBe(1);
  });

  test('online (demo PayPal & Razorpay) payment flows', async () => {
    const { buyer, product } = await setup({ price: 30 });
    // PayPal test
    await request(app).post('/api/cart').set(buyer.auth).send({ productId: String(product._id), quantity: 1 });
    const pRes = await request(app).post('/api/orders').set(buyer.auth).send({ paymentMethod: 'paypal', shippingAddress: address });
    expect(pRes.status).toBe(201);
    expect(pRes.body.order.paymentMethod).toBe('paypal');
    expect(pRes.body.payment).toMatchObject({ type: 'demo', provider: 'paypal' });
    const pId = pRes.body.order._id;
    const pOk = await request(app).post(`/api/payments/demo/${pId}/confirm`).set(buyer.auth).send({ outcome: 'success' });
    expect(pOk.status).toBe(200);
    expect(pOk.body.order.paymentStatus).toBe('paid');
    expect(await Transaction.countDocuments({ order: pId, provider: 'paypal-demo', status: 'succeeded' })).toBe(1);

    // Razorpay test
    await request(app).post('/api/cart').set(buyer.auth).send({ productId: String(product._id), quantity: 1 });
    const rRes = await request(app).post('/api/orders').set(buyer.auth).send({ paymentMethod: 'razorpay', shippingAddress: address });
    expect(rRes.status).toBe(201);
    expect(rRes.body.order.paymentMethod).toBe('razorpay');
    expect(rRes.body.payment).toMatchObject({ type: 'demo', provider: 'razorpay' });
    const rId = rRes.body.order._id;
    const rOk = await request(app).post(`/api/payments/demo/${rId}/confirm`).set(buyer.auth).send({ outcome: 'success' });
    expect(rOk.status).toBe(200);
    expect(rOk.body.order.paymentStatus).toBe('paid');
    expect(await Transaction.countDocuments({ order: rId, provider: 'razorpay-demo', status: 'succeeded' })).toBe(1);
  });

  test('stripe verify and webhook refuse to run without Stripe configured', async () => {
    const { buyer } = await setup();
    const verify = await request(app)
      .post('/api/payments/stripe/verify')
      .set(buyer.auth)
      .send({ orderId: new mongoose.Types.ObjectId().toString(), sessionId: 'cs_test_123' });
    expect(verify.status).toBe(400);
    const hook = await request(app).post('/api/payments/stripe/webhook').set('Content-Type', 'application/json').send('{}');
    expect(hook.status).toBe(400);
  });
});
