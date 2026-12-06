import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Logo from './Brand.jsx';
import { Icon } from './ui.jsx';
import { useAuth, useCart, useSettings, useToast, useWishlist } from '../context/Providers.jsx';
import { api, errMsg, img, money } from '../lib/api.js';

const NAV = [
  { label: 'New In', to: '/shop?sort=newest' },
  { label: 'Women', to: '/shop?gender=women' },
  { label: 'Men', to: '/shop?gender=men' },
  { label: 'Accessories', to: '/shop?category=bags,accessories,shoes' },
  { label: 'Winter Edit', to: '/shop?collection=winter-edit-2026' },
];

function AnnouncementBar() {
  const s = useSettings();
  const text = s.announcement || 'Free standard shipping on orders over PKR 10,000';
  return (
    <div className="overflow-hidden bg-ink py-2.5 text-ivory">
      <div className="container-page hidden text-center text-[11px] font-medium uppercase tracking-[0.22em] sm:block">{text}</div>
      <div className="sm:hidden">
        <div className="marquee flex w-max whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.22em]">
          {[0, 1].map((k) => <span key={k} className="px-10">{text} &nbsp;—&nbsp; {text}</span>)}
        </div>
      </div>
    </div>
  );
}

function SearchOverlay({ onClose }) {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [sugg, setSugg] = useState({ products: [], categories: [] });
  const input = useRef();
  useEffect(() => { input.current?.focus(); document.body.classList.add('no-scroll'); return () => document.body.classList.remove('no-scroll'); }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      if (q.trim().length < 2) return setSugg({ products: [], categories: [] });
      api.get('/products/suggest', { params: { q } }).then((r) => setSugg(r.data)).catch(() => {});
    }, 220);
    return () => clearTimeout(t);
  }, [q]);
  const go = (e) => { e.preventDefault(); if (q.trim()) { nav(`/shop?search=${encodeURIComponent(q.trim())}`); onClose(); } };

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-ivory">
      <div className="container-page py-6">
        <div className="flex items-center justify-between">
          <Logo size="sm" />
          <button onClick={onClose} aria-label="Close search" className="p-2"><Icon name="close" size={26} /></button>
        </div>
        <form onSubmit={go} className="mx-auto mt-16 max-w-4xl">
          <label htmlFor="site-search" className="eyebrow">Search the collection</label>
          <div className="mt-3 flex items-end gap-4 border-b-2 border-ink pb-3">
            <input id="site-search" ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Dresses, trousers, bags…" className="w-full bg-transparent font-serif text-4xl outline-none placeholder:text-taupe sm:text-6xl" autoComplete="off" />
            <button className="shrink-0 p-2" aria-label="Search"><Icon name="arrow" size={32} /></button>
          </div>
        </form>
        <div className="mx-auto mt-10 max-w-4xl pb-20">
          {sugg.categories.length > 0 && (
            <div className="mb-8">
              <p className="eyebrow mb-3">Categories</p>
              <div className="flex flex-wrap gap-3">
                {sugg.categories.map((c) => (
                  <Link key={c._id} to={`/shop?category=${c.slug}`} onClick={onClose} className="border border-ink px-4 py-2 text-sm hover:bg-ink hover:text-ivory">{c.name}</Link>
                ))}
              </div>
            </div>
          )}
          {sugg.products.length > 0 && (
            <>
              <p className="eyebrow mb-3">Products</p>
              <ul className="divide-y divide-beige border-y border-beige">
                {sugg.products.map((p) => (
                  <li key={p._id}>
                    <Link to={`/product/${p.slug}`} onClick={onClose} className="flex items-center gap-4 py-3 hover:bg-beige/40">
                      <img src={img(p.images?.[0]?.url)} alt="" className="h-16 w-12 object-cover" />
                      <span className="flex-1 text-[15px] font-medium text-ink">{p.name}</span>
                      <span className="text-sm">{money(p.discountPrice || p.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          {q.trim().length >= 2 && !sugg.products.length && !sugg.categories.length && (
            <p className="text-charcoal/70">No quick matches for “{q}”. Press Enter to search the full shop.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function CartDrawer() {
  const cart = useCart();
  const s = useSettings();
  const nav = useNavigate();
  useEffect(() => { document.body.classList.toggle('no-scroll', cart.open); return () => document.body.classList.remove('no-scroll'); }, [cart.open]);
  if (!cart.open) return null;
  const remaining = Math.max(0, (s.freeShippingThreshold || 0) - cart.subtotal);
  return (
    <div className="fixed inset-0 z-[70]">
      <button className="absolute inset-0 bg-ink/50" aria-label="Close bag" onClick={() => cart.setOpen(false)} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col bg-ivory">
        <div className="flex items-center justify-between border-b border-beige px-6 py-5">
          <h2 className="font-serif text-2xl">Your Bag ({cart.count})</h2>
          <button onClick={() => cart.setOpen(false)} aria-label="Close bag"><Icon name="close" size={24} /></button>
        </div>
        {cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <p className="font-serif text-3xl">Your bag is empty</p>
            <p className="mt-2 text-charcoal/70">Discover the latest pieces.</p>
            <Link to="/shop" onClick={() => cart.setOpen(false)} className="btn btn-dark mt-8">Shop now</Link>
          </div>
        ) : (
          <>
            {s.freeShippingThreshold > 0 && (
              <div className="border-b border-beige px-6 py-3 text-[13px]">
                {remaining > 0 ? <>Add <b>{money(remaining)}</b> more for free shipping</> : <b>You qualify for free standard shipping</b>}
                <div className="mt-2 h-1 bg-beige"><div className="h-1 bg-ink" style={{ width: `${Math.min(100, (cart.subtotal / s.freeShippingThreshold) * 100)}%` }} /></div>
              </div>
            )}
            <ul className="flex-1 divide-y divide-beige overflow-y-auto px-6">
              {cart.items.map((l) => (
                <li key={l._id} className="flex gap-4 py-5">
                  <img src={img(l.product.image)} alt="" className="h-28 w-[88px] object-cover" />
                  <div className="flex flex-1 flex-col">
                    <Link to={`/product/${l.product.slug}`} onClick={() => cart.setOpen(false)} className="text-[15px] font-medium text-ink">{l.product.name}</Link>
                    <p className="mt-1 text-[13px] text-charcoal/70">{l.color} · {l.size}</p>
                    <div className="mt-auto flex items-center justify-between">
                      <div className="flex items-center border border-beige">
                        <button className="p-2" aria-label="Decrease" onClick={() => cart.setQty(l, l.quantity - 1)}><Icon name="minus" size={14} /></button>
                        <span className="w-7 text-center text-sm">{l.quantity}</span>
                        <button className="p-2" aria-label="Increase" onClick={() => cart.setQty(l, l.quantity + 1)}><Icon name="plus" size={14} /></button>
                      </div>
                      <span className="text-[14px] font-semibold">{money(l.unitPrice * l.quantity)}</span>
                    </div>
                  </div>
                  <button aria-label="Remove" className="self-start text-taupe hover:text-ink" onClick={() => cart.remove(l)}><Icon name="close" size={16} /></button>
                </li>
              ))}
            </ul>
            <div className="border-t border-beige px-6 py-5">
              <div className="flex justify-between text-[15px]"><span>Subtotal</span><b>{money(cart.subtotal)}</b></div>
              <p className="mt-1 text-xs text-charcoal/60">Shipping and discounts are calculated at checkout.</p>
              <button onClick={() => { cart.setOpen(false); nav('/checkout'); }} className="btn btn-dark mt-4 w-full">Checkout</button>
              <button onClick={() => { cart.setOpen(false); nav('/cart'); }} className="btn btn-light mt-2 w-full">View bag</button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

function Header() {
  const { user, logout } = useAuth();
  const cart = useCart();
  const wish = useWishlist();
  const toast = useToast();
  const nav = useNavigate();
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const [stuck, setStuck] = useState(false);
  const loc = useLocation();

  useEffect(() => { setMobile(false); }, [loc.pathname, loc.search]);
  useEffect(() => { const f = () => setStuck(window.scrollY > 8); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  useEffect(() => { document.body.classList.toggle('no-scroll', mobile); return () => document.body.classList.remove('no-scroll'); }, [mobile]);

  const signOut = async () => { await logout(); toast.success('Signed out'); nav('/'); };
  const link = 'text-[12px] font-semibold uppercase tracking-[0.18em] text-ink transition-colors hover:text-taupe';

  return (
    <>
      <header className={`sticky top-0 z-50 bg-ivory transition-colors ${stuck ? 'border-b border-beige' : 'border-b border-transparent'}`}>
        <div className="container-page grid h-[78px] grid-cols-[1fr_auto_1fr] items-center">
          <nav className="hidden items-center gap-8 lg:flex" aria-label="Primary">
            {NAV.map((n) => <Link key={n.label} to={n.to} className={link}>{n.label}</Link>)}
          </nav>
          <button className="justify-self-start p-2 lg:hidden" aria-label="Open menu" onClick={() => setMobile(true)}><Icon name="menu" size={26} /></button>

          <Logo size="md" />

          <div className="flex items-center justify-end gap-1 sm:gap-3">
            <button className="p-2" aria-label="Search" onClick={() => setSearch(true)}><Icon name="search" /></button>
            <Link to={user ? '/account' : '/login'} className="hidden p-2 sm:block" aria-label="Account"><Icon name="user" /></Link>
            <Link to="/account/wishlist" className="relative hidden p-2 sm:block" aria-label="Wishlist">
              <Icon name="heart" />
              {wish.ids.length > 0 && <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center bg-ink px-1 text-[10px] text-ivory">{wish.ids.length}</span>}
            </Link>
            <button className="relative p-2" aria-label="Open bag" onClick={() => cart.setOpen(true)}>
              <Icon name="bag" />
              {cart.count > 0 && <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center bg-ink px-1 text-[10px] text-ivory">{cart.count}</span>}
            </button>
          </div>
        </div>
      </header>

      {mobile && (
        <div className="fixed inset-0 z-[75] flex flex-col overflow-y-auto bg-ivory">
          <div className="container-page flex h-[78px] shrink-0 items-center justify-between">
            <Logo size="sm" />
            <button onClick={() => setMobile(false)} aria-label="Close menu" className="p-2"><Icon name="close" size={26} /></button>
          </div>
          <nav className="container-page flex flex-1 flex-col py-6" aria-label="Mobile">
            {NAV.map((n) => (
              <Link key={n.label} to={n.to} className="border-b border-beige py-5 font-serif text-4xl text-ink">{n.label}</Link>
            ))}
            <div className="mt-8 grid gap-4 text-[13px] font-semibold uppercase tracking-[0.18em]">
              {user ? (
                <>
                  <Link to="/account">My account</Link>
                  <Link to="/account/orders">My orders</Link>
                  <Link to="/account/wishlist">Wishlist ({wish.ids.length})</Link>
                  <button onClick={signOut} className="text-left">Sign out</button>
                </>
              ) : (
                <>
                  <Link to="/login">Sign in</Link>
                  <Link to="/register">Create account</Link>
                </>
              )}
              <Link to="/contact">Contact</Link>
              <Link to="/admin/login">Staff login</Link>
            </div>
          </nav>
        </div>
      )}
      {search && <SearchOverlay onClose={() => setSearch(false)} />}
    </>
  );
}

function Newsletter() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { const r = await api.post('/newsletter', { email }); toast.success(r.data.message); setEmail(''); }
    catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="flex w-full max-w-md border-b border-ivory/50 focus-within:border-ivory">
      <label htmlFor="foot-news" className="sr-only">Email address</label>
      <input id="foot-news" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address" className="w-full bg-transparent py-4 text-[15px] text-ivory outline-none placeholder:text-taupe" />
      <button disabled={busy} className="py-4 pl-4 text-[12px] font-semibold uppercase tracking-[0.18em] text-ivory disabled:opacity-50">{busy ? '…' : 'Join'}</button>
    </form>
  );
}

function Footer() {
  const s = useSettings();
  const col = 'grid content-start gap-3 text-[14px] text-ivory/75';
  const h = 'mb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-taupe';
  return (
    <footer className="mt-32 bg-ink text-ivory">
      <div className="container-page grid gap-16 py-20 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo tone="light" size="lg" />
          <p className="mt-8 max-w-sm text-[15px] leading-relaxed text-ivory/75">Considered clothing, made to be worn. Subscribe for first access to new collections.</p>
          <div className="mt-6"><Newsletter /></div>
        </div>
        <nav className={col} aria-label="Shop"><p className={h}>Shop</p>
          <Link to="/shop?sort=newest">New In</Link><Link to="/shop?gender=women">Women</Link><Link to="/shop?gender=men">Men</Link><Link to="/shop?category=bags,accessories,shoes">Accessories</Link>
        </nav>
        <nav className={col} aria-label="Help"><p className={h}>Help</p>
          <Link to="/contact">Contact us</Link><Link to="/faq">FAQ</Link><Link to="/returns">Returns &amp; refunds</Link><Link to="/account/orders">Track an order</Link>
        </nav>
        <nav className={col} aria-label="Company"><p className={h}>Company</p>
          <Link to="/about">About us</Link><Link to="/privacy">Privacy policy</Link><Link to="/terms">Terms &amp; conditions</Link>
          <Link to="/admin/login">Staff login</Link>
          <p className="mt-4 text-ivory/60">{s.address}<br />{s.email}<br />{s.phone}</p>
        </nav>
      </div>
      <div className="border-t border-ivory/15">
        <div className="container-page flex flex-col items-start justify-between gap-3 py-6 text-[12px] text-ivory/60 sm:flex-row">
          <p>© {new Date().getFullYear()} Sana Fashion. All rights reserved.</p>
          <p>Cash on delivery · Cards · JazzCash · Easypaisa · Bank transfer</p>
        </div>
      </div>
    </footer>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);
  return (
    <>
      <AnnouncementBar />
      <Header />
      <main><Outlet /></main>
      <Footer />
      <CartDrawer />
    </>
  );
}

// Minimal layout for checkout / auth: logo only, no distractions.
export function FocusLayout() {
  return (
    <>
      <Outlet />
      <CartDrawer />
    </>
  );
}
