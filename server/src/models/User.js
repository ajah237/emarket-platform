'use strict';

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { encrypt, decrypt } = require('../utils/crypto');

const encryptedString = { type: String, trim: true, set: encrypt, get: decrypt };

const addressSchema = new mongoose.Schema(
  {
    fullName: { type: String, trim: true, maxlength: 100 },
    line1: encryptedString,
    city: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    postalCode: { type: String, trim: true, maxlength: 20 },
    country: { type: String, trim: true, maxlength: 100 },
    phone: encryptedString,
  },
  { _id: false, toJSON: { getters: true }, toObject: { getters: true } },
);

const cartItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1, max: 100 },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ['buyer', 'seller', 'admin'], default: 'buyer', index: true },
    phone: encryptedString,
    address: { type: addressSchema, default: () => ({}) },
    avatarUrl: { type: String, trim: true, maxlength: 500 },
    // Seller-specific profile.
    storeName: { type: String, trim: true, maxlength: 100 },
    storeDescription: { type: String, trim: true, maxlength: 1000 },
    isActive: { type: Boolean, default: true },
    cart: { type: [cartItemSchema], default: [] },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    passwordChangedAt: Date,
  },
  {
    timestamps: true,
    toJSON: {
      getters: true,
      virtuals: false,
      transform(_doc, ret) {
        delete ret.password;
        delete ret.__v;
        delete ret.id;
        return ret;
      },
    },
  },
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000);
  return next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

/** True when the password was changed after the JWT was issued (iat in seconds). */
userSchema.methods.changedPasswordAfter = function changedPasswordAfter(iat) {
  if (!this.passwordChangedAt) return false;
  return Math.floor(this.passwordChangedAt.getTime() / 1000) > iat;
};

module.exports = mongoose.model('User', userSchema);
