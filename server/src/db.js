'use strict';

const fs = require('fs');
const mongoose = require('mongoose');
const config = require('./config');

// Unknown filter paths are dropped. NoSQL operator injection is blocked by the
// sanitize middleware (strips `$`/`.` keys from input) and zod validation.
mongoose.set('strictQuery', true);

let memoryServer = null;

/**
 * Connects to MongoDB. When MONGO_URI is not set, an embedded MongoDB
 * (mongodb-memory-server) is started with an on-disk dbPath so local data
 * survives restarts without needing a separately installed database.
 */
async function connectDb(uri = config.mongoUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  let target = uri;
  if (!target) {
    if (!process.env.VERCEL) {
      try {
        const localUri = 'mongodb://127.0.0.1:27017/emarket';
        await mongoose.connect(localUri, { serverSelectionTimeoutMS: 1500 });
        console.log(`[db] Connected to local MongoDB at ${localUri}`);
        return mongoose.connection;
      } catch {
        // Local MongoDB not available, falling back to embedded memory server
      }
    }
    if (process.env.VERCEL && !process.env.MONGOMS_DOWNLOAD_DIR) {
      process.env.MONGOMS_DOWNLOAD_DIR = '/tmp/mongodb-binaries';
    }
    const { MongoMemoryServer } = require('mongodb-memory-server');
    fs.mkdirSync(config.localDbPath, { recursive: true });
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbPath: config.localDbPath,
        storageEngine: 'wiredTiger',
        dbName: 'emarket',
        args: process.env.VERCEL ? ['--nojournal'] : [],
      },
      ...(process.env.VERCEL
        ? { binary: { downloadDir: '/tmp/mongodb-binaries' } }
        : {}),
    });
    target = memoryServer.getUri('emarket');
    console.log(`[db] MONGO_URI not set - using embedded MongoDB (data in ${config.localDbPath})`);
  }
  await mongoose.connect(target);
  console.log('[db] connected');
  return mongoose.connection;
}

async function disconnectDb() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDb, disconnectDb };
