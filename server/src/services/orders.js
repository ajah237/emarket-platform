'use strict';

const Product = require('../models/Product');
const Order = require('../models/Order');
const Transaction = require('../models/Transaction');
const config = require('../config');
const payments = require('./payments');
const { computeTotals } = require('./pricing');
const { HttpError } = require('../utils/http');

// Allowed forward transitions for fulfilment staff (seller/admin).
const TRANSITIONS = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

async function releaseStock(items) {
  await Promise.all(
    items.map((i) =>
      Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity, sold: -i.quantity } }),
    ),
  );
}

/**
 * Atomically reserves stock for each line. If any line cannot be reserved the
 * already-reserved lines are released and a 409 is thrown, so stock can never
 * go negative even under concurrent checkouts.
 */
async function reserveStock(lines) {
  const reserved = [];
  for (const line of lines) {
    const updated = await Product.findOneAndUpdate(
      { _id: line.product, isActive: true, stock: { $gte: line.quantity } },
      { $inc: { stock: -line.quantity, sold: line.quantity } },
      { new: true },
    );
    if (!updated) {
      await releaseStock(reserved);
      throw new HttpError(409, `"${line.name}" is out of stock or has insufficient quantity`);
    }
    reserved.push(line);
  }
}

/** Creates an order from the user's cart, reserving inventory and starting payment. */
async function placeOrder(user, { shippingAddress, paymentMethod }) {
  await user.populate('cart.product');
  const cart = user.cart.filter((i) => i.product);
  if (cart.length === 0) throw new HttpError(400, 'Your cart is empty');

  const lines = cart.map((i) => {
    if (!i.product.isActive) throw new HttpError(409, `"${i.product.name}" is no longer available`);
    return {
      product: i.product._id,
      seller: i.product.seller,
      name: i.product.name,
      image: i.product.images[0],
      price: i.product.price,
      quantity: i.quantity,
    };
  });

  await reserveStock(lines);

  let order;
  try {
    order = await Order.create({
      user: user._id,
      items: lines,
      shippingAddress,
      paymentMethod,
      currency: config.currency,
      ...computeTotals(lines),
      statusHistory: [{ status: 'pending', note: 'Order placed' }],
    });
  } catch (err) {
    await releaseStock(lines);
    throw err;
  }

  user.cart = [];
  await user.save();

  let payment = null;
  if (paymentMethod === 'cod') {
    await Transaction.create({
      order: order._id,
      user: user._id,
      provider: 'cod',
      amount: order.total,
      currency: order.currency,
      status: 'pending',
      reference: 'Cash on delivery',
    });
  } else {
    payment = await payments.createCheckout(order);
  }
  return { order, payment };
}

/** Marks an order as paid exactly once (idempotent for webhook + redirect races). */
async function markPaid(orderId, { provider, reference }) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, paymentStatus: { $ne: 'paid' }, status: { $ne: 'cancelled' } },
    { $set: { paymentStatus: 'paid', paidAt: new Date() } },
    { new: true },
  );
  if (!order) return Order.findById(orderId);

  if (order.status === 'pending') {
    order.status = 'processing';
    order.statusHistory.push({ status: 'processing', note: 'Payment received' });
    await order.save();
  }
  if (provider === 'cod') {
    await Transaction.updateOne(
      { order: order._id, provider: 'cod', status: 'pending' },
      { $set: { status: 'succeeded', reference: reference || 'Cash collected on delivery' } },
    );
  } else {
    await Transaction.create({
      order: order._id,
      user: order.user,
      provider,
      amount: order.total,
      currency: order.currency,
      status: 'succeeded',
      reference,
    });
  }
  return order;
}

/** Cancels an order, restocks inventory and refunds if already paid. */
async function cancelOrder(order, note) {
  if (!['pending', 'processing'].includes(order.status)) {
    throw new HttpError(400, `An order that is ${order.status} cannot be cancelled`);
  }
  order.status = 'cancelled';
  order.statusHistory.push({ status: 'cancelled', note: note || 'Order cancelled' });
  await order.save();
  await releaseStock(order.items);

  if (order.paymentStatus === 'paid') {
    let reference = 'Refund recorded';
    if (order.paymentMethod === 'stripe' && order.stripeSessionId && payments.paymentMode() === 'stripe') {
      const session = await payments.retrieveSession(order.stripeSessionId);
      const refund = await payments.refund(session && session.payment_intent);
      if (refund) reference = refund.id;
    }
    order.paymentStatus = 'refunded';
    await order.save();
    const provider =
      order.paymentMethod === 'cod'
        ? 'cod'
        : order.paymentMethod === 'stripe' && payments.paymentMode() === 'stripe'
          ? 'stripe'
          : `${order.paymentMethod}-demo`;
    await Transaction.create({
      order: order._id,
      user: order.user,
      provider,
      type: 'refund',
      amount: order.total,
      currency: order.currency,
      status: 'succeeded',
      reference,
    });
  } else if (order.paymentMethod === 'cod') {
    await Transaction.updateOne(
      { order: order._id, provider: 'cod', status: 'pending' },
      { $set: { status: 'failed', reference: 'Order cancelled' } },
    );
  }
  return order;
}

/** Moves an order through fulfilment (processing -> shipped -> delivered). */
async function updateStatus(order, { status, note, trackingNumber }) {
  if (status === order.status) throw new HttpError(400, `Order is already ${status}`);
  if (!TRANSITIONS[order.status].includes(status)) {
    throw new HttpError(400, `Cannot change status from ${order.status} to ${status}`);
  }
  if (status === 'cancelled') return cancelOrder(order, note || 'Cancelled by seller/admin');
  if (status === 'shipped' && order.paymentMethod !== 'cod' && order.paymentStatus !== 'paid') {
    throw new HttpError(400, 'Online-payment orders must be paid before shipping');
  }

  order.status = status;
  if (trackingNumber) order.trackingNumber = trackingNumber;
  order.statusHistory.push({ status, note: note || `Order ${status}` });
  await order.save();

  if (status === 'delivered' && order.paymentMethod === 'cod' && order.paymentStatus !== 'paid') {
    return markPaid(order._id, { provider: 'cod' });
  }
  return order;
}

module.exports = { placeOrder, markPaid, cancelOrder, updateStatus, TRANSITIONS };
