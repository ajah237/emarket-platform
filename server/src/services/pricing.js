'use strict';

const config = require('../config');

const round2 = (n) => Math.round(n * 100) / 100;

/** Computes order totals from [{ price, quantity }] using configured shipping/tax rules. */
function computeTotals(lines) {
  const itemsTotal = round2(lines.reduce((sum, l) => sum + l.price * l.quantity, 0));
  const shippingFee =
    itemsTotal === 0 || itemsTotal >= config.freeShippingOver ? 0 : round2(config.shippingFlat);
  const tax = round2(itemsTotal * config.taxRate);
  const total = round2(itemsTotal + shippingFee + tax);
  return { itemsTotal, shippingFee, tax, total };
}

module.exports = { computeTotals, round2 };
