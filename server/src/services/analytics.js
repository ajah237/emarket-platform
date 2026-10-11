'use strict';

const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const { round2 } = require('./pricing');

/**
 * Sales analytics. When sellerId is given, figures are limited to that
 * seller's line items; otherwise they cover the whole marketplace.
 */
async function salesAnalytics({ sellerId, days = 30 } = {}) {
  const sellerObjId = sellerId ? new mongoose.Types.ObjectId(String(sellerId)) : null;
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - (days - 1));

  const itemStages = [
    { $match: { status: { $ne: 'cancelled' }, ...(sellerObjId ? { 'items.seller': sellerObjId } : {}) } },
    { $unwind: '$items' },
    ...(sellerObjId ? [{ $match: { 'items.seller': sellerObjId } }] : []),
    {
      $addFields: {
        lineTotal: { $multiply: ['$items.price', '$items.quantity'] },
      },
    },
  ];

  const [summary] = await Order.aggregate([
    ...itemStages,
    {
      $group: {
        _id: null,
        orderIds: { $addToSet: '$_id' },
        grossSales: { $sum: '$lineTotal' },
        paidSales: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$lineTotal', 0] } },
        unitsSold: { $sum: '$items.quantity' },
      },
    },
    {
      $project: {
        _id: 0,
        orders: { $size: '$orderIds' },
        grossSales: 1,
        paidSales: 1,
        unitsSold: 1,
      },
    },
  ]);

  const daily = await Order.aggregate([
    ...itemStages,
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        sales: { $sum: '$lineTotal' },
        orderIds: { $addToSet: '$_id' },
      },
    },
    { $project: { _id: 0, date: '$_id', sales: 1, orders: { $size: '$orderIds' } } },
    { $sort: { date: 1 } },
  ]);

  const topProducts = await Order.aggregate([
    ...itemStages,
    {
      $group: {
        _id: '$items.product',
        name: { $first: '$items.name' },
        unitsSold: { $sum: '$items.quantity' },
        sales: { $sum: '$lineTotal' },
      },
    },
    { $sort: { sales: -1 } },
    { $limit: 5 },
  ]);

  const byStatus = await Order.aggregate([
    ...(sellerObjId ? [{ $match: { 'items.seller': sellerObjId } }] : []),
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const productFilter = sellerObjId ? { seller: sellerObjId } : {};
  const [productCount, lowStock] = await Promise.all([
    Product.countDocuments(productFilter),
    Product.find({ ...productFilter, $expr: { $lte: ['$stock', '$lowStockThreshold'] } })
      .select('name stock lowStockThreshold')
      .sort({ stock: 1 })
      .limit(10),
  ]);

  // Fill missing days with zeros so charts have a continuous x-axis.
  const dailyMap = Object.fromEntries(daily.map((d) => [d.date, d]));
  const series = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(since.getTime() + i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    const hit = dailyMap[key];
    series.push({ date: key, sales: round2(hit ? hit.sales : 0), orders: hit ? hit.orders : 0 });
  }

  const s = summary || { orders: 0, grossSales: 0, paidSales: 0, unitsSold: 0 };
  const result = {
    summary: {
      orders: s.orders,
      grossSales: round2(s.grossSales),
      paidSales: round2(s.paidSales),
      unitsSold: s.unitsSold,
      averageOrderValue: s.orders ? round2(s.grossSales / s.orders) : 0,
      products: productCount,
    },
    daily: series,
    topProducts: topProducts.map((p) => ({ ...p, sales: round2(p.sales) })),
    ordersByStatus: Object.fromEntries(Order.STATUSES.map((st) => [st, 0])),
    lowStock,
  };
  byStatus.forEach((b) => {
    result.ordersByStatus[b._id] = b.count;
  });

  if (!sellerObjId) {
    const roles = await User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]);
    result.users = Object.fromEntries(['buyer', 'seller', 'admin'].map((r) => [r, 0]));
    roles.forEach((r) => {
      result.users[r._id] = r.count;
    });
  }
  return result;
}

module.exports = { salesAnalytics };
