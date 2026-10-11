'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const { HttpError, asyncHandler } = require('../utils/http');

function signToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
    algorithm: 'HS256',
  });
}

async function resolveUser(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw new HttpError(401, 'Account not found or disabled');
  if (user.changedPasswordAfter(payload.iat)) {
    throw new HttpError(401, 'Password changed recently, please log in again');
  }
  return user;
}

/** Requires a valid Bearer JWT; attaches the user document to req.user. */
const protect = asyncHandler(async (req, _res, next) => {
  const user = await resolveUser(req);
  if (!user) throw new HttpError(401, 'Authentication required');
  req.user = user;
  next();
});

/** Restricts a route to the given roles (use after protect). */
const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new HttpError(403, 'You do not have permission to perform this action'));
    }
    return next();
  };

module.exports = { signToken, protect, authorize };
