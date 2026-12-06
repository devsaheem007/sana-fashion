import validator from 'validator';
import Order from '../models/Order.js';
import { Coupon } from '../models/Misc.js';
import { AppError, wrap, orderNumber } from '../utils/helpers.js';
import { priceCart } from '../services/pricing.js';
import { reserveStock, restoreOrderStock, pushTimeline } from '../services/orders.js';
import { providerAvailability, createStripeSession, buildJazzcashForm, buildEasypaisaForm } from '../services/payments.js';
import { orderEmail } from '../utils/mailer.js';

export const quote = wrap(async (req, res) => {
  const { shippingMethod, couponCode } = req.body;
  const p = await priceCart(req.user, { shippingMethod, couponCode });
  res.json({ subtotal: p.subtotal, discount: p.discount, shipping: p.shipping, total: p.total, couponCode: p.coupon?.code || null });
});

export const createOrder = wrap(async (req, res) => {
  const { contact, shippingAddress, shippingMethod = 'standard', paymentMethod, couponCode } = req.body;

  // ---- validate input
  if (!contact?.name || !validator.isEmail(String(contact?.email || '')) || !contact?.phone) {
    throw new AppError('Please complete your contact details');
  }
  const a = shippingAddress || {};
  if (!a.fullName || !a.phone || !a.line1 || !a.city) throw new AppError('Please complete your shipping address');
  if (!['standard', 'express'].includes(shippingMethod)) throw new AppError('Invalid shipping method');

  const priced = await priceCart(req.user, { shippingMethod, couponCode });
  const { settings } = priced;

  // ---- payment method must be enabled by admin AND configured on the server
  const avail = providerAvailability();
  if (!['cod', 'stripe', 'jazzcash', 'easypaisa', 'bank_transfer'].includes(paymentMethod)) throw new AppError('Choose a payment method');
  if (!settings.paymentMethods[paymentMethod]) throw new AppError('This payment method is currently unavailable');
  if (['stripe', 'jazzcash', 'easypaisa'].includes(paymentMethod) && !avail[paymentMethod]) {
    throw new AppError('This payment method is not set up yet. Please choose another.', 503);
  }

  // ---- take stock first (atomic); if anything fails nothing is created
  const reserved = await reserveStock(priced.items);
  if (!reserved.ok) throw new AppError(`${reserved.failed.name} just sold out in your size or color. Please review your cart.`, 409);

  let order;
  try {
    const isCod = paymentMethod === 'cod';
    order = await Order.create({
      orderNumber: orderNumber(),
      user: req.user._id,
      contact: { name: contact.name, email: contact.email.toLowerCase(), phone: contact.phone },
      items: priced.items,
      shippingAddress: a,
      shippingMethod,
      subtotal: priced.subtotal,
      discount: priced.discount,
      shipping: priced.shipping,
      total: priced.total,
      couponCode: priced.coupon?.code,
      paymentMethod,
      paymentStatus: isCod ? 'unpaid' : 'pending',
      // COD is confirmed immediately; online/bank orders wait for verified payment
      status: isCod ? 'confirmed' : 'pending',
      timeline: [{ status: isCod ? 'confirmed' : 'pending', note: isCod ? 'Order placed (Cash on Delivery)' : 'Order created, awaiting payment' }],
      paymentHistory: [{ provider: paymentMethod, status: isCod ? 'unpaid' : 'pending', note: isCod ? 'Pay on delivery' : 'Payment initiated' }],
    });
    if (priced.coupon) await Coupon.updateOne({ _id: priced.coupon._id }, { $inc: { usedCount: 1 } });
  } catch (err) {
    const { releaseStock } = await import('../services/orders.js');
    await releaseStock(priced.items);
    throw err;
  }

  // ---- clear cart
  req.user.cart = [];
  await req.user.save();

  // ---- start provider payment (server builds everything; secrets never leave the server)
  let payment = null;
  try {
    if (paymentMethod === 'stripe') {
      const session = await createStripeSession(order);
      order.paymentRef = session.id;
      await order.save();
      payment = { type: 'redirect', url: session.url };
    } else if (paymentMethod === 'jazzcash') {
      payment = { type: 'form', ...buildJazzcashForm(order) };
    } else if (paymentMethod === 'easypaisa') {
      payment = { type: 'form', ...buildEasypaisaForm(order) };
    } else if (paymentMethod === 'bank_transfer') {
      payment = { type: 'bank', details: settings.bankDetails };
    }
  } catch (err) {
    console.error('Payment start failed:', err.message);
    payment = { type: 'error', message: 'We could not start the payment. You can retry from your order page.' };
  }

  orderEmail(order.contact.email, order);
  res.status(201).json({ order, payment });
});

export const myOrders = wrap(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort('-createdAt');
  res.json({ orders });
});

export const myOrder = wrap(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id }); // ownership enforced in the query
  if (!order) throw new AppError('Order not found', 404);
  res.json({ order });
});

// Retry the online payment for an order that is still unpaid.
export const retryPayment = wrap(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new AppError('Order not found', 404);
  if (order.paymentStatus === 'paid' || ['cancelled', 'refunded'].includes(order.status)) throw new AppError('This order cannot be paid');
  let payment;
  if (order.paymentMethod === 'stripe') {
    const s = await createStripeSession(order);
    order.paymentRef = s.id;
    await order.save();
    payment = { type: 'redirect', url: s.url };
  } else if (order.paymentMethod === 'jazzcash') payment = { type: 'form', ...buildJazzcashForm(order) };
  else if (order.paymentMethod === 'easypaisa') payment = { type: 'form', ...buildEasypaisaForm(order) };
  else throw new AppError('Nothing to retry for this payment method');
  res.json({ payment });
});

export const cancelMyOrder = wrap(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new AppError('Order not found', 404);
  if (!['pending', 'confirmed'].includes(order.status)) {
    throw new AppError('This order has already been processed and can no longer be cancelled. Please contact us.');
  }
  order.status = 'cancelled';
  pushTimeline(order, 'cancelled', 'Cancelled by customer');
  await restoreOrderStock(order);
  if (order.paymentStatus === 'paid') order.refundStatus = 'requested';
  await order.save();
  res.json({ order });
});
