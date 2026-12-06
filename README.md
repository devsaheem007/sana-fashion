# Sana Fashion

Full-stack fashion e-commerce platform: React + Vite + Tailwind storefront, Node/Express/MongoDB API, customer accounts, cart and checkout, COD / Stripe / JazzCash / Easypaisa / bank transfer, and a separate admin panel.

```
sana-fashion/
├── client/   React + Vite + Tailwind (storefront, account, checkout, admin UI)
└── server/   Express + Mongoose API (auth, catalog, orders, payments, admin)
```

## 1. What you need installed
- Node.js 18 or newer
- MongoDB: either local (https://www.mongodb.com/try/download/community) or a free MongoDB Atlas cluster (copy its connection string)

## 2. First-time setup
```bash
npm run install:all                 # installs server + client packages
cp server/.env.example server/.env  # then open server/.env and fill it in
```
In `server/.env` you must set:
- `MONGO_URI` – your MongoDB address
- `JWT_SECRET` – a long random string (command to generate one is in the file)
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` – the login for your admin panel (choose your own, 10+ characters)

Then create the admin account and sample products:
```bash
npm run images   # generates placeholder product artwork into client/public (already included)
npm run seed     # creates the admin, 11 categories, 22 products, 2 coupons
```
`npm run seed -- --fresh` wipes the catalog and rebuilds it. It never deletes orders or customers.

## 3. Run it (development)
Open two terminals:
```bash
npm run dev:server   # API on http://localhost:5000
npm run dev:client   # site on http://localhost:5173
```
- Store: http://localhost:5173
- Admin: http://localhost:5173/admin/login (use the ADMIN_EMAIL / ADMIN_PASSWORD from your .env)

Emails (verification, password reset, order receipt) print in the server terminal until you add SMTP details.

Sample coupons: `WELCOME10` (10% off over PKR 3,000) and `SANA500` (PKR 500 off over PKR 5,000).

## 4. Adding real products and photos
Admin → Products → Add product. Upload photos there. By default photos are saved in `server/uploads`; add your Cloudinary keys in `.env` to store them on Cloudinary instead. The artwork currently shown is generated placeholder art: replace it with real photography before launch.

## 5. Payments
Only methods that are both **enabled in Admin → Settings** and **configured in .env** appear at checkout. Cash on delivery and bank transfer need no keys.

| Method | What to do |
|---|---|
| Stripe (cards) | Add `STRIPE_SECRET_KEY` (test key `sk_test_...`). For webhooks add `STRIPE_WEBHOOK_SECRET`, and point a Stripe webhook to `<SERVER_URL>/api/payments/stripe/webhook` (event `checkout.session.completed`). Without the webhook, the order page still verifies directly with Stripe when the customer returns. |
| JazzCash | Add sandbox `JAZZCASH_MERCHANT_ID`, `JAZZCASH_PASSWORD`, `JAZZCASH_INTEGRITY_SALT`. Set `SERVER_URL` to a public address (use a tunnel like ngrok in development) because JazzCash redirects the customer back to it. |
| Easypaisa | Add `EASYPAISA_STORE_ID`, `EASYPAISA_HASH_KEY`. Return trips are recorded but the order stays **pending** until an admin verifies it in the Easypay portal and marks it paid. |

**Important:** the JazzCash and Easypaisa code follows their published sandbox formats but could not be tested against the real sandboxes while building. Test each in your sandbox account and compare with the provider's current documentation before taking real money. Nothing is ever marked paid unless the provider's response is verified on the server (Stripe via Stripe's API, JazzCash by signature and amount).

## 6. Going live
```bash
npm run build                      # builds client/dist
NODE_ENV=production npm start      # one server serves both the site and the API
```
Set in the production `.env`: `NODE_ENV=production`, `CLIENT_URL` and `SERVER_URL` to your real https domain, a strong `JWT_SECRET` (32+ chars), and live provider keys. Use HTTPS. Because the site and API share one domain, login cookies work without extra configuration.

## 7. Security built in
- Passwords hashed with bcrypt; JWT stored in HTTP-only cookies (customer and admin use separate cookies)
- Admin role checked in the database on every admin request, not only hidden in the UI
- Prices, discounts, shipping and totals are always calculated on the server from database prices
- Stock is reserved atomically so the last item cannot be sold twice; cancelling restores stock
- Customers can only read or change their own orders, addresses and cart
- Rate limiting, Helmet headers, CORS, NoSQL-injection sanitising, validated image uploads
- No secret key is ever sent to the browser

## 8. Known limits and next steps
- Product photography is placeholder artwork; upload real images.
- Legal pages (privacy, terms, returns) are templates; have them reviewed.
- Refunds are recorded in the admin panel; the money itself must be returned through your payment provider's dashboard.
- Automatic tests are not included.
