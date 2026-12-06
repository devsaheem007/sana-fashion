import Product from '../models/Product.js';
import { Coupon, getSettings } from '../models/Misc.js';
import { AppError } from '../utils/helpers.js';

// All money is calculated HERE from database prices. The browser only says
// which product / size / color / quantity, never a price.
export async function priceCart(user, { shippingMethod = 'standard', couponCode } = {}) {
  await user.populate('cart.product');
  if (!user.cart.length) throw new AppError('Your cart is empty');

  const items = [];
  let subtotal = 0;
  for (const line of user.cart) {
    const p = line.product;
    if (!p || !p.published) throw new AppError('An item in your cart is no longer available');
    const v = p.variants.find((x) => x.size === line.size && x.color === line.color);
    if (!v) throw new AppError(`${p.name} is no longer available in ${line.size} / ${line.color}`);
    if (v.stock < line.quantity) {
      throw new AppError(v.stock === 0 ? `${p.name} (${line.size}, ${line.color}) is out of stock` : `Only ${v.stock} of ${p.name} (${line.size}, ${line.color}) left`);
    }
    const unitPrice = p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
    subtotal += unitPrice * line.quantity;
    items.push({
      product: p._id, name: p.name, slug: p.slug, image: p.images?.[0]?.url,
      size: line.size, color: line.color, unitPrice, quantity: line.quantity,
    });
  }

  let discount = 0;
  let coupon = null;
  if (couponCode) {
    coupon = await Coupon.findOne({ code: String(couponCode).toUpperCase().trim(), active: true });
    if (!coupon) throw new AppError('This coupon code is not valid');
    if (coupon.expiresAt && coupon.expiresAt < new Date()) throw new AppError('This coupon has expired');
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) throw new AppError('This coupon has reached its usage limit');
    if (subtotal < coupon.minSubtotal) throw new AppError(`This coupon needs a minimum order of PKR ${coupon.minSubtotal.toLocaleString()}`);
    discount = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : Math.min(coupon.value, subtotal);
  }

  const settings = await getSettings();
  const afterDiscount = subtotal - discount;
  let shipping = shippingMethod === 'express' ? settings.expressShipping : settings.standardShipping;
  if (shippingMethod === 'standard' && afterDiscount >= settings.freeShippingThreshold) shipping = 0;

  return { items, subtotal, discount, shipping, total: afterDiscount + shipping, coupon, settings };
}
