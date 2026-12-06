import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, dateFmt, discountPct, errMsg, finalPrice, img, money } from '../lib/api.js';
import { getViewed, trackViewed, useAuth, useCart, useSettings, useToast, useWishlist } from '../context/Providers.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { Empty, Icon, Reveal, Seo, Spinner, Stars } from '../components/ui.jsx';

const SIZE_GUIDE = {
  women: { head: ['Size', 'Bust (in)', 'Waist (in)', 'Hip (in)'], rows: [['XS', '32', '25', '35'], ['S', '34', '27', '37'], ['M', '36', '29', '39'], ['L', '38', '31', '41'], ['XL', '40', '33', '43']] },
  men: { head: ['Size', 'Chest (in)', 'Waist (in)', 'Hip (in)'], rows: [['XS', '34', '28', '35'], ['S', '36', '30', '37'], ['M', '38–40', '32', '39'], ['L', '42', '34', '41'], ['XL', '44', '36', '43']] },
};

function SizeGuide({ gender, onClose }) {
  const g = gender === 'men' ? SIZE_GUIDE.men : SIZE_GUIDE.women;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <button className="absolute inset-0 bg-ink/50" aria-label="Close size guide" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-ivory p-8" role="dialog" aria-label="Size guide">
        <button className="absolute right-4 top-4" onClick={onClose} aria-label="Close"><Icon name="close" size={22} /></button>
        <h2 className="font-serif text-3xl">Size guide</h2>
        <p className="mt-2 text-sm text-charcoal/70">Body measurements in inches. If you are between sizes, size up for a relaxed fit.</p>
        <table className="mt-6 w-full text-left text-sm">
          <thead><tr className="border-b border-ink">{g.head.map((h) => <th key={h} className="py-2 pr-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{g.rows.map((r) => <tr key={r[0]} className="border-b border-beige">{r.map((c, i) => <td key={i} className="py-2.5 pr-3">{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

function Accordion({ title, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-beige">
      <button className="flex w-full items-center justify-between py-5 text-left text-[12px] font-semibold uppercase tracking-[0.18em]" onClick={() => setOpen(!open)} aria-expanded={open}>
        {title}<Icon name={open ? 'minus' : 'plus'} size={16} />
      </button>
      {open && <div className="pb-6 text-[15px] leading-relaxed text-charcoal/80">{children}</div>}
    </div>
  );
}

function Reviews({ product, onChange }) {
  const { user } = useAuth();
  const toast = useToast();
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState({ rating: 5, title: '', comment: '' });
  const [busy, setBusy] = useState(false);
  const load = () => api.get(`/products/${product._id}/reviews`).then((r) => setReviews(r.data.reviews)).catch(() => {});
  useEffect(() => { load(); }, [product._id]); // eslint-disable-line

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await api.post(`/products/${product._id}/reviews`, form); toast.success('Thank you for your review'); setForm({ rating: 5, title: '', comment: '' }); load(); onChange?.(); }
    catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };

  return (
    <section className="container-page mt-28" id="reviews">
      <div className="grid gap-12 lg:grid-cols-[320px_1fr]">
        <div>
          <p className="eyebrow">Reviews</p>
          <h2 className="mt-3 font-serif text-4xl font-semibold">Customer reviews</h2>
          <div className="mt-5 flex items-center gap-3"><span className="font-serif text-5xl">{product.ratingCount ? product.ratingAvg.toFixed(1) : '–'}</span><div><Stars value={product.ratingAvg} /><p className="mt-1 text-[13px] text-charcoal/70">{product.ratingCount} review{product.ratingCount === 1 ? '' : 's'}</p></div></div>
          {user ? (
            <form onSubmit={submit} className="mt-8 grid gap-4 border border-beige p-5">
              <p className="text-[12px] font-semibold uppercase tracking-[0.18em]">Write a review</p>
              <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} onClick={() => setForm({ ...form, rating: n })} aria-label={`${n} star${n > 1 ? 's' : ''}`} aria-checked={form.rating === n} role="radio">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill={form.rating >= n ? '#111' : 'none'} stroke="#111" strokeWidth="1.5"><path d="m12 3 2.8 5.9 6.2.8-4.6 4.3 1.2 6.3L12 17.3 6.4 20.3l1.2-6.3L3 9.7l6.2-.8z" /></svg>
                  </button>
                ))}
              </div>
              <input className="field" placeholder="Title (optional)" maxLength={100} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <textarea className="field min-h-[110px]" required placeholder="Share how it fits and feels" maxLength={1500} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} />
              <button className="btn btn-dark" disabled={busy}>{busy ? 'Sending…' : 'Submit review'}</button>
              <p className="text-xs text-charcoal/60">You can review a product once your order has been delivered.</p>
            </form>
          ) : <p className="mt-8 text-sm text-charcoal/70"><Link to="/login" className="link-u">Sign in</Link> to review products you have purchased.</p>}
        </div>
        <div>
          {reviews.length === 0 ? <p className="py-10 text-charcoal/70">No reviews yet. Be the first to share your thoughts.</p> : (
            <ul className="divide-y divide-beige border-y border-beige">
              {reviews.map((r) => (
                <li key={r._id} className="py-7">
                  <div className="flex items-center justify-between"><Stars value={r.rating} /><span className="text-[13px] text-taupe">{dateFmt(r.createdAt)}</span></div>
                  {r.title && <h3 className="mt-3 text-[16px] font-semibold">{r.title}</h3>}
                  <p className="mt-2 text-[15px] leading-relaxed text-charcoal/85">{r.comment}</p>
                  <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.15em]">{r.userName}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

export default function Product() {
  const { slug } = useParams();
  const nav = useNavigate();
  const cart = useCart();
  const wish = useWishlist();
  const toast = useToast();
  const settings = useSettings();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [active, setActive] = useState(0);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [qty, setQty] = useState(1);
  const [guide, setGuide] = useState(false);
  const [viewed, setViewed] = useState([]);

  const load = () => api.get(`/products/${slug}`).then((r) => {
    setData(r.data);
    const p = r.data.product;
    trackViewed(p._id);
    const first = p.variants.find((v) => v.stock > 0) || p.variants[0];
    setColor((c) => c || first?.color || '');
  }).catch((e) => setErr(errMsg(e)));

  useEffect(() => { setData(null); setErr(''); setActive(0); setSize(''); setColor(''); setQty(1); load(); }, [slug]); // eslint-disable-line
  useEffect(() => {
    if (!data) return;
    const ids = getViewed().filter((id) => id !== data.product._id);
    if (ids.length) api.get('/products/by-ids', { params: { ids: ids.join(',') } }).then((r) => setViewed(ids.map((id) => r.data.items.find((p) => p._id === id)).filter(Boolean).slice(0, 4))).catch(() => {});
  }, [data?.product?._id]); // eslint-disable-line

  const p = data?.product;
  const colors = useMemo(() => (p ? [...new Map(p.variants.map((v) => [v.color, v.colorHex])).entries()] : []), [p]);
  const sizes = useMemo(() => (p ? [...new Set(p.variants.map((v) => v.size))] : []), [p]);
  const variant = p?.variants.find((v) => v.size === size && v.color === color);
  const stockFor = (s) => p.variants.find((v) => v.size === s && v.color === color)?.stock || 0;
  const colorHasStock = (c) => p.variants.some((v) => v.color === c && v.stock > 0);

  if (err) return <Empty title="Product not found" text="This piece may no longer be available." cta="Back to the shop" to="/shop" />;
  if (!p) return <Spinner />;

  const total = p.variants.reduce((s, v) => s + v.stock, 0);
  const pct = discountPct(p);
  const needSize = sizes.length > 1 || sizes[0] !== 'One Size';
  const effSize = needSize ? size : sizes[0];
  const eff = p.variants.find((v) => v.size === effSize && v.color === color);

  const validate = () => {
    if (needSize && !size) { toast.error('Please choose a size'); return false; }
    if (!eff) { toast.error('Please choose a size and color'); return false; }
    if (eff.stock < 1) { toast.error('That combination is sold out'); return false; }
    return true;
  };
  const addToBag = async () => validate() && cart.add(p, effSize, color, qty);
  const buyNow = async () => {
    if (!validate()) return;
    if (!user) { toast.error('Please sign in to check out'); nav('/login', { state: { from: '/checkout' } }); await cart.add(p, effSize, color, qty); return; }
    if (await cart.add(p, effSize, color, qty)) { cart.setOpen(false); nav('/checkout'); }
  };
  const share = async () => {
    const url = window.location.href;
    try { if (navigator.share) await navigator.share({ title: p.name, url }); else { await navigator.clipboard.writeText(url); toast.success('Link copied'); } } catch { /* cancelled */ }
  };

  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description, image: p.images.map((i) => new URL(img(i.url), window.location.origin).href), sku: p.variants[0]?.sku, offers: { '@type': 'Offer', priceCurrency: 'PKR', price: finalPrice(p), availability: total > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' } };

  return (
    <>
      <Seo title={p.name} description={p.description.slice(0, 155)} image={img(p.images[0]?.url)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="container-page pt-6">
        <nav className="text-[12px] text-taupe" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-ink">Home</Link> / <Link to="/shop" className="hover:text-ink">Shop</Link> / <Link to={`/shop?category=${p.category.slug}`} className="hover:text-ink">{p.category.name}</Link>
        </nav>

        <div className="mt-6 grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
          {/* Gallery */}
          <Reveal from="left">
            <div className="grid gap-3 sm:grid-cols-[88px_1fr]">
              <div className="order-2 flex gap-3 overflow-x-auto sm:order-1 sm:flex-col">
                {p.images.map((im, i) => (
                  <button key={i} onClick={() => setActive(i)} aria-label={`View image ${i + 1}`} className={`h-28 w-[88px] shrink-0 overflow-hidden border ${active === i ? 'border-ink' : 'border-transparent'}`}>
                    <img src={img(im.url)} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
              <div className="order-1 overflow-hidden bg-beige sm:order-2"><img src={img(p.images[active]?.url)} alt={p.name} className="aspect-[4/5] w-full object-cover" /></div>
            </div>
          </Reveal>

          {/* Details */}
          <Reveal from="right" className="lg:sticky lg:top-28 lg:self-start">
            <p className="eyebrow">{p.brand?.name || 'Sana Fashion'}</p>
            <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight sm:text-5xl">{p.name}</h1>
            <a href="#reviews" className="mt-4 flex items-center gap-3 text-[13px]"><Stars value={p.ratingAvg} /><span className="text-charcoal/70">{p.ratingCount} review{p.ratingCount === 1 ? '' : 's'}</span></a>
            <p className="mt-5 flex items-baseline gap-3 text-2xl">
              <b className="font-semibold text-ink">{money(finalPrice(p))}</b>
              {pct > 0 && <><span className="text-lg text-taupe line-through">{money(p.price)}</span><span className="bg-ink px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-ivory">Save {pct}%</span></>}
            </p>
            <p className="mt-6 leading-relaxed text-charcoal/85">{p.description}</p>

            <div className="mt-8">
              <p className="label">Color: <span className="font-normal normal-case tracking-normal">{color}</span></p>
              <div className="flex flex-wrap gap-3">
                {colors.map(([name, hex]) => (
                  <button key={name} onClick={() => { setColor(name); setSize(''); }} aria-label={name} aria-pressed={color === name} title={name}
                    className={`relative h-10 w-10 rounded-full border-2 p-0.5 ${color === name ? 'border-ink' : 'border-transparent'}`}>
                    <span className="block h-full w-full rounded-full border border-beige" style={{ background: hex }} />
                    {!colorHasStock(name) && <span className="absolute inset-0 flex items-center justify-center text-taupe"><svg viewBox="0 0 40 40" className="h-full w-full"><path d="M6 34 34 6" stroke="currentColor" strokeWidth="1.5" /></svg></span>}
                  </button>
                ))}
              </div>
            </div>

            {needSize && (
              <div className="mt-7">
                <div className="mb-2 flex items-center justify-between">
                  <p className="label !mb-0">Size</p>
                  {p.category.slug !== 'shoes' && p.category.slug !== 'bags' && p.category.slug !== 'accessories' && <button className="link-u text-[12px]" onClick={() => setGuide(true)}>Size guide</button>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((s) => {
                    const out = stockFor(s) < 1;
                    return <button key={s} onClick={() => !out && setSize(s)} disabled={out} aria-pressed={size === s} className={`min-w-[52px] border px-4 py-3 text-[14px] ${size === s ? 'border-ink bg-ink text-ivory' : out ? 'border-beige text-taupe line-through' : 'border-beige hover:border-ink'}`}>{s}</button>;
                  })}
                </div>
              </div>
            )}

            <p className="mt-5 text-[13px]" aria-live="polite">
              {!eff ? (total > 0 ? 'Select your options' : <b className="text-alert">Sold out</b>) : eff.stock === 0 ? <b className="text-alert">Sold out in this option</b> : eff.stock <= 5 ? <b className="text-alert">Only {eff.stock} left</b> : <span className="text-ok">In stock</span>}
            </p>

            <div className="mt-6 flex items-stretch gap-3">
              <div className="flex items-center border border-beige">
                <button className="px-4 py-3" aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, qty - 1))}><Icon name="minus" size={16} /></button>
                <span className="w-8 text-center" aria-live="polite">{qty}</span>
                <button className="px-4 py-3" aria-label="Increase quantity" onClick={() => setQty(Math.min(eff?.stock || 10, qty + 1))}><Icon name="plus" size={16} /></button>
              </div>
              <button className="btn btn-dark flex-1" onClick={addToBag} disabled={total === 0 || cart.busy}>{total === 0 ? 'Sold out' : 'Add to bag'}</button>
              <button className="flex w-14 items-center justify-center border border-beige hover:border-ink" aria-label={wish.has(p._id) ? 'Remove from wishlist' : 'Add to wishlist'} onClick={() => wish.toggle(p._id, nav)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill={wish.has(p._id) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
              </button>
            </div>
            <button className="btn btn-light mt-3 w-full" onClick={buyNow} disabled={total === 0}>Buy now</button>
            <button className="mt-4 inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.15em]" onClick={share}><Icon name="share" size={16} /> Share</button>

            <div className="mt-8 border-t border-beige">
              <Accordion title="Product details"><ul className="list-disc space-y-1 pl-5">{(p.details?.length ? p.details : ['Designed by Sana Fashion']).map((d) => <li key={d}>{d}</li>)}</ul></Accordion>
              <Accordion title="Shipping information">Standard delivery across Pakistan in 3–5 working days ({settings.standardShipping ? money(settings.standardShipping) : 'flat rate'}, free over {money(settings.freeShippingThreshold)}). Express delivery in 1–2 working days for {money(settings.expressShipping)}.</Accordion>
              <Accordion title="Returns &amp; refunds">Return unworn items with tags within 7 days of delivery for an exchange or refund. See our <Link to="/returns" className="link-u">full return policy</Link>.</Accordion>
            </div>
          </Reveal>
        </div>
      </div>

      <Reviews product={p} onChange={load} />

      {data.related.length > 0 && (
        <section className="container-page mt-28">
          <h2 className="mb-8 font-serif text-4xl font-semibold">You may also like</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">{data.related.map((r, i) => <Reveal key={r._id} delay={i * 80}><ProductCard product={r} /></Reveal>)}</div>
        </section>
      )}
      {viewed.length > 0 && (
        <section className="container-page mt-24">
          <h2 className="mb-8 font-serif text-4xl font-semibold">Recently viewed</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">{viewed.map((r) => <ProductCard key={r._id} product={r} />)}</div>
        </section>
      )}
      {guide && <SizeGuide gender={p.gender} onClose={() => setGuide(false)} />}
    </>
  );
}
