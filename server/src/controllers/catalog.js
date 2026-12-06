import Product from '../models/Product.js';
import { Category, Brand, Collection } from '../models/Catalog.js';
import { Review, Newsletter, Contact, getSettings } from '../models/Misc.js';
import Order from '../models/Order.js';
import validator from 'validator';
import { AppError, wrap } from '../utils/helpers.js';
import { providerAvailability } from '../services/payments.js';

const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const populate = [
  { path: 'category', select: 'name slug' },
  { path: 'brand', select: 'name slug' },
  { path: 'collectionRef', select: 'name slug' },
];

export const listProducts = wrap(async (req, res) => {
  const q = req.query;
  const filter = { published: true };

  if (q.search) {
    const re = new RegExp(escapeRe(q.search), 'i');
    const cats = await Category.find({ name: re }).select('_id');
    filter.$or = [{ name: re }, { description: re }, { category: { $in: cats.map((c) => c._id) } }];
  }
  if (q.gender) filter.gender = { $in: [q.gender, 'unisex'] };
  if (q.category) {
    const slugs = String(q.category).split(',');
    const cats = await Category.find({ slug: { $in: slugs } }).select('_id');
    filter.category = { $in: cats.map((c) => c._id) };
  }
  if (q.brand) {
    const brands = await Brand.find({ slug: { $in: String(q.brand).split(',') } }).select('_id');
    filter.brand = { $in: brands.map((b) => b._id) };
  }
  if (q.collection) {
    const c = await Collection.findOne({ slug: q.collection }).select('_id');
    filter.collectionRef = c?._id;
  }
  const variantMatch = {};
  if (q.size) variantMatch.size = { $in: String(q.size).split(',') };
  if (q.color) variantMatch.color = { $in: String(q.color).split(',') };
  if (q.inStock === 'true') variantMatch.stock = { $gt: 0 };
  if (Object.keys(variantMatch).length) filter.variants = { $elemMatch: variantMatch };

  if (q.featured === 'true') filter.featured = true;
  if (q.bestSeller === 'true') filter.bestSeller = true;

  const priceExpr = [];
  if (q.minPrice) priceExpr.push({ $gte: [{ $ifNull: ['$discountPrice', '$price'] }, Number(q.minPrice)] });
  if (q.maxPrice) priceExpr.push({ $lte: [{ $ifNull: ['$discountPrice', '$price'] }, Number(q.maxPrice)] });
  if (priceExpr.length) filter.$expr = { $and: priceExpr };

  const sortMap = {
    newest: { createdAt: -1 },
    'price-asc': { price: 1 },
    'price-desc': { price: -1 },
    popular: { soldCount: -1, ratingAvg: -1 },
  };
  const sort = sortMap[q.sort] || sortMap.newest;
  const page = Math.max(1, parseInt(q.page) || 1);
  const limit = Math.min(48, Math.max(1, parseInt(q.limit) || 12));

  const [items, total] = await Promise.all([
    Product.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).populate(populate),
    Product.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

export const filterOptions = wrap(async (req, res) => {
  const [categories, brands, products] = await Promise.all([
    Category.find().sort('name'),
    Brand.find().sort('name'),
    Product.find({ published: true }).select('variants price discountPrice'),
  ]);
  const sizes = new Set();
  const colors = new Map();
  let min = Infinity;
  let max = 0;
  products.forEach((p) => {
    p.variants.forEach((v) => { sizes.add(v.size); colors.set(v.color, v.colorHex); });
    const fp = p.discountPrice || p.price;
    min = Math.min(min, fp);
    max = Math.max(max, fp);
  });
  res.json({
    categories, brands,
    sizes: [...sizes],
    colors: [...colors].map(([name, hex]) => ({ name, hex })),
    priceRange: { min: isFinite(min) ? min : 0, max },
  });
});

export const suggestions = wrap(async (req, res) => {
  const term = String(req.query.q || '').trim();
  if (term.length < 2) return res.json({ products: [], categories: [] });
  const re = new RegExp(escapeRe(term), 'i');
  const [products, categories] = await Promise.all([
    Product.find({ published: true, name: re }).limit(6).select('name slug images price discountPrice'),
    Category.find({ name: re }).limit(4).select('name slug'),
  ]);
  res.json({ products, categories });
});

export const getProduct = wrap(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, published: true }).populate(populate);
  if (!product) throw new AppError('Product not found', 404);
  const related = await Product.find({
    published: true, _id: { $ne: product._id }, category: product.category._id,
  }).limit(4).populate(populate);
  res.json({ product, related });
});

export const productsByIds = wrap(async (req, res) => {
  const ids = String(req.query.ids || '').split(',').filter(Boolean).slice(0, 12);
  const items = await Product.find({ _id: { $in: ids }, published: true }).populate(populate);
  res.json({ items });
});

export const homeData = wrap(async (req, res) => {
  const [newArrivals, bestSellers, women, men, accessories, collection, categories, settings] = await Promise.all([
    Product.find({ published: true }).sort({ createdAt: -1 }).limit(8).populate(populate),
    Product.find({ published: true, bestSeller: true }).limit(8).populate(populate),
    Product.find({ published: true, gender: 'women' }).limit(4).populate(populate),
    Product.find({ published: true, gender: 'men' }).limit(4).populate(populate),
    Product.find({ published: true, category: { $in: (await Category.find({ slug: { $in: ['bags', 'accessories', 'shoes'] } })).map((c) => c._id) } }).limit(4).populate(populate),
    Collection.findOne({ featured: true }),
    Category.find().sort('name'),
    getSettings(),
  ]);
  res.json({ newArrivals, bestSellers, women, men, accessories, collection, categories, announcement: settings.announcement });
});

export const publicSettings = wrap(async (req, res) => {
  const s = await getSettings();
  res.json({
    storeName: s.storeName, email: s.email, phone: s.phone, address: s.address,
    announcement: s.announcement, standardShipping: s.standardShipping,
    expressShipping: s.expressShipping, freeShippingThreshold: s.freeShippingThreshold,
    // a method is offered only if the admin enabled it AND (for online providers) credentials exist
    paymentMethods: Object.fromEntries(
      Object.entries(s.paymentMethods.toObject ? s.paymentMethods.toObject() : s.paymentMethods).map(([k, v]) => [
        k, !!v && (k in providerAvailability() ? providerAvailability()[k] : true),
      ])
    ),
    bankDetails: s.paymentMethods.bank_transfer ? s.bankDetails : undefined,
  });
});

// ---------- Reviews ----------
export const getReviews = wrap(async (req, res) => {
  const reviews = await Review.find({ product: req.params.id, approved: true }).sort('-createdAt').limit(50);
  res.json({ reviews });
});

async function recalcRating(productId) {
  const agg = await Review.aggregate([
    { $match: { product: productId, approved: true } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.findByIdAndUpdate(productId, {
    ratingAvg: agg[0] ? Math.round(agg[0].avg * 10) / 10 : 0,
    ratingCount: agg[0]?.count || 0,
  });
}
export { recalcRating };

export const addReview = wrap(async (req, res) => {
  const { rating, title, comment } = req.body;
  // only customers who actually received the product may review it
  const bought = await Order.exists({
    user: req.user._id, status: 'delivered', 'items.product': req.params.id,
  });
  if (!bought) throw new AppError('You can review a product after your order is delivered', 403);
  const r = Number(rating);
  if (!(r >= 1 && r <= 5)) throw new AppError('Please choose a rating from 1 to 5');
  if (!comment || comment.trim().length < 3) throw new AppError('Please write a short review');
  const review = await Review.findOneAndUpdate(
    { product: req.params.id, user: req.user._id },
    { rating: r, title, comment: comment.trim(), userName: req.user.name, approved: true },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );
  await recalcRating(review.product);
  res.status(201).json({ review });
});

// ---------- Newsletter / contact ----------
export const subscribe = wrap(async (req, res) => {
  const email = String(req.body.email || '').toLowerCase();
  if (!validator.isEmail(email)) throw new AppError('Please enter a valid email address');
  await Newsletter.updateOne({ email }, { email }, { upsert: true });
  res.json({ message: 'You are subscribed. Welcome to Sana Fashion.' });
});

export const contact = wrap(async (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !validator.isEmail(String(email || '')) || !message || message.length < 5) {
    throw new AppError('Please fill in your name, a valid email and a message');
  }
  await Contact.create({ name, email, subject, message });
  res.status(201).json({ message: 'Thank you. Our team will reply within 1–2 working days.' });
});
