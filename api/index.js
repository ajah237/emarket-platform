'use strict';

const config = require('../server/src/config');
const { connectDb } = require('../server/src/db');
const { createApp } = require('../server/src/app');
const { seedIfEmpty } = require('../server/src/seed/seed');

const app = createApp();
let initPromise = null;

async function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDb();
      if (config.autoSeed) {
        await seedIfEmpty();
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

module.exports = async (req, res) => {
  if (req.url && !req.url.startsWith('/api')) {
    req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
  }
  await ensureInitialized();
  return app(req, res);
};
