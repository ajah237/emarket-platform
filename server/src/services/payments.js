'use strict';

const config = require('../config');

let stripeClient = null;

/** Real Stripe when STRIPE_SECRET_KEY is set; otherwise a clearly-labelled demo gateway. */
function paymentMode() {
  return config.stripeSecretKey ? 'stripe' : 'demo';
}

function getStripe() {
  if (!config.stripeSecretKey) return null;
  if (!stripeClient) {
    const Stripe = require('stripe');
    stripeClient = new Stripe(config.stripeSecretKey);
  }
  return stripeClient;
}

const ZERO_DECIMAL_CURRENCIES = new Set([
  'xaf', 'xof', 'bif', 'clp', 'djf', 'gnf', 'jpy', 'kmf', 'krw', 'mga', 'pyg', 'rwf', 'ugx', 'vnd', 'vuv', 'xpf',
]);

const toStripeAmount = (n, currency = 'xaf') =>
  ZERO_DECIMAL_CURRENCIES.has(String(currency).toLowerCase()) ? Math.round(n) : Math.round(n * 100);

/**
 * Starts an online payment for an order.
 * Returns { type: 'redirect', url } for Stripe Checkout or { type: 'demo', url } for demo mode.
 */
async function createCheckout(order) {
  if (order.paymentMethod === 'paypal' || order.paymentMethod === 'razorpay') {
    return { type: 'demo', provider: order.paymentMethod, url: `/payment/demo/${order._id}` };
  }
  const stripe = getStripe();
  if (!stripe) {
    return { type: 'demo', provider: 'stripe', url: `/payment/demo/${order._id}` };
  }
  const lineItems = order.items.map((item) => ({
    quantity: item.quantity,
    price_data: {
      currency: order.currency,
      unit_amount: toStripeAmount(item.price, order.currency),
      product_data: { name: item.name, ...(item.image ? { images: [item.image] } : {}) },
    },
  }));
  if (order.shippingFee > 0) {
    lineItems.push({
      quantity: 1,
      price_data: { currency: order.currency, unit_amount: toStripeAmount(order.shippingFee, order.currency), product_data: { name: 'Shipping' } },
    });
  }
  if (order.tax > 0) {
    lineItems.push({
      quantity: 1,
      price_data: { currency: order.currency, unit_amount: toStripeAmount(order.tax, order.currency), product_data: { name: 'Tax' } },
    });
  }
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: lineItems,
    client_reference_id: String(order._id),
    metadata: { orderId: String(order._id) },
    success_url: `${config.clientUrl}/payment/result?orderId=${order._id}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${config.clientUrl}/payment/result?orderId=${order._id}&cancelled=1`,
  });
  order.stripeSessionId = session.id;
  await order.save();
  return { type: 'redirect', url: session.url };
}

async function retrieveSession(sessionId) {
  const stripe = getStripe();
  if (!stripe) return null;
  return stripe.checkout.sessions.retrieve(sessionId);
}

function constructWebhookEvent(rawBody, signature) {
  const stripe = getStripe();
  if (!stripe || !config.stripeWebhookSecret) return null;
  return stripe.webhooks.constructEvent(rawBody, signature, config.stripeWebhookSecret);
}

async function refund(paymentIntentId) {
  const stripe = getStripe();
  if (!stripe || !paymentIntentId) return null;
  return stripe.refunds.create({ payment_intent: paymentIntentId });
}

module.exports = { paymentMode, createCheckout, retrieveSession, constructWebhookEvent, refund };
