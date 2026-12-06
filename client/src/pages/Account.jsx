import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate, useParams } from 'react-router-dom';
import { Empty, Seo, Spinner } from '../components/ui.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { useAuth, useCart, useToast, useWishlist } from '../context/Providers.jsx';
import { api, dateFmt, errMsg, money } from '../lib/api.js';
import { OrderBody, StatusBadge } from './Orders.jsx';
import { Input } from './Auth.jsx';

export function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: window.location.pathname }} />;
  return children;
}

const TABS = [['/account', 'Overview', true], ['/account/profile', 'Profile'], ['/account/addresses', 'Addresses'], ['/account/orders', 'Orders'], ['/account/wishlist', 'Wishlist']];

export function AccountLayout() {
  const { logout } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  return (
    <div className="container-page py-12">
      <Seo title="My account" />
      <p className="eyebrow">Account</p>
      <h1 className="mt-3 font-serif text-display-md font-semibold">My account</h1>
      <div className="mt-10 grid gap-10 lg:grid-cols-[240px_1fr] lg:gap-16">
        <nav className="flex gap-1 overflow-x-auto border-b border-beige lg:flex-col lg:border-b-0" aria-label="Account">
          {TABS.map(([to, label, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `whitespace-nowrap px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.15em] ${isActive ? 'bg-ink text-ivory' : 'text-charcoal hover:bg-beige'}`}>{label}</NavLink>
          ))}
          <button className="px-4 py-3 text-left text-[12px] font-semibold uppercase tracking-[0.15em] text-charcoal hover:bg-beige" onClick={async () => { await logout(); toast.success('Signed out'); nav('/'); }}>Sign out</button>
        </nav>
        <div><Outlet /></div>
      </div>
    </div>
  );
}

export function Overview() {
  const { user } = useAuth();
  const toast = useToast();
  const wish = useWishlist();
  const [orders, setOrders] = useState(null);
  useEffect(() => { api.get('/orders').then((r) => setOrders(r.data.orders)).catch(() => setOrders([])); }, []);
  const resend = async () => { try { const r = await api.post('/auth/resend-verification'); toast.success(r.data.message); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <div>
      <h2 className="font-serif text-3xl">Hello, {user.name.split(' ')[0]}</h2>
      {!user.emailVerified && <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-ink p-4 text-[14px]"><span>Please verify your email address to secure your account.</span><button className="link-u font-semibold" onClick={resend}>Resend email</button></div>}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[['Orders', orders?.length ?? '–', '/account/orders'], ['Wishlist', wish.ids.length, '/account/wishlist'], ['Addresses', 'Manage', '/account/addresses']].map(([t, v, to]) => (
          <Link key={t} to={to} className="border border-beige bg-paper p-6 hover:border-ink"><p className="eyebrow">{t}</p><p className="mt-2 font-serif text-4xl">{v}</p></Link>
        ))}
      </div>
      <h3 className="mb-4 mt-12 font-serif text-2xl">Recent orders</h3>
      {orders === null ? <Spinner /> : orders.length === 0 ? <p className="text-charcoal/70">No orders yet. <Link to="/shop" className="link-u">Start shopping</Link>.</p> : <OrderTable orders={orders.slice(0, 3)} />}
    </div>
  );
}

function OrderTable({ orders }) {
  return (
    <div className="divide-y divide-beige border-y border-beige">
      {orders.map((o) => (
        <Link key={o._id} to={`/account/orders/${o._id}`} className="flex flex-wrap items-center justify-between gap-3 py-5 hover:bg-beige/40">
          <div><p className="font-semibold text-ink">{o.orderNumber}</p><p className="text-[13px] text-charcoal/70">{dateFmt(o.createdAt)} · {o.items.reduce((s, i) => s + i.quantity, 0)} item(s)</p></div>
          <div className="flex items-center gap-5"><StatusBadge s={o.status} /><b>{money(o.total)}</b></div>
        </Link>
      ))}
    </div>
  );
}

export function OrdersPage() {
  const [orders, setOrders] = useState(null);
  useEffect(() => { api.get('/orders').then((r) => setOrders(r.data.orders)); }, []);
  if (!orders) return <Spinner />;
  return <div><h2 className="mb-6 font-serif text-3xl">Order history</h2>{orders.length ? <OrderTable orders={orders} /> : <Empty title="No orders yet" text="When you place an order it will appear here." cta="Shop now" to="/shop" />}</div>;
}

export function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get(`/orders/${id}`).then((r) => setOrder(r.data.order)).catch((e) => setErr(errMsg(e))); }, [id]);
  if (err) return <Empty title="Order not found" text={err} cta="All orders" to="/account/orders" />;
  if (!order) return <Spinner />;
  return <div><Link to="/account/orders" className="link-u mb-6 inline-block text-[12px] font-semibold uppercase tracking-[0.15em]">← All orders</Link><OrderBody order={order} onChange={setOrder} /></div>;
}

export function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ name: user.name, phone: user.phone || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const save = async (e) => { e.preventDefault(); try { const r = await api.put('/account/profile', f); setUser(r.data.user); toast.success('Profile updated'); } catch (er) { toast.error(errMsg(er)); } };
  const change = async (e) => { e.preventDefault(); try { await api.put('/account/password', pw); setPw({ currentPassword: '', newPassword: '' }); toast.success('Password changed'); } catch (er) { toast.error(errMsg(er)); } };
  return (
    <div className="grid max-w-xl gap-14">
      <form onSubmit={save} className="grid gap-5">
        <h2 className="font-serif text-3xl">Personal information</h2>
        <Input label="Full name" id="n" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
        <div><label className="label">Email</label><input className="field bg-beige/50" value={user.email} disabled /></div>
        <Input label="Phone" id="p" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        <button className="btn btn-dark w-fit">Save changes</button>
      </form>
      <form onSubmit={change} className="grid gap-5 border-t border-beige pt-10">
        <h2 className="font-serif text-3xl">Change password</h2>
        <Input label="Current password" id="cp" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
        <Input label="New password" id="np" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required />
        <button className="btn btn-light w-fit">Update password</button>
      </form>
    </div>
  );
}

const blank = { label: 'Home', fullName: '', phone: '', line1: '', line2: '', city: '', province: '', postalCode: '', isDefault: false };
export function Addresses() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [edit, setEdit] = useState(null);
  useEffect(() => { api.get('/account/addresses').then((r) => setList(r.data.addresses)); }, []);
  const save = async (e) => {
    e.preventDefault();
    try {
      const r = edit._id ? await api.put(`/account/addresses/${edit._id}`, edit) : await api.post('/account/addresses', edit);
      setList(r.data.addresses); setEdit(null); toast.success('Address saved');
    } catch (er) { toast.error(errMsg(er)); }
  };
  const del = async (id) => { if (!window.confirm('Delete this address?')) return; try { const r = await api.delete(`/account/addresses/${id}`); setList(r.data.addresses); } catch (er) { toast.error(errMsg(er)); } };
  if (!list) return <Spinner />;
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.value });
  return (
    <div>
      <div className="mb-6 flex items-center justify-between"><h2 className="font-serif text-3xl">Saved addresses</h2>{!edit && <button className="btn btn-dark btn-sm" onClick={() => setEdit({ ...blank })}>Add address</button>}</div>
      {edit && (
        <form onSubmit={save} className="mb-10 grid gap-4 border border-beige bg-paper p-6 sm:grid-cols-2">
          <Input label="Label (e.g. Home)" id="l" value={edit.label} onChange={set('label')} />
          <Input label="Recipient name *" id="fn" value={edit.fullName} onChange={set('fullName')} required />
          <Input label="Phone *" id="ph" value={edit.phone} onChange={set('phone')} required />
          <Input label="Address *" id="a1" value={edit.line1} onChange={set('line1')} required />
          <Input label="Apartment / suite" id="a2" value={edit.line2 || ''} onChange={set('line2')} />
          <Input label="City *" id="c" value={edit.city} onChange={set('city')} required />
          <Input label="Province" id="pr" value={edit.province || ''} onChange={set('province')} />
          <Input label="Postal code" id="pc" value={edit.postalCode || ''} onChange={set('postalCode')} />
          <label className="flex items-center gap-3 text-[14px] sm:col-span-2"><input type="checkbox" className="h-4 w-4 accent-black" checked={!!edit.isDefault} onChange={(e) => setEdit({ ...edit, isDefault: e.target.checked })} /> Make this my default address</label>
          <div className="flex gap-3 sm:col-span-2"><button className="btn btn-dark">Save address</button><button type="button" className="btn btn-light" onClick={() => setEdit(null)}>Cancel</button></div>
        </form>
      )}
      {list.length === 0 && !edit ? <Empty title="No saved addresses" text="Add one to speed up checkout." /> : (
        <div className="grid gap-4 sm:grid-cols-2">
          {list.map((a) => (
            <div key={a._id} className="border border-beige bg-paper p-5 text-[14px] leading-relaxed">
              <p className="eyebrow mb-2">{a.label}{a.isDefault && ' · Default'}</p>
              <b className="text-ink">{a.fullName}</b><br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city} {a.postalCode}<br />{a.phone}
              <div className="mt-4 flex gap-5"><button className="link-u" onClick={() => setEdit(a)}>Edit</button><button className="link-u text-alert" onClick={() => del(a._id)}>Delete</button></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function WishlistPage() {
  const wish = useWishlist();
  const [items, setItems] = useState(null);
  useEffect(() => { api.get('/wishlist').then((r) => setItems(r.data.items)); }, [wish.ids.length]);
  if (!items) return <Spinner />;
  return (
    <div>
      <h2 className="mb-6 font-serif text-3xl">Wishlist</h2>
      {items.length === 0 ? <Empty title="Nothing saved yet" text="Tap the heart on any product to save it here." cta="Explore the shop" to="/shop" /> : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 xl:grid-cols-3">
          {items.map((p) => (
            <div key={p._id}>
              <ProductCard product={p} />
              <div className="mt-3 flex gap-2">
                <Link to={`/product/${p.slug}`} className="btn btn-dark btn-sm flex-1">Move to bag</Link>
                <button className="btn btn-light btn-sm" onClick={() => wish.toggle(p._id)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
