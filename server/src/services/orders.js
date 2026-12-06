import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { Coupon } from '../models/Misc.js';

// Atomically take stock. The stock >= qty condition is part of the update itself,
// so two shoppers can never both buy the last item.
export async function reserveStock(items) {
  const done = [];
  for (const it of items) {
    const r = await Product.updateOne(
      { _id: it.product, variants: { $elemMatch: { size: it.size, color: it.color, stock: { $gte: it.quantity } } } },
      { $inc: { 'variants.$.stock': -it.quantity, soldCount: it.quantity } }
    );
    if (r.modifiedCount !== 1) {
      await releaseStock(done); // roll back anything already taken
      return { ok: false, failed: it };
    }
    done.push(it);
  }
  return { ok: true };
}

export async function releaseStock(items) {
  for (const it of items) {
    await Product.updateOne(
      { _id: it.product, variants: { $elemMatch: { size: it.size, color: it.color } } },
      { $inc: { 'variants.$.stock': it.quantity, soldCount: -it.quantity } }
    );
  }
}

export async function restoreOrderStock(order) {
  if (order.stockRestored) return;
  await releaseStock(order.items);
  order.stockRestored = true;
  if (order.couponCode) await Coupon.updateOne({ code: order.couponCode, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
}

export function pushTimeline(order, status, note) {
  order.timeline.push({ status, note });
}

// Called only after the payment provider has been verified server-side.
export async function markPaid(order, provider, reference, note = 'Payment verified') {
  if (order.paymentStatus === 'paid') return order;
  order.paymentStatus = 'paid';
  order.paymentRef = reference || order.paymentRef;
  order.paymentHistory.push({ provider, status: 'paid', reference, note });
  if (order.status === 'pending') {
    order.status = 'confirmed';
    pushTimeline(order, 'confirmed', 'Payment received. Order confirmed.');
  }
  await order.save();
  return order;
}

export async function markPaymentFailed(order, provider, reference, note) {
  if (order.paymentStatus === 'paid') return order;
  order.paymentStatus = 'failed';
  order.paymentHistory.push({ provider, status: 'failed', reference, note });
  await order.save();
  return order;
}

export const findOrderFor = (user, id) => Order.findOne({ _id: id, user: user._id });
