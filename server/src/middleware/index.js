import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError, wrap } from '../utils/helpers.js';

// Reads the JWT from an HTTP-only cookie, loads the user, and blocks suspended accounts.
function makeProtect(cookieName, requiredRole) {
  return wrap(async (req, res, next) => {
    const token = req.cookies?.[cookieName];
    if (!token) throw new AppError('Please sign in to continue', 401);
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      throw new AppError('Your session has expired. Please sign in again', 401);
    }
    const user = await User.findById(payload.id);
    if (!user) throw new AppError('Account no longer exists', 401);
    if (user.status === 'suspended') throw new AppError('This account has been suspended', 403);
    // Role is read from the database, never trusted from the token alone.
    if (requiredRole && user.role !== requiredRole) throw new AppError('Not authorized', 403);
    if (!requiredRole && user.role === 'admin') {
      // an admin token used on the customer cookie is still a valid user
    }
    req.user = user;
    next();
  });
}

export const protect = makeProtect('sana_token');
export const protectAdmin = makeProtect('sana_admin_token', 'admin');

// Optional auth: attaches req.user if a valid customer cookie exists, never errors.
export const optionalAuth = wrap(async (req, res, next) => {
  const token = req.cookies?.sana_token;
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(payload.id);
    } catch {
      /* ignore */
    }
  }
  next();
});

export function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || 'Something went wrong';

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join('. ');
  } else if (err.code === 11000) {
    status = 409;
    message = `${Object.keys(err.keyValue || {})[0] || 'Value'} already exists`;
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier';
  }
  if (status === 500) {
    console.error(err);
    if (process.env.NODE_ENV === 'production') message = 'Something went wrong';
  }
  res.status(status).json({ message });
}
