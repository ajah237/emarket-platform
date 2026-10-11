'use strict';

const config = require('./config');
const { connectDb, disconnectDb } = require('./db');
const { createApp } = require('./app');
const { seedIfEmpty } = require('./seed/seed');

async function main() {
  await connectDb();
  if (config.autoSeed) await seedIfEmpty();

  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`[api] E-Market API listening on http://localhost:${config.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`[api] ${signal} received, shutting down`);
    server.close();
    await disconnectDb();
    process.exit(0);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[api] failed to start', err);
  process.exit(1);
});
