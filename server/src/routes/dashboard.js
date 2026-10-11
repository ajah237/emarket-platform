'use strict';

const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/common');
const { HttpError, asyncHandler } = require('../utils/http');
const { salesAnalytics } = require('../services/analytics');
const { updateStatus } = require('../services/orders');
const { round2 } = require('../services/pricing');

/**
 * Seller & admin dashboard API. Admins see the whole marketplace; sellers are
 * automatically scoped to their own products and the order lines they sell.
 */
const router = express.Router();
router.use(protect, authorize('seller', 'admin'));

const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), 'Invalid id');
const isAdmin = (req) => req.user.role === 'admin';
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pageQuery = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

router.get(
  '/analytics',
  validate(z.object({ days: z.coerce.number().int().min(7).max(365).default(30) }), 'query'),
  asyncHandler(async (req, res) => {
    const data = await salesAnalytics({
      sellerId: isAdmin(req) ? null : req.user._id,
      days: req.query.days,
    });
    res.json(data);
  }),
);

router.get(
  '/products',
  validate(
    z.object({
      q: z.string().trim().max(100).optional(),
      lowStock: z.enum(['true', 'false']).optional(),
      ...pageQuery,
    }),
    'query',
  ),
  asyncHandler(async (req, res) => {
    const { q, lowStock, page, limit } = req.query;
    const filter = isAdmin(req) ? {} : { seller: req.user._id };
    if (q) filter.name = new RegExp(escapeRegex(q), 'i');
    if (lowStock === 'true') filter.$expr = { $lte: ['$stock', '$lowStockThreshold'] };
    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('seller', 'name storeName'),
      Product.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  }),
);

router.get(
  '/orders',
  validate(z.object({ status: z.enum(Order.STATUSES).optional(), ...pageQuery }), 'query'),
  asyncHandler(async (req, res) => {
    const { status, page, limit } = req.query;
    const filter = isAdmin(req) ? {} : { 'items.seller': req.user._id };
    if (status) filter.status = status;
    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('user', 'name email'),
      Order.countDocuments(filter),
    ]);
    const uid = String(req.user._id);
    const items = orders.map((o) => {
      const json = o.toJSON();
      if (!isAdmin(req)) {
        // Sellers only see their own lines of a multi-seller order.
        json.items = json.items.filter((i) => String(i.seller) === uid);
        json.sellerSubtotal = round2(json.items.reduce((s, i) => s + i.price * i.quantity, 0));
      }
      return json;
    });
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  }),
);

router.patch(
  '/orders/:id/status',
  validate(z.object({ id: objectId }), 'params'),
  validate(
    z.object({
      status: z.enum(Order.STATUSES),
      note: z.string().trim().max(300).optional(),
      trackingNumber: z.string().trim().max(100).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) throw new HttpError(404, 'Order not found');
    if (!isAdmin(req) && !order.items.some((i) => String(i.seller) === String(req.user._id))) {
      throw new HttpError(404, 'Order not found');
    }
    res.json(await updateStatus(order, req.body));
  }),
);

// ---- Admin only ------------------------------------------------------------

router.get(
  '/transactions',
  authorize('admin'),
  validate(z.object(pageQuery), 'query'),
  asyncHandler(async (req, res) => {
    const { page, limit } = req.query;
    const [items, total] = await Promise.all([
      Transaction.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('user', 'name email'),
      Transaction.countDocuments(),
    ]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  }),
);

router.get(
  '/users',
  authorize('admin'),
  validate(
    z.object({
      q: z.string().trim().max(100).optional(),
      role: z.enum(['buyer', 'seller', 'admin']).optional(),
      ...pageQuery,
    }),
    'query',
  ),
  asyncHandler(async (req, res) => {
    const { q, role, page, limit } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { storeName: rx }];
    }
    const [items, total] = await Promise.all([
      User.find(filter)
        .select('-cart -wishlist')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  }),
);

router.patch(
  '/users/:id',
  authorize('admin'),
  validate(z.object({ id: objectId }), 'params'),
  validate(
    z.object({
      role: z.enum(['buyer', 'seller', 'admin']).optional(),
      isActive: z.boolean().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    if (String(req.params.id) === String(req.user._id)) {
      throw new HttpError(400, 'You cannot change your own role or status');
    }
    const user = await User.findById(req.params.id);
    if (!user) throw new HttpError(404, 'User not found');
    Object.assign(user, req.body);
    await user.save();
    res.json(user);
  }),
);

module.exports = router;
