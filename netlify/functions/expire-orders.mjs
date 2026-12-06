import { connectDB } from '../../server/src/config/db.js';
import { expireUnpaidOrders } from '../../server/src/services/expireUnpaidOrders.js';

export default async function () {
  await connectDB();

  const count = await expireUnpaidOrders();

  console.log(`Order expiry job completed. Cancelled ${count} unpaid orders.`);
}

export const config = {
  schedule: '*/15 * * * *',
};
