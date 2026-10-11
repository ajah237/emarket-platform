'use strict';

const { app, request, startDb, stopDb, clearDb, makeUser, makeProduct } = require('./helpers');
const Product = require('../src/models/Product');

beforeAll(startDb);
afterAll(stopDb);
afterEach(clearDb);

describe('catalog', () => {
  async function seedCatalog() {
    const { user: seller } = await makeUser('seller');
    await Promise.all([
      makeProduct(seller, { name: 'Red Phone', category: 'Electronics', price: 300, rating: 4.5 }),
      makeProduct(seller, { name: 'Blue Phone', category: 'Electronics', price: 150, rating: 3 }),
      makeProduct(seller, { name: 'Denim Jacket', category: 'Fashion', price: 60, rating: 5, stock: 0 }),
      makeProduct(seller, { name: 'Hidden Item', category: 'Fashion', price: 10, isActive: false }),
    ]);
    return seller;
  }

  test('lists only active products with pagination metadata', async () => {
    await seedCatalog();
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.items.map((p) => p.name)).not.toContain('Hidden Item');
    expect(res.body).toMatchObject({ page: 1, pages: 1 });
  });

  test('filters by search text, category, price range, rating and stock', async () => {
    await seedCatalog();
    const names = async (qs) => (await request(app).get(`/api/products?${qs}`)).body.items.map((p) => p.name).sort();
    expect(await names('q=phone')).toEqual(['Blue Phone', 'Red Phone']);
    expect(await names('category=Fashion')).toEqual(['Denim Jacket']);
    expect(await names('minPrice=100&maxPrice=200')).toEqual(['Blue Phone']);
    expect(await names('minRating=4')).toEqual(['Denim Jacket', 'Red Phone']);
    expect(await names('inStock=true')).toEqual(['Blue Phone', 'Red Phone']);
  });

  test('search input is treated literally (no regex injection)', async () => {
    await seedCatalog();
    const res = await request(app).get('/api/products?q=.*');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
  });

  test('sorts by price', async () => {
    await seedCatalog();
    const res = await request(app).get('/api/products?sort=price_asc');
    expect(res.body.items.map((p) => p.price)).toEqual([60, 150, 300]);
  });

  test('rejects invalid query params and ids', async () => {
    expect((await request(app).get('/api/products?sort=evil')).status).toBe(400);
    expect((await request(app).get('/api/products?minPrice=-5')).status).toBe(400);
    expect((await request(app).get('/api/products/not-an-id')).status).toBe(400);
  });

  test('categories endpoint returns counts', async () => {
    await seedCatalog();
    const res = await request(app).get('/api/products/categories');
    expect(res.body.find((c) => c.name === 'Electronics').count).toBe(2);
    expect(res.body.find((c) => c.name === 'Fashion').count).toBe(1);
  });
});

describe('product management', () => {
  const body = { name: 'Camera', category: 'Electronics', price: 250, stock: 4, description: 'Nice' };

  test('buyers cannot create products; sellers can', async () => {
    const buyer = await makeUser('buyer');
    const seller = await makeUser('seller');
    expect((await request(app).post('/api/products').set(buyer.auth).send(body)).status).toBe(403);
    const res = await request(app).post('/api/products').set(seller.auth).send(body);
    expect(res.status).toBe(201);
    expect(String(res.body.seller)).toBe(String(seller.user._id));
  });

  test('sellers can only edit/delete their own products; admins can edit any', async () => {
    const a = await makeUser('seller');
    const b = await makeUser('seller');
    const admin = await makeUser('admin');
    const product = await makeProduct(a.user);

    expect((await request(app).put(`/api/products/${product._id}`).set(b.auth).send({ price: 1 })).status).toBe(403);
    const own = await request(app).put(`/api/products/${product._id}`).set(a.auth).send({ price: 12.5 });
    expect(own.status).toBe(200);
    expect(own.body.price).toBe(12.5);
    expect(own.body.name).toBe('Test Product');

    expect((await request(app).put(`/api/products/${product._id}`).set(admin.auth).send({ stock: 9 })).body.stock).toBe(9);
    expect((await request(app).delete(`/api/products/${product._id}`).set(b.auth)).status).toBe(403);
    expect((await request(app).delete(`/api/products/${product._id}`).set(a.auth)).status).toBe(204);
    expect(await Product.findById(product._id)).toBeNull();
  });

  test('seller cannot reassign product ownership via body', async () => {
    const a = await makeUser('seller');
    const b = await makeUser('seller');
    const res = await request(app).post('/api/products').set(a.auth).send({ ...body, seller: String(b.user._id) });
    expect(String(res.body.seller)).toBe(String(a.user._id));
  });

  test('stock endpoint sets or adjusts inventory but never below zero', async () => {
    const s = await makeUser('seller');
    const p = await makeProduct(s.user, { stock: 5 });
    expect((await request(app).patch(`/api/products/${p._id}/stock`).set(s.auth).send({ adjust: 3 })).body.stock).toBe(8);
    expect((await request(app).patch(`/api/products/${p._id}/stock`).set(s.auth).send({ stock: 2 })).body.stock).toBe(2);
    expect((await request(app).patch(`/api/products/${p._id}/stock`).set(s.auth).send({ adjust: -5 })).status).toBe(400);
  });

  test('rejects javascript: image URLs', async () => {
    const s = await makeUser('seller');
    const res = await request(app)
      .post('/api/products')
      .set(s.auth)
      .send({ ...body, images: ['javascript:alert(1)'] });
    expect(res.status).toBe(400);
  });
});

describe('reviews', () => {
  test('creates/updates one review per user and recalculates rating', async () => {
    const seller = await makeUser('seller');
    const u1 = await makeUser('buyer');
    const u2 = await makeUser('buyer');
    const p = await makeProduct(seller.user);

    await request(app).post(`/api/products/${p._id}/reviews`).set(u1.auth).send({ rating: 5, comment: 'Great' });
    await request(app).post(`/api/products/${p._id}/reviews`).set(u2.auth).send({ rating: 2 });
    let fresh = await Product.findById(p._id);
    expect(fresh.rating).toBe(3.5);
    expect(fresh.numReviews).toBe(2);

    // Same user again updates instead of duplicating.
    await request(app).post(`/api/products/${p._id}/reviews`).set(u2.auth).send({ rating: 4 });
    fresh = await Product.findById(p._id);
    expect(fresh.rating).toBe(4.5);
    expect(fresh.numReviews).toBe(2);

    const list = await request(app).get(`/api/products/${p._id}/reviews`);
    expect(list.body).toHaveLength(2);
    expect(list.body[0].user.name).toBeTruthy();
    expect(list.body[0].user.email).toBeUndefined();
  });

  test('sellers cannot review their own product; ratings must be 1-5', async () => {
    const seller = await makeUser('seller');
    const buyer = await makeUser('buyer');
    const p = await makeProduct(seller.user);
    expect((await request(app).post(`/api/products/${p._id}/reviews`).set(seller.auth).send({ rating: 5 })).status).toBe(403);
    expect((await request(app).post(`/api/products/${p._id}/reviews`).set(buyer.auth).send({ rating: 6 })).status).toBe(400);
  });

  test('only the author or an admin can delete a review', async () => {
    const seller = await makeUser('seller');
    const a = await makeUser('buyer');
    const b = await makeUser('buyer');
    const p = await makeProduct(seller.user);
    const r = await request(app).post(`/api/products/${p._id}/reviews`).set(a.auth).send({ rating: 4 });
    expect((await request(app).delete(`/api/products/${p._id}/reviews/${r.body._id}`).set(b.auth)).status).toBe(403);
    expect((await request(app).delete(`/api/products/${p._id}/reviews/${r.body._id}`).set(a.auth)).status).toBe(204);
    expect((await Product.findById(p._id)).numReviews).toBe(0);
  });
});
