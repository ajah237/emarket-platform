'use strict';

const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');
const Order = require('../models/Order');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/common');
const { HttpError, asyncHandler } = require('../utils/http');
const orderService = require('../services/orders');
const payments = require('../services/payments');

const router = express.Router();
router.use(protect);

const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), 'Invalid id');
const idParams = z.object({ id: objectId });

const placeSchema = z.object({
  paymentMethod: z.enum(['cod', 'stripe', 'paypal', 'razorpay']),
  shippingAddress: z.object({
    fullName: z.string().trim().min(2).max(100),
    line1: z.string().trim().min(3).max(200),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().max(100).optional(),
    postalCode: z.string().trim().min(2).max(20),
    country: z.string().trim().min(2).max(100),
    phone: z.string().trim().min(6).max(30),
  }),
});

/** Loads an order the current user may view: buyer, a seller with items in it, or admin. */
async function loadVisibleOrder(req) {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) throw new HttpError(404, 'Order not found');
  const uid = String(req.user._id);
  const isBuyer = String(order.user._id) === uid;
  const isSeller = order.items.some((i) => String(i.seller) === uid);
  if (!isBuyer && !isSeller && req.user.role !== 'admin') {
    throw new HttpError(404, 'Order not found');
  }
  return { order, isBuyer };
}

router.post(
  '/',
  validate(placeSchema),
  asyncHandler(async (req, res) => {
    const { order, payment } = await orderService.placeOrder(req.user, req.body);
    res.status(201).json({ order, payment });
  }),
);

router.get(
  '/mine',
  asyncHandler(async (req, res) => {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  }),
);

router.get(
  '/:id',
  validate(idParams, 'params'),
  asyncHandler(async (req, res) => {
    const { order } = await loadVisibleOrder(req);
    res.json(order);
  }),
);

router.post(
  '/:id/cancel',
  validate(idParams, 'params'),
  asyncHandler(async (req, res) => {
    const { order, isBuyer } = await loadVisibleOrder(req);
    if (!isBuyer && req.user.role !== 'admin') {
      throw new HttpError(403, 'Only the buyer can cancel from here');
    }
    res.json(await orderService.cancelOrder(order, 'Cancelled by customer'));
  }),
);

// Restart online payment for an unpaid order (e.g. the user closed Stripe Checkout).
router.post(
  '/:id/pay',
  validate(idParams, 'params'),
  asyncHandler(async (req, res) => {
    const { order, isBuyer } = await loadVisibleOrder(req);
    if (!isBuyer) throw new HttpError(403, 'Only the buyer can pay for this order');
    if (order.paymentMethod === 'cod') throw new HttpError(400, 'This order is cash on delivery');
    if (order.paymentStatus === 'paid') throw new HttpError(400, 'Order is already paid');
    if (order.status === 'cancelled') throw new HttpError(400, 'Order is cancelled');
    res.json({ payment: await payments.createCheckout(order) });
  }),
);

module.exports = router;
