import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import Order from './models/Order.js';
import { restoreOrderStock, pushTimeline } from './services/orders.js';

// Online/bank orders that are never paid would hold stock forever. Every 15 minutes,
// cancel unpaid ones older than 3 hours and put the stock back.
async function expireUnpaidOrders() {
  try {
    const cutoff = new Date(Date.now() - 3 * 60 * 60 * 1000);
    const stale = await Order.find({
      status: 'pending', paymentStatus: { $in: ['pending', 'failed'] },
      paymentMethod: { $in: ['stripe', 'jazzcash', 'easypaisa'] }, createdAt: { $lt: cutoff },
    }).limit(50);
    for (const o of stale) {
      o.status = 'cancelled';
      pushTimeline(o, 'cancelled', 'Cancelled automatically: payment was not completed');
      await restoreOrderStock(o);
      await o.save();
    }
  } catch (e) { console.error('Expiry job failed:', e.message); }
}

const required = ['MONGO_URI', 'JWT_SECRET'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(', ')}\nCopy server/.env.example to server/.env and fill them in.`);
  process.exit(1);
}
if (process.env.NODE_ENV === 'production' && process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters in production.');
  process.exit(1);
}

const port = process.env.PORT || 5000;
connectDB()
  .then(() => {
    setInterval(expireUnpaidOrders, 15 * 60 * 1000).unref();
    app.listen(port, () => console.log(`Sana Fashion running on http://localhost:${port}`));
  })
  .catch((e) => {
    console.error('Could not start:', e.message);
    process.exit(1);
  });
