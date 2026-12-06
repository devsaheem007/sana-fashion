import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import routes from './routes/index.js';
import { stripeWebhook } from './controllers/payments.js';
import { notFound, errorHandler } from './middleware/index.js';
import { UPLOAD_DIR } from './utils/upload.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));

// Stripe needs the raw body to verify its signature, so this goes BEFORE express.json.
app.post('/api/payments/stripe/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false })); // JazzCash/Easypaisa post forms back
app.use(cookieParser());
app.use(mongoSanitize()); // strips $ and . operators from input to stop NoSQL injection
app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff') }));
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', routes);

// Production: serve the built React app from this same server, so the site, the API
// and the login cookies all share one domain (no CORS or cross-site cookie problems).
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(dist)) {
  app.use(express.static(dist, { maxAge: '1h', index: false }));
  app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

export default app;
