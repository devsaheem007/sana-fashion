import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../components/Brand.jsx';
import { Icon, Seo, Spinner } from '../components/ui.jsx';
import { useAuth, useCart, useSettings, useToast } from '../context/Providers.jsx';
import { api, errMsg, img, money } from '../lib/api.js';

const STEPS = ['Information', 'Address', 'Shipping', 'Payment', 'Review'];
const PAY = {
  cod: ['Cash on Delivery', 'Pay in cash when your order arrives.'],
  stripe: ['Debit / Credit card', 'Secure card payment, processed by Stripe.'],
  jazzcash: ['JazzCash', 'Pay with your JazzCash mobile account.'],
  easypaisa: ['Easypaisa', 'Pay with your Easypaisa account.'],
  bank_transfer: ['Bank transfer', 'Transfer to our account. Your order ships once we confirm the payment.'],
};

export default function Checkout() {
  const { user } = useAuth();
  const cart = useCart();
  const settings = useSettings();
  const toast = useToast();
  const nav = useNavigate();
  const formRef = useRef();

  const [step, setStep] = useState(0);
  const [contact, setContact] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '' });
  const [addresses, setAddresses] = useState([]);
  const [addrId, setAddrId] = useState('new');
  const [addr, setAddr] = useState({ fullName: user?.name || '', phone: user?.phone || '', line1: '', line2: '', city: '', province: '', postalCode: '' });
  const [saveAddr, setSaveAddr] = useState(true);
  const [shippingMethod, setShippingMethod] = useState('standard');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [coupon, setCoupon] = useState('');
  const [applied, setApplied] = useState('');
  const [quote, setQuote] = useState(null);
  const [placing, setPlacing] = useState(false);
  const [post, setPost] = useState(null); // provider form to auto-submit

  useEffect(() => { api.get('/account/addresses').then((r) => { setAddresses(r.data.addresses); const d = r.data.addresses.find((a) => a.isDefault) || r.data.addresses[0]; if (d) { setAddrId(d._id); setAddr(d); } }).catch(() => {}); }, []);

  const loadQuote = async (code = applied) => {
    try {
      const r = await api.post('/orders/quote', { shippingMethod, couponCode: code || undefined });
      setQuote(r.data);
      return true;
    } catch (e) {
      toast.error(errMsg(e));
      if (code) { setApplied(''); }
      return false;
    }
  };
  useEffect(() => { if (cart.items.length) loadQuote(); }, [shippingMethod, applied, cart.items.length]); // eslint-disable-line

  useEffect(() => { if (post && formRef.current) formRef.current.submit(); }, [post]);

  const enabled = Object.entries(settings.paymentMethods || {}).filter(([, v]) => v).map(([k]) => k);
  useEffect(() => { if (!paymentMethod && enabled.length) setPaymentMethod(enabled.includes('cod') ? 'cod' : enabled[0]); }, [enabled.join(',')]); // eslint-disable-line

  if (cart.items.length === 0 && !post) {
    return (
      <div className="container-page py-32 text-center">
        <Logo className="mb-10" />
        <h1 className="font-serif text-4xl">Your bag is empty</h1>
        <Link to="/shop" className="btn btn-dark mt-8">Continue shopping</Link>
      </div>
    );
  }

  const next = () => {
    if (step === 0) {
      if (!contact.name.trim() || !/^\S+@\S+\.\S+$/.test(contact.email) || contact.phone.trim().length < 7) return toast.error('Please enter your name, a valid email and a phone number');
    }
    if (step === 1) {
      if (!addr.fullName || !addr.phone || !addr.line1 || !addr.city) return toast.error('Please complete the address fields marked required');
    }
    if (step === 3 && !paymentMethod) return toast.error('Please choose a payment method');
    setStep(step + 1);
  };

  const applyCoupon = async () => {
    if (!coupon.trim()) return;
    if (await loadQuote(coupon.trim())) { setApplied(coupon.trim().toUpperCase()); toast.success('Coupon applied'); }
  };

  const place = async () => {
    setPlacing(true);
    try {
      if (saveAddr && addrId === 'new') await api.post('/account/addresses', { ...addr, label: 'Home' }).catch(() => {});
      const { _id, isDefault, label, ...shippingAddress } = addr;
      const r = await api.post('/orders', { contact, shippingAddress, shippingMethod, paymentMethod, couponCode: applied || undefined });
      await cart.refresh();
      const { order, payment } = r.data;
      if (payment?.type === 'redirect') { window.location.href = payment.url; return; }
      if (payment?.type === 'form') { setPost(payment); return; }
      nav(`/order-confirmation/${order._id}`, { state: { payment } });
    } catch (e) {
      toast.error(errMsg(e));
      await cart.refresh();
    } finally { setPlacing(false); }
  };

  const Summary = (
    <aside className="border border-beige bg-paper p-6 lg:sticky lg:top-8">
      <h2 className="font-serif text-2xl">Order summary</h2>
      <ul className="mt-5 divide-y divide-beige">
        {cart.items.map((l) => (
          <li key={l._id} className="flex gap-4 py-4">
            <div className="relative"><img src={img(l.product.image)} alt="" className="h-20 w-16 object-cover" /><span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center bg-ink text-[11px] text-ivory">{l.quantity}</span></div>
            <div className="flex-1 text-[14px]"><p className="font-medium text-ink">{l.product.name}</p><p className="text-charcoal/70">{l.color} · {l.size}</p></div>
            <p className="text-[14px]">{money(l.unitPrice * l.quantity)}</p>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex gap-2 border-t border-beige pt-5">
        <input className="field !py-3" placeholder="Discount code" value={coupon} onChange={(e) => setCoupon(e.target.value)} aria-label="Discount code" />
        <button className="btn btn-light btn-sm" onClick={applyCoupon}>Apply</button>
      </div>
      {applied && <p className="mt-2 text-[13px] text-ok">Code {applied} applied. <button className="link-u" onClick={() => { setApplied(''); setCoupon(''); }}>Remove</button></p>}
      {quote ? (
        <dl className="mt-5 space-y-2 border-t border-beige pt-5 text-[14px]">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(quote.subtotal)}</dd></div>
          {quote.discount > 0 && <div className="flex justify-between text-ok"><dt>Discount</dt><dd>−{money(quote.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Shipping ({shippingMethod})</dt><dd>{quote.shipping === 0 ? 'Free' : money(quote.shipping)}</dd></div>
          <div className="flex justify-between border-t border-ink pt-3 text-lg font-semibold text-ink"><dt>Total</dt><dd>{money(quote.total)}</dd></div>
        </dl>
      ) : <Spinner />}
    </aside>
  );

  const Nav = ({ last }) => (
    <div className="mt-10 flex items-center justify-between">
      {step > 0 ? <button className="link-u text-[12px] font-semibold uppercase tracking-[0.15em]" onClick={() => setStep(step - 1)}>← Back</button> : <Link to="/cart" className="link-u text-[12px] font-semibold uppercase tracking-[0.15em]">← Return to bag</Link>}
      {!last && <button className="btn btn-dark" onClick={next}>Continue</button>}
    </div>
  );

  const Field = ({ label, k, obj, set, req, type = 'text', span }) => (
    <div className={span ? 'sm:col-span-2' : ''}>
      <label className="label" htmlFor={`f-${k}`}>{label}{req && ' *'}</label>
      <input id={`f-${k}`} type={type} className="field" value={obj[k] || ''} onChange={(e) => set({ ...obj, [k]: e.target.value })} />
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory">
      <Seo title="Checkout" />
      <header className="border-b border-beige"><div className="container-page flex h-[84px] items-center justify-between"><Logo /><p className="flex items-center gap-2 text-[12px] uppercase tracking-[0.15em] text-charcoal/70"><Icon name="check" size={14} /> Secure checkout</p></div></header>

      <div className="container-page py-10">
        <ol className="mb-10 flex flex-wrap gap-x-6 gap-y-2 text-[12px] font-semibold uppercase tracking-[0.15em]" aria-label="Checkout steps">
          {STEPS.map((s, i) => (
            <li key={s} className={i === step ? 'text-ink' : i < step ? 'text-charcoal' : 'text-taupe'}>
              {i < step ? <button onClick={() => setStep(i)} className="underline underline-offset-4">{i + 1}. {s}</button> : <span>{i + 1}. {s}</span>}
            </li>
          ))}
        </ol>

        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div>
            {step === 0 && (
              <section>
                <h1 className="font-serif text-4xl font-semibold">Your information</h1>
                <p className="mt-2 text-charcoal/70">We use this to send order updates.</p>
                <div className="mt-8 grid gap-5 sm:grid-cols-2">
                  <Field label="Full name" k="name" obj={contact} set={setContact} req span />
                  <Field label="Email" k="email" type="email" obj={contact} set={setContact} req />
                  <Field label="Phone" k="phone" type="tel" obj={contact} set={setContact} req />
                </div>
                <Nav />
              </section>
            )}

            {step === 1 && (
              <section>
                <h1 className="font-serif text-4xl font-semibold">Shipping address</h1>
                {addresses.length > 0 && (
                  <div className="mt-6 grid gap-3">
                    {addresses.map((a) => (
                      <label key={a._id} className={`flex cursor-pointer gap-4 border p-4 ${addrId === a._id ? 'border-ink' : 'border-beige'}`}>
                        <input type="radio" name="addr" className="mt-1 accent-black" checked={addrId === a._id} onChange={() => { setAddrId(a._id); setAddr(a); }} />
                        <span className="text-[14px]"><b>{a.fullName}</b> · {a.phone}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}</span>
                      </label>
                    ))}
                    <label className={`flex cursor-pointer gap-4 border p-4 ${addrId === 'new' ? 'border-ink' : 'border-beige'}`}>
                      <input type="radio" name="addr" className="mt-1 accent-black" checked={addrId === 'new'} onChange={() => { setAddrId('new'); setAddr({ fullName: contact.name, phone: contact.phone, line1: '', line2: '', city: '', province: '', postalCode: '' }); }} />
                      <span className="text-[14px] font-medium">Use a new address</span>
                    </label>
                  </div>
                )}
                {addrId === 'new' && (
                  <div className="mt-8 grid gap-5 sm:grid-cols-2">
                    <Field label="Recipient name" k="fullName" obj={addr} set={setAddr} req />
                    <Field label="Phone" k="phone" type="tel" obj={addr} set={setAddr} req />
                    <Field label="Address" k="line1" obj={addr} set={setAddr} req span />
                    <Field label="Apartment, suite (optional)" k="line2" obj={addr} set={setAddr} span />
                    <Field label="City" k="city" obj={addr} set={setAddr} req />
                    <Field label="Province" k="province" obj={addr} set={setAddr} />
                    <Field label="Postal code" k="postalCode" obj={addr} set={setAddr} />
                    <label className="flex items-center gap-3 text-[14px] sm:col-span-2"><input type="checkbox" className="h-4 w-4 accent-black" checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} /> Save this address to my account</label>
                  </div>
                )}
                <Nav />
              </section>
            )}

            {step === 2 && (
              <section>
                <h1 className="font-serif text-4xl font-semibold">Shipping method</h1>
                <div className="mt-8 grid gap-3">
                  {[['standard', 'Standard delivery', '3–5 working days', settings.standardShipping], ['express', 'Express delivery', '1–2 working days', settings.expressShipping]].map(([k, t, d, price]) => (
                    <label key={k} className={`flex cursor-pointer items-center gap-4 border p-5 ${shippingMethod === k ? 'border-ink' : 'border-beige'}`}>
                      <input type="radio" name="ship" className="accent-black" checked={shippingMethod === k} onChange={() => setShippingMethod(k)} />
                      <span className="flex-1"><b className="block text-ink">{t}</b><span className="text-[14px] text-charcoal/70">{d}</span></span>
                      <b>{k === 'standard' && quote && quote.subtotal - quote.discount >= settings.freeShippingThreshold ? 'Free' : money(price)}</b>
                    </label>
                  ))}
                </div>
                <Nav />
              </section>
            )}

            {step === 3 && (
              <section>
                <h1 className="font-serif text-4xl font-semibold">Payment method</h1>
                <div className="mt-8 grid gap-3">
                  {enabled.map((k) => (
                    <label key={k} className={`flex cursor-pointer items-start gap-4 border p-5 ${paymentMethod === k ? 'border-ink' : 'border-beige'}`}>
                      <input type="radio" name="pay" className="mt-1 accent-black" checked={paymentMethod === k} onChange={() => setPaymentMethod(k)} />
                      <span><b className="block text-ink">{PAY[k][0]}</b><span className="text-[14px] text-charcoal/70">{PAY[k][1]}</span></span>
                    </label>
                  ))}
                  {enabled.length === 0 && <p className="text-alert">No payment methods are available right now. Please contact us.</p>}
                </div>
                {paymentMethod === 'bank_transfer' && settings.bankDetails && <pre className="mt-5 whitespace-pre-wrap border border-beige bg-paper p-4 font-sans text-[14px]">{settings.bankDetails}</pre>}
                <Nav />
              </section>
            )}

            {step === 4 && (
              <section>
                <h1 className="font-serif text-4xl font-semibold">Review your order</h1>
                <div className="mt-8 divide-y divide-beige border-y border-beige text-[14px]">
                  {[
                    ['Contact', `${contact.name} · ${contact.email} · ${contact.phone}`, 0],
                    ['Ship to', `${addr.fullName}, ${addr.line1}${addr.line2 ? ', ' + addr.line2 : ''}, ${addr.city}${addr.postalCode ? ' ' + addr.postalCode : ''}`, 1],
                    ['Shipping', shippingMethod === 'express' ? 'Express (1–2 working days)' : 'Standard (3–5 working days)', 2],
                    ['Payment', PAY[paymentMethod]?.[0], 3],
                  ].map(([k, v, s]) => (
                    <div key={k} className="flex items-start justify-between gap-4 py-4"><div><p className="eyebrow">{k}</p><p className="mt-1 text-ink">{v}</p></div><button className="link-u text-[12px]" onClick={() => setStep(s)}>Change</button></div>
                  ))}
                </div>
                {quote && <p className="mt-6 text-[15px]">You will be charged <b>{money(quote.total)}</b>{paymentMethod === 'cod' ? ' in cash on delivery.' : '.'}</p>}
                <p className="mt-3 text-[13px] text-charcoal/70">By placing your order you agree to our <Link className="link-u" to="/terms" target="_blank">Terms</Link> and <Link className="link-u" to="/returns" target="_blank">Return policy</Link>.</p>
                <div className="mt-8"><button className="btn btn-dark w-full py-5 sm:w-auto" disabled={placing || !quote} onClick={place}>{placing ? 'Placing order…' : paymentMethod === 'cod' ? 'Place order' : 'Place order & pay'}</button></div>
                <Nav last />
              </section>
            )}
          </div>
          {Summary}
        </div>
      </div>

      {/* Hidden form that hands the shopper to JazzCash / Easypaisa. All values were built and signed on the server. */}
      {post && (
        <form ref={formRef} method="POST" action={post.action} className="hidden">
          {Object.entries(post.fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        </form>
      )}
      {post && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ivory"><div className="text-center"><Spinner /><p className="font-serif text-2xl">Taking you to the payment page…</p></div></div>}
    </div>
  );
}
