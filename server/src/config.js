'use strict';

const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const env = process.env.NODE_ENV || 'development';
const isProd = env === 'production';

function required(name, fallback) {
  const value = process.env[name];
  if (value) return value;
  if (isProd && !process.env.VERCEL) {
    throw new Error(`Missing required environment variable ${name}`);
  }
  return fallback;
}

const defaultClientUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : 'http://localhost:5173';

const config = {
  env,
  isProd,
  isTest: env === 'test',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || process.env.MONGODB_URI || '',
  // Where the embedded dev database keeps its files when MONGO_URI is not set.
  localDbPath:
    process.env.LOCAL_DB_PATH ||
    (process.env.VERCEL
      ? path.join('/tmp', `emarket-db-${process.pid}`)
      : path.join(__dirname, '..', '.data', 'db')),
  jwtSecret: required('JWT_SECRET', 'dev-only-jwt-secret-change-me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  encryptionKey: required('ENCRYPTION_KEY', 'dev-only-encryption-key-change-me'),
  clientUrl: process.env.CLIENT_URL || defaultClientUrl,
  corsOrigins: (process.env.CORS_ORIGINS || process.env.CLIENT_URL || defaultClientUrl)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  currency: (process.env.CURRENCY || (env === 'test' ? 'usd' : 'xaf')).toLowerCase(),
  shippingFlat: Number(process.env.SHIPPING_FLAT ?? (env === 'test' ? 5 : 2000)),
  freeShippingOver: Number(process.env.FREE_SHIPPING_OVER ?? (env === 'test' ? 100 : 50000)),
  taxRate: Number(process.env.TAX_RATE ?? 0.05),
  autoSeed: process.env.AUTO_SEED !== 'false',
  serveClient: process.env.SERVE_CLIENT === 'true',
};

module.exports = config;
