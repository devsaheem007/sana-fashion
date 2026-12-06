import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: String,
  slug: String,
  image: String,
  size: String,
  color: String,
  unitPrice: Number, // price snapshot calculated on the server
  quantity: Number,
});

const paymentEventSchema = new mongoose.Schema({
  at: { type: Date, default: Date.now },
  provider: String,
  status: String,
  reference: String,
  note: String,
});

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    contact: { name: String, email: String, phone: String },
    items: [itemSchema],
    shippingAddress: {
      fullName: String,
      phone: String,
      line1: String,
      line2: String,
      city: String,
      province: String,
      postalCode: String,
    },
    shippingMethod: { type: String, enum: ['standard', 'express'], default: 'standard' },
    subtotal: Number,
    discount: Number,
    shipping: Number,
    total: Number,
    couponCode: String,

    paymentMethod: {
      type: String,
      enum: ['cod', 'stripe', 'jazzcash', 'easypaisa', 'bank_transfer'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'pending', 'paid', 'failed', 'refunded'],
      default: 'unpaid',
    },
    paymentRef: String,
    paymentHistory: [paymentEventSchema],

    status: {
      type: String,
      enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'],
      default: 'pending',
    },
    shippingStatus: {
      type: String,
      enum: ['not_shipped', 'packed', 'in_transit', 'out_for_delivery', 'delivered'],
      default: 'not_shipped',
    },
    trackingNumber: String,
    refundStatus: { type: String, enum: ['none', 'requested', 'approved', 'refunded', 'rejected'], default: 'none' },
    stockRestored: { type: Boolean, default: false },
    timeline: [{ status: String, note: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
