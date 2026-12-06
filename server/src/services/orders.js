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

  const session = await Order.startSession();

  try {
    await session.withTransaction(async () => {
      const claimed = await Order.findOneAndUpdate(
        { _id: order._id, stockRestored: { $ne: true } },
        { $set: { stockRestored: true } },
        { new: true, session }
      );

      if (!claimed) return;

      for (const item of claimed.items) {
        const result = await Product.updateOne(
          {
            _id: item.product,
            variants: {
              $elemMatch: {
                size: item.size,
                color: item.color
              }
            }
          },
          {
            $inc: {
              'variants.$.stock': item.quantity,
              soldCount: -item.quantity
            }
          },
          { session }
        );

        if (result.matchedCount !== 1) {
          throw new Error(
            `Could not restore stock for product ${item.product}, size ${item.size}, color ${item.color}`
          );
        }
      }

      if (claimed.couponCode) {
        await Coupon.updateOne(
          { code: claimed.couponCode, usedCount: { $gt: 0 } },
          { $inc: { usedCount: -1 } },
          { session }
        );
      }
    });

    const updated = await Order.findById(order._id);
    order.stockRestored = Boolean(updated?.stockRestored);
  } finally {
    await session.endSession();
  }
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
