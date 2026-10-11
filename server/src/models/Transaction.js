'use strict';

const mongoose = require('mongoose');

/** Immutable ledger of payment events (transaction history). */
const transactionSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: {
      type: String,
      enum: ['stripe', 'stripe-demo', 'paypal', 'paypal-demo', 'razorpay', 'razorpay-demo', 'cod'],
      required: true,
    },
    type: { type: String, enum: ['payment', 'refund'], default: 'payment' },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'xaf' },
    status: { type: String, enum: ['pending', 'succeeded', 'failed'], required: true },
    reference: { type: String, trim: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Transaction', transactionSchema);
