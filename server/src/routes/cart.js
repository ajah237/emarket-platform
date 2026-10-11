'use strict';

const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/common');
const { HttpError, asyncHandler } = require('../utils/http');
const { computeTotals } = require('../services/pricing');

const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), 'Invalid id');
const PRODUCT_FIELDS = 'name price images stock isActive category seller rating';

// ---- Cart -------------------------------------------------------------------

const cartRouter = express.Router();
cartRouter.use(protect);

/** Returns the cart with live product data, dropping items whose product is gone. */
async function cartView(user) {
  await user.populate('cart.product', PRODUCT_FIELDS);
  const items = user.cart
    .filter((i) => i.product && i.product.isActive)
    .map((i) => ({
      product: i.product,
      quantity: i.quantity,
      available: i.product.stock >= i.quantity,
      lineTotal: Math.round(i.product.price * i.quantity * 100) / 100,
    }));
  const totals = computeTotals(items.map((i) => ({ price: i.product.price, quantity: i.quantity })));
  return { items, ...totals };
}

cartRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await cartView(req.user));
  }),
);

cartRouter.post(
  '/',
  validate(z.object({ productId: objectId, quantity: z.coerce.number().int().min(1).max(100).default(1) })),
  asyncHandler(async (req, res) => {
    const { productId, quantity } = req.body;
    const product = await Product.findById(productId);
    if (!product || !product.isActive) throw new HttpError(404, 'Product not found');
    const existing = req.user.cart.find((i) => String(i.product) === productId);
    const nextQty = (existing ? existing.quantity : 0) + quantity;
    if (nextQty > product.stock) {
      throw new HttpError(400, `Only ${product.stock} item(s) of "${product.name}" in stock`);
    }
    if (existing) existing.quantity = Math.min(nextQty, 100);
    else req.user.cart.push({ product: product._id, quantity });
    await req.user.save();
    res.status(201).json(await cartView(req.user));
  }),
);

cartRouter.put(
  '/:productId',
  validate(z.object({ productId: objectId }), 'params'),
  validate(z.object({ quantity: z.coerce.number().int().min(1).max(100) })),
  asyncHandler(async (req, res) => {
    const item = req.user.cart.find((i) => String(i.product) === req.params.productId);
    if (!item) throw new HttpError(404, 'Item not in cart');
    const product = await Product.findById(req.params.productId);
    if (!product || !product.isActive) throw new HttpError(404, 'Product not found');
    if (req.body.quantity > product.stock) {
      throw new HttpError(400, `Only ${product.stock} item(s) of "${product.name}" in stock`);
    }
    item.quantity = req.body.quantity;
    await req.user.save();
    res.json(await cartView(req.user));
  }),
);

cartRouter.delete(
  '/:productId',
  validate(z.object({ productId: objectId }), 'params'),
  asyncHandler(async (req, res) => {
    req.user.cart = req.user.cart.filter((i) => String(i.product) !== req.params.productId);
    await req.user.save();
    res.json(await cartView(req.user));
  }),
);

cartRouter.delete(
  '/',
  asyncHandler(async (req, res) => {
    req.user.cart = [];
    await req.user.save();
    res.json(await cartView(req.user));
  }),
);

// ---- Wishlist ---------------------------------------------------------------

const wishlistRouter = express.Router();
wishlistRouter.use(protect);

async function wishlistView(user) {
  await user.populate('wishlist', PRODUCT_FIELDS);
  return user.wishlist.filter((p) => p && p.isActive);
}

wishlistRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await wishlistView(req.user));
  }),
);

wishlistRouter.post(
  '/:productId',
  validate(z.object({ productId: objectId }), 'params'),
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.productId);
    if (!product || !product.isActive) throw new HttpError(404, 'Product not found');
    if (!req.user.wishlist.some((id) => String(id) === req.params.productId)) {
      req.user.wishlist.push(product._id);
      await req.user.save();
    }
    res.status(201).json(await wishlistView(req.user));
  }),
);

wishlistRouter.delete(
  '/:productId',
  validate(z.object({ productId: objectId }), 'params'),
  asyncHandler(async (req, res) => {
    req.user.wishlist = req.user.wishlist.filter((id) => String(id) !== req.params.productId);
    await req.user.save();
    res.json(await wishlistView(req.user));
  }),
);

module.exports = { cartRouter, wishlistRouter };
