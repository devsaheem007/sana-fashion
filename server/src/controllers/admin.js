import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { Category, Brand, Collection } from '../models/Catalog.js';
import { Coupon, Review, Newsletter, Contact, getSettings } from '../models/Misc.js';
import { AppError, wrap, slugify, pick } from '../utils/helpers.js';
import { storeImage, removeImage } from '../utils/upload.js';
import { restoreOrderStock, pushTimeline, markPaid } from '../services/orders.js';
import { recalcRating } from './catalog.js';

// ---------------------------------------------------------------- Dashboard
export const dashboard = wrap(async (req, res) => {
  const since = new Date(Date.now() - 30 * 86400000);
  const [revenueAgg, totalOrders, customers, products, pending, lowStock, recent, daily, byStatus] = await Promise.all([
    Order.aggregate([{ $match: { paymentStatus: 'paid', status: { $nin: ['cancelled', 'refunded'] } } }, { $group: { _id: null, sum: { $sum: '$total' } } }]),
    Order.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Order.countDocuments({ status: 'pending' }),
    Product.aggregate([
      { $addFields: { totalStock: { $sum: '$variants.stock' } } },
      { $match: { totalStock: { $lte: 10 } } },
      { $project: { name: 1, slug: 1, totalStock: 1 } }, { $sort: { totalStock: 1 } }, { $limit: 8 },
    ]),
    Order.find().sort('-createdAt').limit(8).select('orderNumber contact total status paymentStatus createdAt'),
    Order.aggregate([
      { $match: { createdAt: { $gte: since }, status: { $nin: ['cancelled', 'refunded'] } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  res.json({
    revenue: revenueAgg[0]?.sum || 0, totalOrders, customers, products, pending,
    lowStock, recent, daily, byStatus,
  });
});

// ------------------------------------------------------------------ Products
const populate = [{ path: 'category', select: 'name slug' }, { path: 'brand', select: 'name' }, { path: 'collectionRef', select: 'name' }];

export const listProducts = wrap(async (req, res) => {
  const filter = req.query.search ? { name: new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') } : {};
  const items = await Product.find(filter).sort('-createdAt').populate(populate);
  res.json({ items });
});
export const getProduct = wrap(async (req, res) => {
  const p = await Product.findById(req.params.id).populate(populate);
  if (!p) throw new AppError('Product not found', 404);
  res.json({ product: p });
});

function cleanProduct(body) {
  const d = pick(body, ['name', 'description', 'details', 'price', 'discountPrice', 'category', 'gender', 'brand', 'collectionRef', 'featured', 'bestSeller', 'published', 'variants']);
  if (d.price !== undefined) d.price = Number(d.price);
  if (d.discountPrice === '' || d.discountPrice === null) d.discountPrice = null;
  else if (d.discountPrice !== undefined) d.discountPrice = Number(d.discountPrice);
  if (d.discountPrice != null && d.discountPrice >= d.price) throw new AppError('Discount price must be lower than the regular price');
  if (d.brand === '') d.brand = undefined;
  if (d.collectionRef === '') d.collectionRef = undefined;
  if (d.variants) d.variants = d.variants.map((v) => ({ size: v.size, color: v.color, colorHex: v.colorHex || '#222222', stock: Math.max(0, parseInt(v.stock) || 0), sku: v.sku }));
  return d;
}

export const createProduct = wrap(async (req, res) => {
  const d = cleanProduct(req.body);
  if (!d.name || !d.price || !d.category || !d.description) throw new AppError('Name, description, price and category are required');
  let slug = slugify(d.name);
  if (await Product.exists({ slug })) slug = `${slug}-${Date.now().toString(36)}`;
  const product = await Product.create({ ...d, slug, images: req.body.images || [] });
  res.status(201).json({ product });
});

export const updateProduct = wrap(async (req, res) => {
  const p = await Product.findById(req.params.id);
  if (!p) throw new AppError('Product not found', 404);
  const d = cleanProduct(req.body);
  if (req.body.images) d.images = req.body.images;
  p.set(d);
  await p.save();
  res.json({ product: p });
});

export const deleteProduct = wrap(async (req, res) => {
  const p = await Product.findById(req.params.id);
  if (!p) throw new AppError('Product not found', 404);
  await Promise.all(p.images.map((i) => removeImage(i.publicId)));
  await p.deleteOne();
  await Review.deleteMany({ product: p._id });
  res.json({ message: 'Product deleted' });
});

// POST multipart "images" -> returns [{url, publicId}] the admin form then saves with the product
export const uploadImages = wrap(async (req, res) => {
  if (!req.files?.length) throw new AppError('Choose at least one image');
  const images = [];
  for (const f of req.files) images.push(await storeImage(f));
  res.status(201).json({ images });
});

// ------------------------------------------------- Categories / Brands / Collections
function crud(Model, fields, label, { hasImage = false, usedBy } = {}) {
  return {
    list: wrap(async (req, res) => res.json({ items: await Model.find().sort('name') })),
    create: wrap(async (req, res) => {
      const d = pick(req.body, fields);
      if (!d.name) throw new AppError('Name is required');
      let slug = slugify(d.name);
      if (await Model.exists({ slug })) slug += `-${Date.now().toString(36)}`;
      const item = await Model.create({ ...d, slug, ...(hasImage && req.body.image ? { image: req.body.image } : {}) });
      res.status(201).json({ item });
    }),
    update: wrap(async (req, res) => {
      const item = await Model.findById(req.params.id);
      if (!item) throw new AppError(`${label} not found`, 404);
      item.set(pick(req.body, fields));
      if (hasImage && req.body.image) item.image = req.body.image;
      await item.save();
      res.json({ item });
    }),
    remove: wrap(async (req, res) => {
      if (usedBy && (await Product.exists({ [usedBy]: req.params.id }))) {
        throw new AppError(`${label} still has products. Move or delete them first.`);
      }
      await Model.findByIdAndDelete(req.params.id);
      res.json({ message: `${label} deleted` });
    }),
  };
}
export const categories = crud(Category, ['name', 'gender', 'parent'], 'Category', { hasImage: true, usedBy: 'category' });
export const brands = crud(Brand, ['name', 'description'], 'Brand', { usedBy: 'brand' });
export const collections = crud(Collection, ['name', 'season', 'description', 'featured'], 'Collection', { hasImage: true, usedBy: 'collectionRef' });

// -------------------------------------------------------------------- Orders
export const listOrders = wrap(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) filter.orderNumber = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  res.json({ orders: await Order.find(filter).sort('-createdAt').limit(200) });
});
export const getOrder = wrap(async (req, res) => {
  const o = await Order.findById(req.params.id).populate('user', 'name email');
  if (!o) throw new AppError('Order not found', 404);
  res.json({ order: o });
});

export const updateOrder = wrap(async (req, res) => {
  const o = await Order.findById(req.params.id);
  if (!o) throw new AppError('Order not found', 404);
  const { status, shippingStatus, paymentStatus, trackingNumber, refundStatus, note } = req.body;

  if (trackingNumber !== undefined) o.trackingNumber = trackingNumber;
  if (shippingStatus && shippingStatus !== o.shippingStatus) {
    o.shippingStatus = shippingStatus;
    pushTimeline(o, `shipping: ${shippingStatus}`, note);
  }
  if (paymentStatus && paymentStatus !== o.paymentStatus) {
    if (paymentStatus === 'paid') {
      await markPaid(o, o.paymentMethod, o.paymentRef, 'Marked paid by admin');
    } else {
      o.paymentStatus = paymentStatus;
      o.paymentHistory.push({ provider: o.paymentMethod, status: paymentStatus, note: 'Updated by admin' });
    }
  }
  if (refundStatus) {
    o.refundStatus = refundStatus;
    if (refundStatus === 'refunded') {
      o.paymentStatus = 'refunded';
      o.status = 'refunded';
      o.paymentHistory.push({ provider: o.paymentMethod, status: 'refunded', note: 'Refund recorded by admin' });
      pushTimeline(o, 'refunded', note);
      await restoreOrderStock(o);
    }
  }
  if (status && status !== o.status) {
    const wasActive = !['cancelled', 'refunded'].includes(o.status);
    o.status = status;
    pushTimeline(o, status, note);
    if (['cancelled', 'refunded'].includes(status) && wasActive) await restoreOrderStock(o);
    if (status === 'shipped' && o.shippingStatus === 'not_shipped') o.shippingStatus = 'in_transit';
    if (status === 'delivered') o.shippingStatus = 'delivered';
  }
  await o.save();
  res.json({ order: o });
});

// ----------------------------------------------------------------- Customers
export const listCustomers = wrap(async (req, res) => {
  const customers = await User.find({ role: 'customer' }).sort('-createdAt').select('name email phone status emailVerified createdAt');
  res.json({ customers });
});
export const customerOrders = wrap(async (req, res) => {
  res.json({ orders: await Order.find({ user: req.params.id }).sort('-createdAt') });
});
export const setCustomerStatus = wrap(async (req, res) => {
  if (!['active', 'suspended'].includes(req.body.status)) throw new AppError('Invalid status');
  const u = await User.findOneAndUpdate({ _id: req.params.id, role: 'customer' }, { status: req.body.status }, { new: true }).select('name email status');
  if (!u) throw new AppError('Customer not found', 404);
  res.json({ customer: u });
});

// ------------------------------------------------------------------- Coupons
const couponFields = ['code', 'type', 'value', 'minSubtotal', 'expiresAt', 'usageLimit', 'active', 'campaign'];
export const listCoupons = wrap(async (req, res) => res.json({ items: await Coupon.find().sort('-createdAt') }));
export const createCoupon = wrap(async (req, res) => {
  const d = pick(req.body, couponFields);
  if (d.type === 'percent' && (d.value <= 0 || d.value > 100)) throw new AppError('Percentage must be between 1 and 100');
  if (d.expiresAt === '') d.expiresAt = undefined;
  res.status(201).json({ item: await Coupon.create(d) });
});
export const updateCoupon = wrap(async (req, res) => {
  const d = pick(req.body, couponFields);
  if (d.expiresAt === '') d.expiresAt = null;
  const item = await Coupon.findByIdAndUpdate(req.params.id, d, { new: true, runValidators: true });
  if (!item) throw new AppError('Coupon not found', 404);
  res.json({ item });
});
export const deleteCoupon = wrap(async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  res.json({ message: 'Coupon deleted' });
});

// ------------------------------------------------------------------- Reviews
export const listReviews = wrap(async (req, res) => {
  res.json({ reviews: await Review.find().sort('-createdAt').limit(200).populate('product', 'name slug') });
});
export const moderateReview = wrap(async (req, res) => {
  const r = await Review.findByIdAndUpdate(req.params.id, { approved: !!req.body.approved }, { new: true });
  if (!r) throw new AppError('Review not found', 404);
  await recalcRating(r.product);
  res.json({ review: r });
});
export const deleteReview = wrap(async (req, res) => {
  const r = await Review.findByIdAndDelete(req.params.id);
  if (r) await recalcRating(r.product);
  res.json({ message: 'Review removed' });
});

// ------------------------------------------------------- Settings / inbox
export const getAdminSettings = wrap(async (req, res) => res.json({ settings: await getSettings() }));
export const updateSettings = wrap(async (req, res) => {
  const s = await getSettings();
  s.set(pick(req.body, ['storeName', 'email', 'phone', 'address', 'announcement', 'standardShipping', 'expressShipping', 'freeShippingThreshold', 'paymentMethods', 'bankDetails']));
  await s.save();
  res.json({ settings: s });
});
export const updateAdminProfile = wrap(async (req, res) => {
  const u = await User.findById(req.user._id).select('+password');
  if (req.body.name) u.name = String(req.body.name).trim();
  if (req.body.newPassword) {
    if (!(await u.matchPassword(req.body.currentPassword || ''))) throw new AppError('Current password is incorrect');
    if (req.body.newPassword.length < 10) throw new AppError('Admin passwords must be at least 10 characters');
    u.password = req.body.newPassword;
  }
  await u.save();
  res.json({ message: 'Profile updated' });
});
export const listSubscribers = wrap(async (req, res) => res.json({ items: await Newsletter.find().sort('-createdAt') }));
export const listMessages = wrap(async (req, res) => res.json({ items: await Contact.find().sort('-createdAt') }));
