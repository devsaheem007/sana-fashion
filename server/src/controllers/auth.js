import validator from 'validator';
import User from '../models/User.js';
import {
  AppError, wrap, signToken, setAuthCookie, clearAuthCookie, randomToken, hashToken,
} from '../utils/helpers.js';
import { verifyEmail, resetEmail } from '../utils/mailer.js';

const clientUrl = () => process.env.CLIENT_URL || 'http://localhost:5173';

const publicUser = (u) => ({
  id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role,
  emailVerified: u.emailVerified,
});

function assertStrongPassword(pw) {
  if (typeof pw !== 'string' || pw.length < 8) throw new AppError('Password must be at least 8 characters');
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) throw new AppError('Password must include letters and numbers');
}

export const register = wrap(async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!name || name.trim().length < 2) throw new AppError('Please enter your name');
  if (!validator.isEmail(String(email || ''))) throw new AppError('Please enter a valid email address');
  assertStrongPassword(password);
  if (await User.findOne({ email: email.toLowerCase() })) throw new AppError('An account with this email already exists', 409);

  const token = randomToken();
  const user = await User.create({
    name: name.trim(), email, password, phone, role: 'customer', verifyTokenHash: hashToken(token),
  });
  await verifyEmail(user.email, `${clientUrl()}/verify-email/${token}`);
  setAuthCookie(res, signToken(user));
  res.status(201).json({ user: publicUser(user), message: 'Account created. Check your email to verify it.' });
});

export const login = wrap(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || '').toLowerCase() }).select('+password');
  // same message for both failures so attackers cannot learn which emails exist
  if (!user || user.role !== 'customer' || !(await user.matchPassword(password || ''))) {
    throw new AppError('Incorrect email or password', 401);
  }
  if (user.status === 'suspended') throw new AppError('This account has been suspended', 403);
  setAuthCookie(res, signToken(user));
  res.json({ user: publicUser(user) });
});

export const adminLogin = wrap(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || '').toLowerCase() }).select('+password');
  if (!user || user.role !== 'admin' || !(await user.matchPassword(password || ''))) {
    throw new AppError('Incorrect admin credentials', 401);
  }
  setAuthCookie(res, signToken(user), 'sana_admin_token');
  res.json({ user: publicUser(user) });
});

export const logout = (req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Signed out' });
};
export const adminLogout = (req, res) => {
  clearAuthCookie(res, 'sana_admin_token');
  res.json({ message: 'Signed out' });
};

export const me = (req, res) => res.json({ user: publicUser(req.user) });

export const verifyEmailToken = wrap(async (req, res) => {
  const user = await User.findOne({ verifyTokenHash: hashToken(req.params.token) });
  if (!user) throw new AppError('This verification link is invalid or already used', 400);
  user.emailVerified = true;
  user.verifyTokenHash = undefined;
  await user.save();
  res.json({ message: 'Email verified. Thank you!' });
});

export const resendVerification = wrap(async (req, res) => {
  if (req.user.emailVerified) return res.json({ message: 'Your email is already verified' });
  const token = randomToken();
  req.user.verifyTokenHash = hashToken(token);
  await req.user.save();
  await verifyEmail(req.user.email, `${clientUrl()}/verify-email/${token}`);
  res.json({ message: 'Verification email sent' });
});

export const forgotPassword = wrap(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase(), role: 'customer' });
  if (user) {
    const token = randomToken();
    user.resetTokenHash = hashToken(token);
    user.resetTokenExpires = Date.now() + 30 * 60 * 1000;
    await user.save();
    await resetEmail(user.email, `${clientUrl()}/reset-password/${token}`);
  }
  // identical response whether or not the account exists
  res.json({ message: 'If that email is registered, a reset link is on its way.' });
});

export const resetPassword = wrap(async (req, res) => {
  assertStrongPassword(req.body.password);
  const user = await User.findOne({
    resetTokenHash: hashToken(req.params.token),
    resetTokenExpires: { $gt: Date.now() },
  });
  if (!user) throw new AppError('This reset link is invalid or has expired', 400);
  user.password = req.body.password;
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  await user.save();
  res.json({ message: 'Password updated. You can sign in now.' });
});
