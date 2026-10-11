'use strict';

process.env.NODE_ENV = 'test';

const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createApp } = require('../src/app');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const { signToken } = require('../src/middleware/auth');

let mongod;
const app = createApp();

async function startDb() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
}

async function stopDb() {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
}

async function clearDb() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}

let counter = 0;
async function makeUser(role = 'buyer', extra = {}) {
  counter += 1;
  const user = await User.create({
    name: `${role} ${counter}`,
    email: `${role}${counter}@test.dev`,
    password: 'Password123',
    role,
    ...(role === 'seller' ? { storeName: `Store ${counter}` } : {}),
    ...extra,
  });
  return { user, token: signToken(user), auth: { Authorization: `Bearer ${signToken(user)}` } };
}

async function makeProduct(seller, extra = {}) {
  return Product.create({
    seller: seller._id,
    name: 'Test Product',
    category: 'Electronics',
    price: 10,
    stock: 5,
    ...extra,
  });
}

const address = {
  fullName: 'Test Buyer',
  line1: '1 Test Street',
  city: 'Buea',
  postalCode: '00237',
  country: 'Cameroon',
  phone: '+237600000000',
};

module.exports = { app, request, startDb, stopDb, clearDb, makeUser, makeProduct, address };
