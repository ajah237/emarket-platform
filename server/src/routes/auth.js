'use strict';

const express = require('express');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const User = require('../models/User');
const config = require('../config');
const { signToken, protect } = require('../middleware/auth');
const { validate } = require('../middleware/common');
const { HttpError, asyncHandler } = require('../utils/http');

const router = express.Router();

// Slows down credential stuffing / brute force on auth endpoints.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.isTest ? 1000 : 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many attempts, please try again later' },
});

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

const addressShape = z
  .object({
    fullName: z.string().trim().max(100).optional(),
    line1: z.string().trim().max(200).optional(),
    city: z.string().trim().max(100).optional(),
    state: z.string().trim().max(100).optional(),
    postalCode: z.string().trim().max(20).optional(),
    country: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(30).optional(),
  })
  .partial();

const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().toLowerCase().email(),
    password,
    role: z.enum(['buyer', 'seller']).default('buyer'),
    storeName: z.string().trim().min(2).max(100).optional(),
    storeDescription: z.string().trim().max(1000).optional(),
    phone: z.string().trim().max(30).optional(),
  })
  .refine((d) => d.role !== 'seller' || !!d.storeName, {
    message: 'Store name is required for seller accounts',
    path: ['storeName'],
  });

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  avatarUrl: z.union([z.string().trim().url().max(500), z.literal('')]).optional(),
  address: addressShape.optional(),
  storeName: z.string().trim().min(2).max(100).optional(),
  storeDescription: z.string().trim().max(1000).optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: password,
});

function authResponse(user) {
  return { token: signToken(user), user: user.toJSON() };
}

router.post(
  '/register',
  authLimiter,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { name, email, role, storeName, storeDescription, phone } = req.body;
    const exists = await User.exists({ email });
    if (exists) throw new HttpError(409, 'An account with this email already exists');
    const user = await User.create({
      name,
      email,
      password: req.body.password,
      role,
      phone,
      ...(role === 'seller' ? { storeName, storeDescription } : {}),
    });
    res.status(201).json(authResponse(user));
  }),
);

router.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email }).select('+password');
    // Same message for unknown email and wrong password to avoid user enumeration.
    if (!user || !(await user.comparePassword(req.body.password))) {
      throw new HttpError(401, 'Invalid email or password');
    }
    if (!user.isActive) throw new HttpError(403, 'This account has been disabled');
    res.json(authResponse(user));
  }),
);

router.get('/me', protect, (req, res) => {
  res.json({ user: req.user.toJSON() });
});

router.put(
  '/me',
  protect,
  validate(profileSchema),
  asyncHandler(async (req, res) => {
    const user = req.user;
    const { address, storeName, storeDescription, ...rest } = req.body;
    Object.assign(user, rest);
    if (address) {
      const current = user.address ? user.address.toObject() : {};
      user.address = { ...current, ...address };
    }
    if (user.role === 'seller') {
      if (storeName !== undefined) user.storeName = storeName;
      if (storeDescription !== undefined) user.storeDescription = storeDescription;
    }
    await user.save();
    res.json({ user: user.toJSON() });
  }),
);

router.put(
  '/me/password',
  protect,
  validate(passwordSchema),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(req.body.currentPassword))) {
      throw new HttpError(400, 'Current password is incorrect');
    }
    user.password = req.body.newPassword;
    await user.save();
    // Old tokens are now invalid (passwordChangedAt); issue a fresh one.
    res.json(authResponse(user));
  }),
);

module.exports = router;
