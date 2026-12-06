import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Reveal, Seo } from '../components/ui.jsx';
import { useSettings, useToast } from '../context/Providers.jsx';
import { api, errMsg } from '../lib/api.js';

function Page({ eyebrow, title, intro, children }) {
  return (
    <div className="container-page py-16">
      <Seo title={title} description={intro} />
      <div className="max-w-4xl">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-4 font-serif text-display-lg font-semibold">{title}</h1>
        {intro && <p className="mt-6 max-w-2xl text-[18px] leading-relaxed text-charcoal/80">{intro}</p>}
      </div>
      <div className="mt-14 max-w-3xl space-y-10 text-[16px] leading-relaxed text-charcoal/85 [&_h2]:mb-3 [&_h2]:font-serif [&_h2]:text-3xl [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">{children}</div>
    </div>
  );
}

export function About() {
  return (
    <>
      <Seo title="About us" description="The story behind Sana Fashion." />
      <section className="container-page py-16">
        <p className="eyebrow">Our story</p>
        <h1 className="mt-4 max-w-5xl font-serif text-display-lg font-semibold">Clothing that earns its place in your wardrobe.</h1>
      </section>
      <section className="container-page grid items-center gap-12 lg:grid-cols-2">
        <Reveal from="left"><img src="/editorial/about.svg" alt="" className="aspect-[4/5] w-full object-cover" /></Reveal>
        <Reveal from="right" className="space-y-6 text-[17px] leading-relaxed text-charcoal/85">
          <p>Sana Fashion began with a simple frustration: it was hard to find clothes that looked considered, fit well and lasted. So we set out to make them ourselves.</p>
          <p>Each collection starts with fabric. We choose fibres that feel good against the skin, hold their shape and improve with wear. Then we cut patterns that flatter a range of bodies and finish every seam as though it will be looked at closely.</p>
          <p>We would rather release fewer pieces that you wear for years than many that you wear once. Everything we make is designed to work with what you already own.</p>
          <Link to="/shop" className="btn btn-dark mt-4">Shop the collection</Link>
        </Reveal>
      </section>
      <section className="container-page mt-28 grid gap-px bg-beige md:grid-cols-3">
        {[['Considered materials', 'Wool, linen, cotton and leather chosen for how they wear over time.'], ['Honest pricing', 'We show our full price and any reduction. No inflated "was" prices.'], ['Care that answers', 'Real people reply to your messages, usually within one working day.']].map(([t, d]) => (
          <Reveal key={t} className="bg-ivory p-8 md:p-10"><h2 className="font-serif text-3xl font-semibold">{t}</h2><p className="mt-3 text-charcoal/80">{d}</p></Reveal>
        ))}
      </section>
    </>
  );
}

const FAQ = [
  ['How long does delivery take?', 'Standard delivery takes 3–5 working days across Pakistan. Express delivery takes 1–2 working days in major cities.'],
  ['What payment methods do you accept?', 'Cash on delivery, debit and credit cards, JazzCash, Easypaisa and bank transfer. Which ones are available at checkout depends on what the store has enabled.'],
  ['Can I return or exchange an item?', 'Yes. Unworn items with tags can be returned within 7 days of delivery. See our returns policy for the full details.'],
  ['How do I find my size?', 'Every clothing product has a size guide with body measurements. If you are between sizes, we recommend sizing up for a relaxed fit.'],
  ['How can I track my order?', 'Sign in and open Orders in your account. You will see the status and, once shipped, the tracking number.'],
  ['Can I change or cancel my order?', 'You can cancel from your account while the order is pending or confirmed. Once it is being processed, please contact us.'],
  ['Is my payment information safe?', 'Card payments are handled by Stripe. We never see or store your card number. All passwords are stored hashed.'],
];
export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <Page eyebrow="Help" title="Frequently asked questions" intro="Quick answers to the questions we hear most. Cannot find yours? Contact us.">
      <div className="divide-y divide-beige border-y border-beige !space-y-0">
        {FAQ.map(([q, a], i) => (
          <div key={q}>
            <button className="flex w-full items-center justify-between gap-6 py-6 text-left font-serif text-2xl text-ink" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{q}<span className="text-3xl">{open === i ? '−' : '+'}</span></button>
            {open === i && <p className="pb-6 pr-12">{a}</p>}
          </div>
        ))}
      </div>
    </Page>
  );
}

export function Returns() {
  return (
    <Page eyebrow="Help" title="Returns & refunds" intro="If something is not right, we will make it right.">
      <div><h2>7-day returns</h2><p>You can return items within 7 days of delivery if they are unworn, unwashed and have the original tags attached. Sale items follow the same policy.</p></div>
      <div><h2>How to return</h2><ul><li>Contact us with your order number and the item you would like to return.</li><li>We will arrange a pickup or give you the return address.</li><li>Pack the item securely with the tags attached.</li></ul></div>
      <div><h2>Refunds</h2><p>Once we receive and inspect your return, we refund the item price to your original payment method within 7–10 working days. For cash on delivery orders we refund by bank transfer. Shipping fees are not refunded unless the item was faulty or incorrect.</p></div>
      <div><h2>Exchanges</h2><p>Need a different size? Tell us and we will exchange it subject to availability.</p></div>
      <div><h2>Cancellations</h2><p>You can cancel an order from your account while its status is pending or confirmed. If you already paid online, the refund is processed back to your payment method.</p></div>
    </Page>
  );
}

export function Privacy() {
  return (
    <Page eyebrow="Legal" title="Privacy policy" intro="How we collect, use and protect your information.">
      <div><h2>Information we collect</h2><p>Your name, email, phone number, delivery addresses and order history, provided when you create an account or place an order. We also use essential cookies to keep you signed in.</p></div>
      <div><h2>How we use it</h2><ul><li>To process and deliver your orders.</li><li>To send order updates and account emails.</li><li>To send our newsletter, only if you subscribe, and you can unsubscribe at any time.</li></ul></div>
      <div><h2>Payments</h2><p>Card payments are processed by Stripe and mobile-wallet payments by JazzCash or Easypaisa. We do not see or store your full card details.</p></div>
      <div><h2>Your rights</h2><p>You may view and update your details from your account at any time, or contact us to request deletion of your account.</p></div>
      <p className="text-sm text-charcoal/60">This is a template policy. Have it reviewed against your legal obligations before launch.</p>
    </Page>
  );
}

export function Terms() {
  return (
    <Page eyebrow="Legal" title="Terms & conditions" intro="The terms that apply when you shop with Sana Fashion.">
      <div><h2>Orders</h2><p>An order is confirmed once payment is verified (or, for cash on delivery, once we confirm it). We may cancel an order if an item is out of stock or an error in pricing is found, and you will be refunded in full.</p></div>
      <div><h2>Prices</h2><p>All prices are in Pakistani rupees (PKR). Totals are calculated by our system at checkout and include any discounts and shipping.</p></div>
      <div><h2>Delivery</h2><p>Delivery times are estimates. We are not responsible for delays caused by couriers or events outside our control.</p></div>
      <div><h2>Returns</h2><p>Returns are governed by our <Link to="/returns" className="link-u">returns policy</Link>.</p></div>
      <p className="text-sm text-charcoal/60">This is a template. Have it reviewed against your legal obligations before launch.</p>
    </Page>
  );
}

export function Contact() {
  const s = useSettings();
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { const r = await api.post('/contact', f); toast.success(r.data.message); setF({ name: '', email: '', subject: '', message: '' }); }
    catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="container-page py-16">
      <Seo title="Contact" description="Get in touch with Sana Fashion customer care." />
      <p className="eyebrow">Help</p>
      <h1 className="mt-4 font-serif text-display-lg font-semibold">Contact us</h1>
      <div className="mt-14 grid gap-16 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-6 text-[16px]">
          <p className="max-w-sm text-charcoal/80">Questions about an order, sizing or anything else? We reply within one working day.</p>
          <p><span className="eyebrow block">Email</span>{s.email}</p>
          <p><span className="eyebrow block">Phone</span>{s.phone}</p>
          <p><span className="eyebrow block">Studio</span>{s.address}</p>
        </div>
        <form onSubmit={submit} className="grid gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div><label className="label" htmlFor="cn">Name</label><input id="cn" className="field" required value={f.name} onChange={set('name')} /></div>
            <div><label className="label" htmlFor="ce">Email</label><input id="ce" type="email" className="field" required value={f.email} onChange={set('email')} /></div>
          </div>
          <div><label className="label" htmlFor="cs">Subject</label><input id="cs" className="field" value={f.subject} onChange={set('subject')} /></div>
          <div><label className="label" htmlFor="cm">Message</label><textarea id="cm" className="field min-h-[160px]" required minLength={5} value={f.message} onChange={set('message')} /></div>
          <button className="btn btn-dark w-fit" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
        </form>
      </div>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="container-page py-32 text-center">
      <Seo title="Page not found" />
      <p className="eyebrow">Error 404</p>
      <h1 className="mt-4 font-serif text-display-xl font-semibold">Lost?</h1>
      <p className="mx-auto mt-6 max-w-md text-charcoal/75">The page you are looking for has moved or no longer exists.</p>
      <div className="mt-10 flex justify-center gap-3"><Link to="/" className="btn btn-dark">Home</Link><Link to="/shop" className="btn btn-light">Shop</Link></div>
    </div>
  );
}
