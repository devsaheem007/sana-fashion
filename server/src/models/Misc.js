import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ['percent', 'fixed'], required: true },
    value: { type: Number, required: true, min: 0 },
    minSubtotal: { type: Number, default: 0 },
    expiresAt: Date,
    usageLimit: { type: Number, default: 0 }, // 0 = unlimited
    usedCount: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    campaign: String,
  },
  { timestamps: true }
);

const reviewSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userName: String,
    rating: { type: Number, min: 1, max: 5, required: true },
    title: { type: String, maxlength: 100 },
    comment: { type: String, required: true, maxlength: 1500 },
    approved: { type: Boolean, default: true },
  },
  { timestamps: true }
);
reviewSchema.index({ product: 1, user: 1 }, { unique: true });

const newsletterSchema = new mongoose.Schema(
  { email: { type: String, required: true, unique: true, lowercase: true, trim: true } },
  { timestamps: true }
);

const contactSchema = new mongoose.Schema(
  {
    name: String,
    email: String,
    subject: String,
    message: String,
    handled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'store', unique: true },
    storeName: { type: String, default: 'Sana Fashion' },
    email: { type: String, default: 'care@sanafashion.example' },
    phone: { type: String, default: '+92 300 0000000' },
    address: { type: String, default: 'Karachi, Pakistan' },
    announcement: { type: String, default: 'Free standard shipping on orders over PKR 10,000' },
    standardShipping: { type: Number, default: 250 },
    expressShipping: { type: Number, default: 500 },
    freeShippingThreshold: { type: Number, default: 10000 },
    paymentMethods: {
      cod: { type: Boolean, default: true },
      stripe: { type: Boolean, default: true },
      jazzcash: { type: Boolean, default: true },
      easypaisa: { type: Boolean, default: true },
      bank_transfer: { type: Boolean, default: true },
    },
    bankDetails: { type: String, default: 'Bank: Your Bank\nAccount title: Sana Fashion\nIBAN: add in admin settings' },
  },
  { timestamps: true }
);

export const Coupon = mongoose.model('Coupon', couponSchema);
export const Review = mongoose.model('Review', reviewSchema);
export const Newsletter = mongoose.model('Newsletter', newsletterSchema);
export const Contact = mongoose.model('Contact', contactSchema);
export const Setting = mongoose.model('Setting', settingSchema);

export async function getSettings() {
  let s = await Setting.findOne({ key: 'store' });
  if (!s) s = await Setting.create({ key: 'store' });
  return s;
}
