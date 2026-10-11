'use strict';

const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');
const Product = require('../models/Product');
const Review = require('../models/Review');
const Order = require('../models/Order');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/common');
const { HttpError, asyncHandler } = require('../utils/http');

const router = express.Router();

const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), 'Invalid id');

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(50).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  inStock: z.enum(['true', 'false']).optional(),
  seller: objectId.optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'rating', 'popular']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

const imageUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => /^https?:\/\//i.test(v) || v.startsWith('/'), 'Image must be an http(s) URL');

const productBody = z.object({
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().max(5000).default(''),
  category: z.enum(Product.CATEGORIES),
  brand: z.string().trim().max(100).optional(),
  price: z.coerce.number().min(0).max(100_000_000),
  stock: z.coerce.number().int().min(0).max(1_000_000),
  lowStockThreshold: z.coerce.number().int().min(0).max(1000).optional(),
  images: z.array(imageUrl).max(8).default([]),
  isActive: z.boolean().optional(),
});

const reviewBody = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).default(''),
});

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { rating: -1, numReviews: -1 },
  popular: { sold: -1 },
};

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Builds a Mongo filter from validated catalog query params. */
function buildFilter(query) {
  const filter = { isActive: true };
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ name: rx }, { description: rx }, { brand: rx }, { category: rx }];
  }
  if (query.category) filter.category = query.category;
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {};
    if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
  }
  if (query.minRating !== undefined) filter.rating = { $gte: query.minRating };
  if (query.inStock === 'true') filter.stock = { $gt: 0 };
  if (query.seller) filter.seller = query.seller;
  return filter;
}

async function loadOwnedProduct(req) {
  const product = await Product.findById(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found');
  if (req.user.role !== 'admin' && String(product.seller) !== String(req.user._id)) {
    throw new HttpError(403, 'You can only manage your own products');
  }
  return product;
}

// ---- Catalog ----------------------------------------------------------------

router.get(
  '/',
  validate(listQuery, 'query'),
  asyncHandler(async (req, res) => {
    const { page, limit, sort } = req.query;
    const filter = buildFilter(req.query);
    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort({ ...SORTS[sort], _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('seller', 'name storeName'),
      Product.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  }),
);

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const counts = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const byName = Object.fromEntries(counts.map((c) => [c._id, c.count]));
    res.json(Product.CATEGORIES.map((name) => ({ name, count: byName[name] || 0 })));
  }),
);

router.get(
  '/:id',
  validate(z.object({ id: objectId }), 'params'),
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id).populate(
      'seller',
      'name storeName storeDescription',
    );
    if (!product || !product.isActive) throw new HttpError(404, 'Product not found');
    res.json(product);
  }),
);

// ---- Seller/admin product management ---------------------------------------

router.post(
  '/',
  protect,
  authorize('seller', 'admin'),
  validate(productBody),
  asyncHandler(async (req, res) => {
    const product = await Product.create({ ...req.body, seller: req.user._id });
    res.status(201).json(product);
  }),
);

router.put(
  '/:id',
  protect,
  authorize('seller', 'admin'),
  validate(z.object({ id: objectId }), 'params'),
  validate(productBody.partial()),
  asyncHandler(async (req, res) => {
    const product = await loadOwnedProduct(req);
    Object.assign(product, req.body);
    await product.save();
    res.json(product);
  }),
);

router.patch(
  '/:id/stock',
  protect,
  authorize('seller', 'admin'),
  validate(z.object({ id: objectId }), 'params'),
  validate(
    z
      .object({
        stock: z.coerce.number().int().min(0).max(1_000_000).optional(),
        adjust: z.coerce.number().int().min(-1_000_000).max(1_000_000).optional(),
      })
      .refine((b) => b.stock !== undefined || b.adjust !== undefined, 'Provide stock or adjust'),
  ),
  asyncHandler(async (req, res) => {
    const product = await loadOwnedProduct(req);
    const next = req.body.stock !== undefined ? req.body.stock : product.stock + req.body.adjust;
    if (next < 0) throw new HttpError(400, 'Stock cannot be negative');
    product.stock = next;
    await product.save();
    res.json(product);
  }),
);

router.delete(
  '/:id',
  protect,
  authorize('seller', 'admin'),
  validate(z.object({ id: objectId }), 'params'),
  asyncHandler(async (req, res) => {
    const product = await loadOwnedProduct(req);
    await Review.deleteMany({ product: product._id });
    await product.deleteOne();
    res.status(204).end();
  }),
);

// ---- Reviews ----------------------------------------------------------------

router.get(
  '/:id/reviews',
  validate(z.object({ id: objectId }), 'params'),
  asyncHandler(async (req, res) => {
    const reviews = await Review.find({ product: req.params.id })
      .sort({ createdAt: -1 })
      .populate('user', 'name');
    res.json(reviews);
  }),
);

router.post(
  '/:id/reviews',
  protect,
  validate(z.object({ id: objectId }), 'params'),
  validate(reviewBody),
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) throw new HttpError(404, 'Product not found');
    if (String(product.seller) === String(req.user._id)) {
      throw new HttpError(403, 'You cannot review your own product');
    }
    const purchased = await Order.exists({
      user: req.user._id,
      'items.product': product._id,
      status: 'delivered',
    });
    const review = await Review.findOneAndUpdate(
      { product: product._id, user: req.user._id },
      { rating: req.body.rating, comment: req.body.comment, verifiedPurchase: !!purchased },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    await Review.recalculate(product._id);
    await review.populate('user', 'name');
    res.status(201).json(review);
  }),
);

router.delete(
  '/:id/reviews/:reviewId',
  protect,
  validate(z.object({ id: objectId, reviewId: objectId }), 'params'),
  asyncHandler(async (req, res) => {
    const review = await Review.findOne({ _id: req.params.reviewId, product: req.params.id });
    if (!review) throw new HttpError(404, 'Review not found');
    if (req.user.role !== 'admin' && String(review.user) !== String(req.user._id)) {
      throw new HttpError(403, 'You can only delete your own review');
    }
    await review.deleteOne();
    await Review.recalculate(req.params.id);
    res.status(204).end();
  }),
);

module.exports = router;
module.exports.buildFilter = buildFilter;
