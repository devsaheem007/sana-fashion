import Order from '../models/Order.js';
import { restoreOrderStock, pushTimeline } from './orders.js';

export async function expireUnpaidOrders() {
  const cutoff = new Date(Date.now() - 3 * 60 * 60 * 1000);

  const stale = await Order.find({
    status: 'pending',
    paymentStatus: { $in: ['pending', 'failed'] },
    paymentMethod: { $in: ['stripe', 'jazzcash', 'easypaisa'] },
    createdAt: { $lt: cutoff },
  }).limit(50);

  for (const order of stale) {
    order.status = 'cancelled';
    pushTimeline(
      order,
      'cancelled',
      'Cancelled automatically: payment was not completed'
    );
    await restoreOrderStock(order);
    await order.save();
  }

  return stale.length;
}
