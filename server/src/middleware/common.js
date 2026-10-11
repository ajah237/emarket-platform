'use strict';

const { ZodError } = require('zod');
const { HttpError } = require('../utils/http');

/** Recursively removes keys that start with `$` or contain `.` (NoSQL operator injection). */
function stripDangerousKeys(value) {
  if (Array.isArray(value)) return value.map(stripDangerousKeys);
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || k.includes('.') || k === '__proto__' || k === 'constructor') continue;
      out[k] = stripDangerousKeys(v);
    }
    return out;
  }
  return value;
}

function sanitize(req, _res, next) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    req.body = stripDangerousKeys(req.body);
  }
  if (req.query) req.query = stripDangerousKeys(req.query);
  next();
}

/**
 * Validates and coerces req[part] against a zod schema. The parsed value
 * replaces the original, so unknown keys are dropped.
 */
const validate =
  (schema, part = 'body') =>
  (req, _res, next) => {
    try {
      req[part] = schema.parse(req[part] ?? {});
      next();
    } catch (err) {
      next(err);
    }
  };

function notFound(req, _res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, _next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  if (err instanceof ZodError) {
    status = 400;
    message = 'Validation failed';
    details = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    message = `Duplicate ${field}`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body';
  }

  if (status >= 500) {
    console.error(err);
    if (process.env.NODE_ENV === 'production') message = 'Internal server error';
  }
  res.status(status).json({ message, ...(details ? { details } : {}) });
}

module.exports = { sanitize, validate, notFound, errorHandler, stripDangerousKeys };
