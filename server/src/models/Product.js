import mongoose from 'mongoose';

// Each size+color combination is one variant with its own stock count.
const variantSchema = new mongoose.Schema({
  size: { type: String, required: true },
  color: { type: String, required: true },
  colorHex: { type: String, default: '#222222' },
  stock: { type: Number, required: true, min: 0, default: 0 },
  sku: String,
});

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, required: true },
    details: [String],
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, min: 0, default: null },
    images: [{ url: String, publicId: String }],
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    gender: { type: String, enum: ['women', 'men', 'unisex'], default: 'unisex' },
    brand: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand' },
    // NOTE: "collection" is a reserved word in Mongoose, so this field is named collectionRef.
    collectionRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Collection' },
    variants: [variantSchema],
    featured: { type: Boolean, default: false },
    bestSeller: { type: Boolean, default: false },
    published: { type: Boolean, default: true },
    soldCount: { type: Number, default: 0 },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text' });

productSchema.virtual('totalStock').get(function () {
  return (this.variants || []).reduce((s, v) => s + v.stock, 0);
});
productSchema.virtual('finalPrice').get(function () {
  return this.discountPrice && this.discountPrice < this.price ? this.discountPrice : this.price;
});
productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

export default mongoose.model('Product', productSchema);
