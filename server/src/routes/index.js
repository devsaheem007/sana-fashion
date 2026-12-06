import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect, protectAdmin } from '../middleware/index.js';
import * as auth from '../controllers/auth.js';
import * as cat from '../controllers/catalog.js';
import * as acc from '../controllers/account.js';
import * as ord from '../controllers/orders.js';
import * as pay from '../controllers/payments.js';
import * as adm from '../controllers/admin.js';
import { uploader } from '../utils/upload.js';

const r = Router();

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts. Please try again in a few minutes.' } });
const formLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 15, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many requests. Please try again later.' } });

// ---------------- public catalog
r.get('/home', cat.homeData);
r.get('/settings', cat.publicSettings);
r.get('/products', cat.listProducts);
r.get('/products/filters', cat.filterOptions);
r.get('/products/suggest', cat.suggestions);
r.get('/products/by-ids', cat.productsByIds);
r.get('/products/:slug', cat.getProduct);
r.get('/products/:id/reviews', cat.getReviews);
r.post('/newsletter', formLimiter, cat.subscribe);
r.post('/contact', formLimiter, cat.contact);

// ---------------- customer auth
r.post('/auth/register', authLimiter, auth.register);
r.post('/auth/login', authLimiter, auth.login);
r.post('/auth/logout', auth.logout);
r.get('/auth/me', protect, auth.me);
r.get('/auth/verify-email/:token', auth.verifyEmailToken);
r.post('/auth/resend-verification', protect, auth.resendVerification);
r.post('/auth/forgot-password', authLimiter, auth.forgotPassword);
r.post('/auth/reset-password/:token', authLimiter, auth.resetPassword);

// ---------------- customer account (all require login; every query is scoped to req.user)
r.put('/account/profile', protect, acc.updateProfile);
r.put('/account/password', protect, authLimiter, acc.changePassword);
r.get('/account/addresses', protect, acc.getAddresses);
r.post('/account/addresses', protect, acc.addAddress);
r.put('/account/addresses/:id', protect, acc.updateAddress);
r.delete('/account/addresses/:id', protect, acc.deleteAddress);
r.get('/wishlist', protect, acc.getWishlist);
r.get('/wishlist/ids', protect, acc.wishlistIds);
r.post('/wishlist/:productId', protect, acc.toggleWishlist);
r.get('/cart', protect, acc.getCart);
r.post('/cart', protect, acc.addToCart);
r.post('/cart/merge', protect, acc.mergeCart);
r.put('/cart/:lineId', protect, acc.updateCartLine);
r.delete('/cart/:lineId', protect, acc.removeCartLine);
r.post('/products/:id/reviews', protect, cat.addReview);

// ---------------- orders & payments
r.post('/orders/quote', protect, ord.quote);
r.post('/orders', protect, ord.createOrder);
r.get('/orders', protect, ord.myOrders);
r.get('/orders/:id', protect, ord.myOrder);
r.post('/orders/:id/cancel', protect, ord.cancelMyOrder);
r.post('/orders/:id/pay', protect, ord.retryPayment);
r.post('/payments/stripe/verify/:orderId', protect, pay.verifyStripe);
r.post('/payments/jazzcash/callback', pay.jazzcashCallback);
r.all('/payments/easypaisa/callback', pay.easypaisaCallback);

// ---------------- admin (separate cookie, role checked in the database on every request)
r.post('/admin/auth/login', authLimiter, auth.adminLogin);
r.post('/admin/auth/logout', auth.adminLogout);
r.get('/admin/auth/me', protectAdmin, auth.me);

const a = Router();
a.use(protectAdmin);
a.get('/dashboard', adm.dashboard);
a.get('/products', adm.listProducts);
a.get('/products/:id', adm.getProduct);
a.post('/products', adm.createProduct);
a.put('/products/:id', adm.updateProduct);
a.delete('/products/:id', adm.deleteProduct);
a.post('/upload', uploader.array('images', 8), adm.uploadImages);
for (const [path, c] of [['categories', adm.categories], ['brands', adm.brands], ['collections', adm.collections]]) {
  a.get(`/${path}`, c.list);
  a.post(`/${path}`, c.create);
  a.put(`/${path}/:id`, c.update);
  a.delete(`/${path}/:id`, c.remove);
}
a.get('/orders', adm.listOrders);
a.get('/orders/:id', adm.getOrder);
a.put('/orders/:id', adm.updateOrder);
a.get('/customers', adm.listCustomers);
a.get('/customers/:id/orders', adm.customerOrders);
a.put('/customers/:id/status', adm.setCustomerStatus);
a.get('/coupons', adm.listCoupons);
a.post('/coupons', adm.createCoupon);
a.put('/coupons/:id', adm.updateCoupon);
a.delete('/coupons/:id', adm.deleteCoupon);
a.get('/reviews', adm.listReviews);
a.put('/reviews/:id', adm.moderateReview);
a.delete('/reviews/:id', adm.deleteReview);
a.get('/settings', adm.getAdminSettings);
a.put('/settings', adm.updateSettings);
a.put('/profile', adm.updateAdminProfile);
a.get('/subscribers', adm.listSubscribers);
a.get('/messages', adm.listMessages);
r.use('/admin', a);

export default r;
