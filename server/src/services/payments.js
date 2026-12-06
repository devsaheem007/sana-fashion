import crypto from 'crypto';
import Stripe from 'stripe';
import { AppError } from '../utils/helpers.js';

const clientUrl = () => process.env.CLIENT_URL || 'http://localhost:5173';
const serverUrl = () => process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`;

// Which providers have credentials configured. Unconfigured ones are never
// offered at checkout, so the shop can never "pretend" a payment worked.
export function providerAvailability() {
  return {
    stripe: !!process.env.STRIPE_SECRET_KEY,
    jazzcash: !!(process.env.JAZZCASH_MERCHANT_ID && process.env.JAZZCASH_PASSWORD && process.env.JAZZCASH_INTEGRITY_SALT),
    easypaisa: !!(process.env.EASYPAISA_STORE_ID && process.env.EASYPAISA_HASH_KEY),
  };
}

// ------------------------------------------------------------------ Stripe
let stripe;
export const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) throw new AppError('Card payments are not configured', 503);
  if (!stripe) stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  return stripe;
};

export async function createStripeSession(order) {
  const session = await getStripe().checkout.sessions.create({
    mode: 'payment',
    client_reference_id: String(order._id),
    customer_email: order.contact.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'pkr',
          unit_amount: Math.round(order.total * 100), // total comes from our database, never the browser
          product_data: { name: `Sana Fashion order ${order.orderNumber}` },
        },
      },
    ],
    metadata: { orderId: String(order._id) },
    success_url: `${clientUrl()}/order-confirmation/${order._id}?paid=1`,
    cancel_url: `${clientUrl()}/order-confirmation/${order._id}?cancelled=1`,
  });
  return session;
}

// ---------------------------------------------------------------- JazzCash
// Hosted-checkout (HTTP POST redirect). Fields and hashing follow JazzCash's
// sandbox integration guide: HMAC-SHA256 over "<salt>&<values sorted by key>".
// Always test against YOUR sandbox merchant account and compare with the
// current JazzCash docs before going live.
const pkTime = (d) => {
  const p = new Date(d.getTime() + 5 * 3600 * 1000);
  return p.toISOString().replace(/[-:T]/g, '').slice(0, 14);
};
export function jazzcashSign(fields) {
  const keys = Object.keys(fields).filter((k) => k.startsWith('pp_') && k !== 'pp_SecureHash' && fields[k] !== '' && fields[k] != null).sort();
  const str = [process.env.JAZZCASH_INTEGRITY_SALT, ...keys.map((k) => fields[k])].join('&');
  return crypto.createHmac('sha256', process.env.JAZZCASH_INTEGRITY_SALT).update(str).digest('hex').toUpperCase();
}
export function buildJazzcashForm(order) {
  const now = new Date();
  const fields = {
    pp_Version: '1.1',
    pp_TxnType: 'MWALLET',
    pp_Language: 'EN',
    pp_MerchantID: process.env.JAZZCASH_MERCHANT_ID,
    pp_Password: process.env.JAZZCASH_PASSWORD,
    pp_TxnRefNo: `T${order.orderNumber.replace(/-/g, '')}`,
    pp_Amount: String(Math.round(order.total * 100)),
    pp_TxnCurrency: 'PKR',
    pp_TxnDateTime: pkTime(now),
    pp_BillReference: order.orderNumber,
    pp_Description: `Sana Fashion order ${order.orderNumber}`,
    pp_TxnExpiryDateTime: pkTime(new Date(now.getTime() + 3600 * 1000)),
    pp_ReturnURL: `${serverUrl()}/api/payments/jazzcash/callback`,
  };
  fields.pp_SecureHash = jazzcashSign(fields);
  return { action: process.env.JAZZCASH_POST_URL, fields };
}
export function verifyJazzcashCallback(body) {
  if (!body?.pp_SecureHash) return false;
  const expected = jazzcashSign(body);
  const given = String(body.pp_SecureHash).toUpperCase();
  return expected.length === given.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(given));
}

// --------------------------------------------------------------- Easypaisa
// Easypay hosted checkout: parameters are joined as key=value&..., encrypted
// with AES-128-ECB using the store hash key, and sent as merchantHashedReq.
// Verify against your Easypay sandbox store before going live.
export function buildEasypaisaForm(order) {
  const exp = new Date(Date.now() + 3600 * 1000);
  const expiry = `${exp.getFullYear()}${String(exp.getMonth() + 1).padStart(2, '0')}${String(exp.getDate()).padStart(2, '0')} ${String(exp.getHours()).padStart(2, '0')}${String(exp.getMinutes()).padStart(2, '0')}${String(exp.getSeconds()).padStart(2, '0')}`;
  const params = {
    amount: order.total.toFixed(1),
    autoRedirect: '1',
    expiryDate: expiry,
    orderRefNum: order.orderNumber,
    paymentMethod: 'InitialRequest',
    postBackURL: `${serverUrl()}/api/payments/easypaisa/callback`,
    storeId: process.env.EASYPAISA_STORE_ID,
  };
  const str = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&');
  const key = Buffer.from(process.env.EASYPAISA_HASH_KEY.padEnd(16, '0').slice(0, 16));
  const cipher = crypto.createCipheriv('aes-128-ecb', key, null);
  const merchantHashedReq = Buffer.concat([cipher.update(str, 'utf8'), cipher.final()]).toString('base64');
  return {
    action: process.env.EASYPAISA_POST_URL,
    fields: { ...params, merchantHashedReq },
  };
}
