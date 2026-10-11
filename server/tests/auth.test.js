'use strict';

const mongoose = require('mongoose');
const { app, request, startDb, stopDb, clearDb, makeUser } = require('./helpers');
const User = require('../src/models/User');

beforeAll(startDb);
afterAll(stopDb);
afterEach(clearDb);

describe('auth', () => {
  test('registers a buyer, hashes the password and returns a JWT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'Alice@Example.com', password: 'secret123' });
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: 'alice@example.com', role: 'buyer' });
    expect(res.body.user.password).toBeUndefined();

    const stored = await User.findOne({ email: 'alice@example.com' }).select('+password');
    expect(stored.password).not.toBe('secret123');
    expect(stored.password).toMatch(/^\$2[aby]\$/);
  });

  test('cannot self-register as admin', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Mallory', email: 'm@example.com', password: 'secret123', role: 'admin' });
    expect(res.status).toBe(400);
  });

  test('seller registration requires a store name', async () => {
    const bad = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Sam', email: 's@example.com', password: 'secret123', role: 'seller' });
    expect(bad.status).toBe(400);

    const ok = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Sam', email: 's@example.com', password: 'secret123', role: 'seller', storeName: 'Sam Shop' });
    expect(ok.status).toBe(201);
    expect(ok.body.user).toMatchObject({ role: 'seller', storeName: 'Sam Shop' });
  });

  test('rejects weak passwords and duplicate emails', async () => {
    const weak = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Bob', email: 'b@example.com', password: 'short' });
    expect(weak.status).toBe(400);

    await makeUser('buyer', { email: 'dup@example.com' });
    const dup = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Bob', email: 'dup@example.com', password: 'secret123' });
    expect(dup.status).toBe(409);
  });

  test('login succeeds with correct credentials and fails generically otherwise', async () => {
    await makeUser('buyer', { email: 'login@example.com' });
    const ok = await request(app).post('/api/auth/login').send({ email: 'login@example.com', password: 'Password123' });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();

    const wrong = await request(app).post('/api/auth/login').send({ email: 'login@example.com', password: 'nope12345' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'ghost@example.com', password: 'nope12345' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.message).toBe(unknown.body.message);
  });

  test('login blocks NoSQL operator injection', async () => {
    await makeUser('buyer', { email: 'victim@example.com' });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
  });

  test('disabled accounts cannot log in or use existing tokens', async () => {
    const { user, auth } = await makeUser('buyer', { email: 'off@example.com' });
    user.isActive = false;
    await user.save();
    const login = await request(app).post('/api/auth/login').send({ email: 'off@example.com', password: 'Password123' });
    expect(login.status).toBe(403);
    const me = await request(app).get('/api/auth/me').set(auth);
    expect(me.status).toBe(401);
  });

  test('protected routes reject missing, malformed and forged tokens', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc.def.ghi')).status).toBe(401);
    const jwt = require('jsonwebtoken');
    const forged = jwt.sign({ sub: new mongoose.Types.ObjectId().toString(), role: 'admin' }, 'wrong-secret');
    expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${forged}`)).status).toBe(401);
  });

  test('profile update encrypts phone and address at rest and returns plaintext', async () => {
    const { user, auth } = await makeUser('buyer');
    const res = await request(app)
      .put('/api/auth/me')
      .set(auth)
      .send({ name: 'New Name', phone: '+237 699 999 999', address: { line1: '5 Secret Road', city: 'Douala' } });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ name: 'New Name', phone: '+237 699 999 999' });
    expect(res.body.user.address).toMatchObject({ line1: '5 Secret Road', city: 'Douala' });

    const raw = await mongoose.connection.collection('users').findOne({ _id: user._id });
    expect(raw.phone).toMatch(/^enc:v1:/);
    expect(raw.address.line1).toMatch(/^enc:v1:/);
    expect(raw.address.city).toBe('Douala');

    // A partial address update keeps the other fields.
    const again = await request(app).put('/api/auth/me').set(auth).send({ address: { city: 'Limbe' } });
    expect(again.body.user.address).toMatchObject({ line1: '5 Secret Road', city: 'Limbe' });
  });

  test('buyers cannot escalate their role via profile update', async () => {
    const { user, auth } = await makeUser('buyer');
    await request(app).put('/api/auth/me').set(auth).send({ role: 'admin', isActive: true });
    const fresh = await User.findById(user._id);
    expect(fresh.role).toBe('buyer');
  });

  test('password change requires the current password and returns a new token', async () => {
    const { auth } = await makeUser('buyer', { email: 'pw@example.com' });
    const bad = await request(app)
      .put('/api/auth/me/password')
      .set(auth)
      .send({ currentPassword: 'wrong', newPassword: 'NewPass123' });
    expect(bad.status).toBe(400);

    const ok = await request(app)
      .put('/api/auth/me/password')
      .set(auth)
      .send({ currentPassword: 'Password123', newPassword: 'NewPass123' });
    expect(ok.status).toBe(200);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${ok.body.token}`);
    expect(me.status).toBe(200);
    const login = await request(app).post('/api/auth/login').send({ email: 'pw@example.com', password: 'NewPass123' });
    expect(login.status).toBe(200);
  });
});
