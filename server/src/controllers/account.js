import Product from '../models/Product.js';
import User from '../models/User.js';
import { AppError, wrap, pick } from '../utils/helpers.js';

// ---------- Profile ----------
export const updateProfile = wrap(async (req, res) => {
  const { name, phone } = req.body;
  if (name !== undefined) {
    if (String(name).trim().length < 2) throw new AppError('Please enter your name');
    req.user.name = String(name).trim();
  }
  if (phone !== undefined) req.user.phone = String(phone).trim();
  await req.user.save();
  res.json({ user: { id: req.user._id, name: req.user.name, email: req.user.email, phone: req.user.phone, role: req.user.role, emailVerified: req.user.emailVerified } });
});

export const changePassword = wrap(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword || ''))) throw new AppError('Current password is incorrect', 400);
  if (!newPassword || newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
    throw new AppError('New password must be 8+ characters with letters and numbers');
  }
  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password changed' });
});

// ---------- Addresses ----------
const addrFields = ['label', 'fullName', 'phone', 'line1', 'line2', 'city', 'province', 'postalCode', 'isDefault'];

export const getAddresses = (req, res) => res.json({ addresses: req.user.addresses });

export const addAddress = wrap(async (req, res) => {
  const data = pick(req.body, addrFields);
  if (data.isDefault || req.user.addresses.length === 0) {
    req.user.addresses.forEach((a) => { a.isDefault = false; });
    data.isDefault = true;
  }
  req.user.addresses.push(data);
  await req.user.save();
  res.status(201).json({ addresses: req.user.addresses });
});

export const updateAddress = wrap(async (req, res) => {
  const addr = req.user.addresses.id(req.params.id); // only searches THIS user's addresses
  if (!addr) throw new AppError('Address not found', 404);
  const data = pick(req.body, addrFields);
  if (data.isDefault) req.user.addresses.forEach((a) => { a.isDefault = false; });
  addr.set(data);
  await req.user.save();
  res.json({ addresses: req.user.addresses });
});

export const deleteAddress = wrap(async (req, res) => {
  const addr = req.user.addresses.id(req.params.id);
  if (!addr) throw new AppError('Address not found', 404);
  addr.deleteOne();
  await req.user.save();
  res.json({ addresses: req.user.addresses });
});

// ---------- Wishlist ----------
export const getWishlist = wrap(async (req, res) => {
  const u = await User.findById(req.user._id).populate({ path: 'wishlist', populate: { path: 'category', select: 'name slug' } });
  res.json({ items: u.wishlist.filter((p) => p.published) });
});

export const toggleWishlist = wrap(async (req, res) => {
  const id = req.params.productId;
  if (!(await Product.exists({ _id: id }))) throw new AppError('Product not found', 404);
  const has = req.user.wishlist.some((w) => String(w) === id);
  if (has) req.user.wishlist = req.user.wishlist.filter((w) => String(w) !== id);
  else req.user.wishlist.push(id);
  await req.user.save();
  res.json({ ids: req.user.wishlist.map(String), added: !has });
});

export const wishlistIds = (req, res) => res.json({ ids: req.user.wishlist.map(String) });

// ---------- Cart (server copy so it persists between sessions & devices) ----------
async function hydrateCart(user) {
  await user.populate({ path: 'cart.product', select: 'name slug images price discountPrice variants published' });
  const items = [];
  for (const line of user.cart) {
    const p = line.product;
    if (!p || !p.published) continue;
    const variant = p.variants.find((v) => v.size === line.size && v.color === line.color);
    items.push({
      _id: line._id,
      product: { _id: p._id, name: p.name, slug: p.slug, image: p.images?.[0]?.url },
      size: line.size,
      color: line.color,
      quantity: line.quantity,
      unitPrice: p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price,
      originalPrice: p.price,
      stock: variant ? variant.stock : 0,
    });
  }
  return items;
}

export const getCart = wrap(async (req, res) => {
  res.json({ items: await hydrateCart(req.user) });
});

export const addToCart = wrap(async (req, res) => {
  const { productId, size, color } = req.body;
  const quantity = Math.max(1, parseInt(req.body.quantity) || 1);
  const p = await Product.findOne({ _id: productId, published: true });
  if (!p) throw new AppError('Product not found', 404);
  const v = p.variants.find((x) => x.size === size && x.color === color);
  if (!v) throw new AppError('Please choose a size and color');
  const existing = req.user.cart.find((l) => String(l.product) === productId && l.size === size && l.color === color);
  const newQty = (existing?.quantity || 0) + quantity;
  if (newQty > v.stock) throw new AppError(v.stock === 0 ? 'This item is out of stock' : `Only ${v.stock} left in this size and color`);
  if (existing) existing.quantity = newQty;
  else req.user.cart.push({ product: productId, size, color, quantity });
  await req.user.save();
  res.json({ items: await hydrateCart(req.user) });
});

export const updateCartLine = wrap(async (req, res) => {
  const line = req.user.cart.id(req.params.lineId);
  if (!line) throw new AppError('Cart item not found', 404);
  const quantity = parseInt(req.body.quantity);
  if (!(quantity >= 1)) throw new AppError('Quantity must be at least 1');
  const p = await Product.findById(line.product);
  const v = p?.variants.find((x) => x.size === line.size && x.color === line.color);
  if (!v || quantity > v.stock) throw new AppError(`Only ${v?.stock || 0} available`);
  line.quantity = quantity;
  await req.user.save();
  res.json({ items: await hydrateCart(req.user) });
});

export const removeCartLine = wrap(async (req, res) => {
  const line = req.user.cart.id(req.params.lineId);
  if (line) line.deleteOne();
  await req.user.save();
  res.json({ items: await hydrateCart(req.user) });
});

// Merge a guest (browser) cart into the account cart after login.
export const mergeCart = wrap(async (req, res) => {
  const lines = Array.isArray(req.body.items) ? req.body.items.slice(0, 50) : [];
  for (const l of lines) {
    const p = await Product.findOne({ _id: l.productId, published: true });
    const v = p?.variants.find((x) => x.size === l.size && x.color === l.color);
    if (!v || v.stock < 1) continue;
    const existing = req.user.cart.find((c) => String(c.product) === String(l.productId) && c.size === l.size && c.color === l.color);
    const qty = Math.min(v.stock, (existing?.quantity || 0) + (parseInt(l.quantity) || 1));
    if (existing) existing.quantity = qty;
    else req.user.cart.push({ product: l.productId, size: l.size, color: l.color, quantity: qty });
  }
  await req.user.save();
  res.json({ items: await hydrateCart(req.user) });
});
