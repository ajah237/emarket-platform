'use strict';

const mongoose = require('mongoose');
const { encrypt, decrypt } = require('../utils/crypto');

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const PAYMENT_METHODS = ['cod', 'stripe', 'paypal', 'razorpay'];
const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'];

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Snapshot of product data at purchase time.
    name: { type: String, required: true },
    image: String,
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const encryptedString = { type: String, trim: true, set: encrypt, get: decrypt };

const shippingSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    line1: { ...encryptedString, required: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    phone: { ...encryptedString, required: true },
  },
  { _id: false, toJSON: { getters: true }, toObject: { getters: true } },
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], validate: (v) => v.length > 0 },
    shippingAddress: { type: shippingSchema, required: true },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'pending' },
    paidAt: Date,
    status: { type: String, enum: ORDER_STATUSES, default: 'pending', index: true },
    statusHistory: [
      {
        _id: false,
        status: { type: String, enum: ORDER_STATUSES },
        note: String,
        at: { type: Date, default: Date.now },
      },
    ],
    trackingNumber: { type: String, trim: true },
    itemsTotal: { type: Number, required: true },
    shippingFee: { type: Number, required: true },
    tax: { type: Number, required: true },
    total: { type: Number, required: true },
    currency: { type: String, default: 'xaf' },
    stripeSessionId: { type: String, index: true },
  },
  {
    timestamps: true,
    toJSON: {
      getters: true,
      transform(_doc, ret) {
        delete ret.__v;
        delete ret.id;
        return ret;
      },
    },
  },
);

const Order = mongoose.model('Order', orderSchema);
Order.STATUSES = ORDER_STATUSES;
Order.PAYMENT_METHODS = PAYMENT_METHODS;

module.exports = Order;
