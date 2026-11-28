'use strict';

const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const config = require('./config');
const { sanitize, notFound, errorHandler } = require('./middleware/common');
const { asyncHandler } = require('./utils/http');
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const { cartRouter, wishlistRouter } = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const { paymentsRouter, stripeWebhook } = require('./routes/payments');
const dashboardRoutes = require('./routes/dashboard');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          'script-src': ["'self'", "'unsafe-inline'", 'https://esm.sh', 'https://*.esm.sh'],
          'connect-src': ["'self'", 'https://esm.sh', 'https://*.esm.sh'],
          'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
          'img-src': ["'self'", 'data:', 'https:'],
        },
      },
    }),
  );
  app.use(
    cors({
      origin(origin, cb) {
        // Allow same-origin / server-to-server requests (no Origin header), configured origins, and Vercel preview/prod domains.
        if (
          !origin ||
          config.corsOrigins.includes(origin) ||
          (process.env.VERCEL && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin))
        ) {
          return cb(null, true);
        }
        return cb(null, false);
      },
    }),
  );
  if (!config.isTest) app.use(morgan(config.isProd ? 'combined' : 'dev'));

  // Stripe needs the raw body to verify webhook signatures, so mount before express.json().
  app.post('/api/payments/stripe/webhook', express.raw({ type: 'application/json' }), asyncHandler(stripeWebhook));

  app.use(express.json({ limit: '100kb' }));
  app.use(sanitize);
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: config.isTest ? 10000 : 1000,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
    }),
  );

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'up' : 'down' });
  });
  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/cart', cartRouter);
  app.use('/api/wishlist', wishlistRouter);
  app.use('/api/orders', orderRoutes);
  app.use('/api/payments', paymentsRouter);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api', notFound);

  // Optionally serve the built React app (single-service deployment, e.g. Heroku/Render).
  const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
  if (config.serveClient && fs.existsSync(clientDist)) {
    app.use(express.static(clientDist, { maxAge: '1h', index: false }));
    app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
