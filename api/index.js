'use strict';

const config = require('../server/src/config');
const { connectDb } = require('../server/src/db');
const { createApp } = require('../server/src/app');
const { seedIfEmpty } = require('../server/src/seed/seed');
const {
  isBlobSyncEnabled,
  withSyncLock,
  syncFromBlob,
  saveToBlob,
} = require('../server/src/services/blobSync');

const app = createApp();
let initPromise = null;

function isMutatingRequest(req) {
  const method = (req.method || 'GET').toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) return false;
  const pathname = (req.url || '').split('?')[0];
  // Login is read-only and does not mutate the database.
  if (method === 'POST' && pathname === '/api/auth/login') return false;
  return true;
}

async function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDb();
      if (isBlobSyncEnabled()) {
        await withSyncLock(async () => {
          const loaded = await syncFromBlob();
          if (!loaded && config.autoSeed) {
            const seeded = await seedIfEmpty();
            if (seeded) {
              await saveToBlob();
            }
          }
        });
      } else if (config.autoSeed) {
        await seedIfEmpty();
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

function runAppWithPersistence(req, res, shouldPersist) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    res.once('finish', done);
    res.once('close', done);

    if (shouldPersist) {
      const origEnd = res.end.bind(res);
      let endCalled = false;
      res.end = (...args) => {
        if (endCalled) return res;
        endCalled = true;
        const shouldSave =
          (res.statusCode >= 200 && res.statusCode < 400) || res.statusCode === 402;
        if (!shouldSave) {
          return origEnd(...args);
        }
        saveToBlob()
          .catch((err) => {
            console.error('[blob-sync] failed to persist snapshot:', err);
          })
          .finally(() => {
            origEnd(...args);
          });
        return res;
      };
    }

    try {
      app(req, res);
    } catch (err) {
      done();
      reject(err);
    }
  });
}

module.exports = async (req, res) => {
  if (req.url && !req.url.startsWith('/api')) {
    req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
  }
  await ensureInitialized();

  const pathname = (req.url || '').split('?')[0];
  if (!isBlobSyncEnabled() || pathname === '/api/health') {
    return app(req, res);
  }

  const shouldPersist = isMutatingRequest(req);
  await withSyncLock(async () => {
    try {
      const loaded = await syncFromBlob();
      if (!loaded && config.autoSeed) {
        const seeded = await seedIfEmpty();
        if (seeded) {
          await saveToBlob();
        }
      }
    } catch (err) {
      console.error('[blob-sync] failed to sync before request:', err);
    }
    await runAppWithPersistence(req, res, shouldPersist);
  });
};
