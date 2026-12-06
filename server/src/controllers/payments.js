import Order from '../models/Order.js';
import { AppError, wrap } from '../utils/helpers.js';
import { getStripe, verifyJazzcashCallback } from '../services/payments.js';
import { markPaid, markPaymentFailed } from '../services/orders.js';

const clientUrl = () => process.env.CLIENT_URL || 'http://localhost:5173';

// Stripe webhook: signature is verified, then we trust ONLY Stripe's own event.
// (Mounted with express.raw in app.js, before the JSON parser.)
export const stripeWebhook = async (req, res) => {
  let event;
  try {
    event = getStripe().webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook error: ${err.message}`);
  }
  try {
    if (event.type === 'checkout.session.completed') {
      const s = event.data.object;
      const order = await Order.findById(s.metadata?.orderId);
      if (order && s.payment_status === 'paid' && s.amount_total === Math.round(order.total * 100)) {
        await markPaid(order, 'stripe', s.payment_intent || s.id, 'Verified by Stripe webhook');
      }
    }
    res.json({ received: true });
  } catch (err) {
    console.error(err);
    res.status(500).send('Webhook handler failed');
  }
};

// Used when the shopper returns from Stripe: asks Stripe directly (not the browser) whether it was paid.
export const verifyStripe = wrap(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.orderId, user: req.user._id });
  if (!order) throw new AppError('Order not found', 404);
  if (order.paymentMethod !== 'stripe') throw new AppError('Not a card order');
  if (order.paymentStatus !== 'paid' && order.paymentRef) {
    const session = await getStripe().checkout.sessions.retrieve(order.paymentRef);
    if (session.payment_status === 'paid' && session.amount_total === Math.round(order.total * 100)) {
      await markPaid(order, 'stripe', session.payment_intent || session.id, 'Verified with Stripe');
    }
  }
  res.json({ order });
});

// JazzCash posts the customer back here. We only trust it if the secure hash matches.
export const jazzcashCallback = wrap(async (req, res) => {
  const body = req.body || {};
  const orderNo = body.pp_BillReference;
  const order = await Order.findOne({ orderNumber: orderNo });
  if (!order) return res.redirect(`${clientUrl()}/`);
  if (!verifyJazzcashCallback(body)) {
    await markPaymentFailed(order, 'jazzcash', body.pp_TxnRefNo, 'Invalid signature on callback — ignored');
    return res.redirect(`${clientUrl()}/order-confirmation/${order._id}?failed=1`);
  }
  const amountOk = Number(body.pp_Amount) === Math.round(order.total * 100);
  if (body.pp_ResponseCode === '000' && amountOk) {
    await markPaid(order, 'jazzcash', body.pp_TxnRefNo, 'Verified: signature and amount match');
    return res.redirect(`${clientUrl()}/order-confirmation/${order._id}?paid=1`);
  }
  await markPaymentFailed(order, 'jazzcash', body.pp_TxnRefNo, body.pp_ResponseMessage || 'Payment not completed');
  res.redirect(`${clientUrl()}/order-confirmation/${order._id}?failed=1`);
});

// Easypaisa's browser redirect cannot be cryptographically verified here, so we
// record it but leave the order "pending" until an admin confirms it against the
// Easypay merchant portal. This avoids ever marking an unverified payment as paid.
export const easypaisaCallback = wrap(async (req, res) => {
  const q = { ...req.query, ...req.body };
  const order = await Order.findOne({ orderNumber: q.orderRefNum });
  if (!order) return res.redirect(`${clientUrl()}/`);
  order.paymentHistory.push({
    provider: 'easypaisa', status: 'pending', reference: q.transactionId || q.auth_token,
    note: `Customer returned from Easypaisa (status: ${q.status || q.desc || 'unknown'}). Awaiting admin verification.`,
  });
  await order.save();
  res.redirect(`${clientUrl()}/order-confirmation/${order._id}?review=1`);
});
