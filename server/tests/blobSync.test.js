'use strict';

const { app, request, startDb, stopDb, clearDb } = require('./helpers');
const { exportSnapshot, importSnapshot, withSyncLock } = require('../src/services/blobSync');
const { seed } = require('../src/seed/seed');

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

describe('Blob snapshot persistence round-trip', () => {
  test('preserves registered user password, JWT identity, encrypted PII, and seeded records across full DB wipe/restore', async () => {
    await seed({ log: () => {} });

    const regRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alice Persist',
        email: 'alice.persist@example.com',
        password: 'Password123',
        role: 'buyer',
        phone: '+237 677 112 233',
      })
      .expect(201);

    const token = regRes.body.token;
    expect(regRes.body.user.email).toBe('alice.persist@example.com');
    expect(regRes.body.user.phone).toBe('+237 677 112 233');

    // Export full EJSON snapshot, completely wipe embedded MongoDB (simulating cold start), then restore.
    const snapshot = await exportSnapshot();
    await clearDb();

    // Confirm user is gone after wipe.
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice.persist@example.com', password: 'Password123' })
      .expect(401);

    const restored = await importSnapshot(snapshot);
    expect(restored).toBe(true);

    // 1. User can sign in later with original password (bcrypt hash preserved verbatim).
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice.persist@example.com', password: 'Password123' })
      .expect(200);
    expect(loginRes.body.user.email).toBe('alice.persist@example.com');
    expect(loginRes.body.user.phone).toBe('+237 677 112 233');

    // 2. Previously issued JWT still resolves the exact same ObjectId.
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(meRes.body.user.id).toBe(regRes.body.user.id);
    expect(meRes.body.user.phone).toBe('+237 677 112 233');

    // 3. Seeded products and orders also survive intact.
    const productsRes = await request(app).get('/api/products?limit=50').expect(200);
    expect(productsRes.body.total).toBe(30);
  });

  test('withSyncLock executes queued tasks strictly sequentially', async () => {
    const order = [];
    await Promise.all([
      withSyncLock(async () => {
        order.push('a-start');
        await new Promise((r) => setTimeout(r, 25));
        order.push('a-end');
      }),
      withSyncLock(async () => {
        order.push('b-start');
        order.push('b-end');
      }),
    ]);
    expect(order).toEqual(['a-start', 'a-end', 'b-start', 'b-end']);
  });
});
