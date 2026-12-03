'use strict';

const mongoose = require('mongoose');
const config = require('../config');

const COLLECTIONS = ['users', 'products', 'orders', 'reviews', 'transactions'];
const SNAPSHOT_PATH = 'emarket/db-snapshot.ejson';

let lastEtag = null;
let lockTail = Promise.resolve();

function isBlobSyncEnabled() {
  return (
    !config.isTest &&
    !config.mongoUri &&
    Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)
  );
}

function getBlobSdk() {
  return require('@vercel/blob');
}

function getEjson() {
  return mongoose.mongo.BSON.EJSON;
}

async function readStreamToString(stream) {
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}

/**
 * Serializes async operations against the embedded MongoDB instance inside a
 * serverless container so a concurrent snapshot hydration never races with an
 * active query or write.
 */
function withSyncLock(fn) {
  const run = lockTail.then(() => fn());
  lockTail = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

/**
 * Exports all marketplace collections as Extended JSON (preserving ObjectIds,
 * Dates, bcrypt hashes, and AES-256-GCM encrypted PII byte-for-byte).
 */
async function exportSnapshot() {
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection is not ready');

  const collections = {};
  for (const name of COLLECTIONS) {
    collections[name] = await db.collection(name).find({}).toArray();
  }

  const EJSON = getEjson();
  return EJSON.stringify({
    version: 1,
    updatedAt: new Date(),
    collections,
  });
}

/**
 * Hydrates all marketplace collections from an Extended JSON snapshot.
 * Uses deleteMany + insertMany directly on raw collections so indexes remain
 * intact and Mongoose hooks do not double-hash passwords or double-encrypt PII.
 */
async function importSnapshot(ejsonText) {
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection is not ready');

  const EJSON = getEjson();
  const parsed = EJSON.parse(ejsonText);
  if (!parsed || typeof parsed !== 'object' || !parsed.collections) {
    return false;
  }

  for (const name of COLLECTIONS) {
    const docs = Array.isArray(parsed.collections[name]) ? parsed.collections[name] : [];
    const col = db.collection(name);
    await col.deleteMany({});
    if (docs.length > 0) {
      await col.insertMany(docs, { ordered: false });
    }
  }
  return true;
}

/**
 * Pulls the latest database snapshot from private Vercel Blob storage.
 * Uses conditional ETag matching (`ifNoneMatch`) + `useCache: false` so warm
 * containers skip redundant downloads on 304 while still seeing cross-container
 * writes immediately.
 *
 * Returns true if a snapshot exists in Blob (either 304 unchanged or 200 hydrated),
 * or false if no snapshot has been created yet.
 */
async function syncFromBlob() {
  if (!isBlobSyncEnabled()) return false;

  const { get } = getBlobSdk();
  const options = {
    access: 'private',
    useCache: false,
    ...(lastEtag ? { ifNoneMatch: lastEtag } : {}),
  };

  const result = await get(SNAPSHOT_PATH, options);
  if (!result) {
    return false;
  }
  if (result.statusCode === 304) {
    return true;
  }

  const text = await readStreamToString(result.stream);
  const imported = await importSnapshot(text);
  if (imported && result.blob && result.blob.etag) {
    lastEtag = result.blob.etag;
    console.log(`[blob-sync] hydrated snapshot (etag: ${lastEtag})`);
  }
  return imported;
}

/**
 * Persists the current embedded MongoDB state to private Vercel Blob storage.
 */
async function saveToBlob() {
  if (!isBlobSyncEnabled()) return null;

  const { put } = getBlobSdk();
  const payload = await exportSnapshot();
  const blob = await put(SNAPSHOT_PATH, payload, {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
  });

  if (blob && blob.etag) {
    lastEtag = blob.etag;
  }
  console.log(`[blob-sync] saved snapshot (${Buffer.byteLength(payload, 'utf8')} bytes, etag: ${lastEtag})`);
  return blob;
}

function resetSyncState() {
  lastEtag = null;
}

module.exports = {
  COLLECTIONS,
  SNAPSHOT_PATH,
  isBlobSyncEnabled,
  withSyncLock,
  exportSnapshot,
  importSnapshot,
  syncFromBlob,
  saveToBlob,
  resetSyncState,
};
