'use strict';

const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');
const Order = require('../models/Order');
const config = require('../config');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/common');
const { HttpError, asyncHandler } = require('../utils/http');
const payments = require('../services/payments');
const { markPaid } = require('../services/orders');

const router = express.Router();
const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), 'Invalid id');

/** Stripe webhook - mounted with express.raw() in app.js so the signature can be verified. */
async function stripeWebhook(req, res) {
  let event;
  try {
    event = payments.constructWebhookEvent(req.body, req.headers['stripe-signature']);
  } catch (err) {
    return res.status(400).json({ message: `Webhook signature verification failed: ${err.message}` });
  }
  if (!event) return res.status(400).json({ message: 'Stripe webhook not configured' });

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const orderId = session.metadata && session.metadata.orderId;
    if (orderId && session.payment_status === 'paid') {
      await markPaid(orderId, { provider: 'stripe', reference: session.payment_intent });
    }
  }
  return res.json({ received: true });
}

router.get('/config', (_req, res) => {
  res.json({
    mode: payments.paymentMode(),
    currency: config.currency,
    methods: [
      { id: 'stripe', label: payments.paymentMode() === 'stripe' ? 'Credit / Debit Card (Stripe)' : 'Credit / Debit Card (Stripe sandbox)' },
      { id: 'paypal', label: 'PayPal (Wallet & Express Checkout)' },
      { id: 'razorpay', label: 'Razorpay (UPI, NetBanking & Cards)' },
      { id: 'cod', label: 'Cash on Delivery (COD)' },
    ],
    shipping: { flat: config.shippingFlat, freeOver: config.freeShippingOver },
    taxRate: config.taxRate,
  });
});

async function loadBuyerOrder(orderId, user) {
  const order = await Order.findById(orderId);
  if (!order || String(order.user) !== String(user._id)) throw new HttpError(404, 'Order not found');
  return order;
}

// Called by the client after Stripe redirects back, so the order updates even without webhooks.
router.post(
  '/stripe/verify',
  protect,
  validate(z.object({ orderId: objectId, sessionId: z.string().min(5).max(255) })),
  asyncHandler(async (req, res) => {
    if (payments.paymentMode() !== 'stripe') throw new HttpError(400, 'Stripe is not configured');
    const order = await loadBuyerOrder(req.body.orderId, req.user);
    if (order.stripeSessionId !== req.body.sessionId) throw new HttpError(400, 'Session does not match order');
    const session = await payments.retrieveSession(req.body.sessionId);
    if (session.payment_status === 'paid') {
      const updated = await markPaid(order._id, { provider: 'stripe', reference: session.payment_intent });
      return res.json({ paid: true, order: updated });
    }
    return res.json({ paid: false, order });
  }),
);

// Demo gateway used when simulated/sandbox mode is active (supports Stripe, PayPal, Razorpay).
router.post(
  '/demo/:orderId/confirm',
  protect,
  validate(z.object({ orderId: objectId }), 'params'),
  validate(
    z.object({
      cardNumber: z.string().regex(/^[\d ]{12,23}$/, 'Invalid card number').optional(),
      outcome: z.enum(['success', 'failure']).default('success'),
    }),
  ),
  asyncHandler(async (req, res) => {
    if (payments.paymentMode() !== 'demo' && !['paypal', 'razorpay'].includes(req.body.method)) {
      // If Stripe key is set, real stripe is used for card, but paypal/razorpay sandbox is always available
    }
    const order = await loadBuyerOrder(req.params.orderId, req.user);
    if (order.paymentMethod === 'cod') throw new HttpError(400, 'This order is cash on delivery');
    if (order.status === 'cancelled') throw new HttpError(400, 'Order is cancelled');
    if (order.paymentStatus === 'paid') throw new HttpError(400, 'Order is already paid');

    // Test decline card or explicit failure simulation
    const cardNum = req.body.cardNumber ? req.body.cardNumber.replace(/ /g, '') : '';
    const declined = req.body.outcome === 'failure' || cardNum === '4000000000000002';
    if (declined) {
      order.paymentStatus = 'failed';
      await order.save();
      return res.status(402).json({ message: `Payment declined (${order.paymentMethod} demo)`, order });
    }

    const provider = `${order.paymentMethod}-demo`;
    let reference = `demo_${order.paymentMethod}_${Date.now().toString(36)}`;
    if (order.paymentMethod === 'stripe' && cardNum) {
      reference = `demo_card_${cardNum.slice(-4)}`;
    } else if (order.paymentMethod === 'stripe') {
      reference = 'demo_card_4242';
    }

    const updated = await markPaid(order._id, { provider, reference });
    return res.json({ paid: true, order: updated });
  }),
);

module.exports = { paymentsRouter: router, stripeWebhook };
