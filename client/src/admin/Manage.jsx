import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Spinner } from '../components/ui.jsx';
import { useToast } from '../context/Providers.jsx';
import { api, dateFmt, errMsg, img, money } from '../lib/api.js';
import { OrderBody, StatusBadge, STATUS_LABEL } from '../pages/Orders.jsx';
import { PageHead, Table, useLoad } from './AdminShell.jsx';

/* ---------- Categories / Brands / Collections (one reusable manager) ---------- */
function Manager({ title, path, fields, hasImage }) {
  const toast = useToast();
  const [items, load] = useLoad(`/admin/${path}`, 'items');
  const [edit, setEdit] = useState(null);
  if (!items) return <Spinner />;
  const save = async (e) => {
    e.preventDefault();
    try {
      if (edit._id) await api.put(`/admin/${path}/${edit._id}`, edit); else await api.post(`/admin/${path}`, edit);
      toast.success('Saved'); setEdit(null); load();
    } catch (er) { toast.error(errMsg(er)); }
  };
  const del = async (it) => { if (!window.confirm(`Delete "${it.name}"?`)) return; try { await api.delete(`/admin/${path}/${it._id}`); toast.success('Deleted'); load(); } catch (er) { toast.error(errMsg(er)); } };
  const upload = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    const fd = new FormData(); fd.append('images', file);
    try { const r = await api.post('/admin/upload', fd); setEdit({ ...edit, image: r.data.images[0] }); } catch (er) { toast.error(errMsg(er)); }
  };
  return (
    <div>
      <PageHead title={title}>{!edit && <button className="btn btn-dark btn-sm" onClick={() => setEdit({ name: '' })}>Add new</button>}</PageHead>
      {edit && (
        <form onSubmit={save} className="mb-8 grid gap-4 border border-beige bg-paper p-6 sm:grid-cols-2">
          <div><label className="label">Name *</label><input className="field" required value={edit.name || ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
          {fields.map(([k, label, type, opts]) => (
            <div key={k}>
              <label className="label">{label}</label>
              {type === 'select' ? <select className="field" value={edit[k] || ''} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })}>{opts.map((o) => <option key={o} value={o}>{o}</option>)}</select>
                : type === 'check' ? <label className="flex items-center gap-2 py-3 text-[14px]"><input type="checkbox" className="h-4 w-4 accent-black" checked={!!edit[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.checked })} /> Yes</label>
                : <input className="field" value={edit[k] || ''} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />}
            </div>
          ))}
          {hasImage && <div className="sm:col-span-2"><label className="label">Image</label>{edit.image?.url && <img src={img(edit.image.url)} alt="" className="mb-2 h-28 object-cover" />}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} /></div>}
          <div className="flex gap-3 sm:col-span-2"><button className="btn btn-dark btn-sm">Save</button><button type="button" className="btn btn-light btn-sm" onClick={() => setEdit(null)}>Cancel</button></div>
        </form>
      )}
      <Table head={['Name', ...(hasImage ? ['Image'] : []), '']} empty={items.length ? '' : 'Nothing here yet.'}>
        {items.map((it) => (
          <tr key={it._id}><td className="px-4 py-3 font-medium text-ink">{it.name}{it.featured && <span className="ml-2 text-[11px] uppercase tracking-wider text-taupe">Featured</span>}</td>
            {hasImage && <td className="px-4 py-3">{it.image?.url ? <img src={img(it.image.url)} alt="" className="h-12 w-10 object-cover" /> : '–'}</td>}
            <td className="px-4 py-3 text-right"><button className="underline underline-offset-4" onClick={() => setEdit(it)}>Edit</button><button className="ml-4 text-alert underline underline-offset-4" onClick={() => del(it)}>Delete</button></td></tr>
        ))}
      </Table>
    </div>
  );
}
export const Categories = () => <Manager title="Categories" path="categories" hasImage fields={[['gender', 'Department', 'select', ['unisex', 'women', 'men']]]} />;
export const Brands = () => <Manager title="Brands" path="brands" fields={[['description', 'Description']]} />;
export const Collections = () => <Manager title="Seasonal collections" path="collections" hasImage fields={[['season', 'Season (e.g. Winter 2026)'], ['description', 'Description'], ['featured', 'Featured on homepage', 'check']]} />;

/* ---------- Orders ---------- */
export function AdminOrders() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [orders] = useLoad(`/admin/orders?status=${status}&search=${encodeURIComponent(search)}`, 'orders');
  return (
    <div>
      <PageHead title="Orders" />
      <div className="mb-4 flex flex-wrap gap-3">
        <input className="field max-w-xs" placeholder="Search order number" aria-label="Search orders" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="field max-w-[200px]" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </div>
      {!orders ? <Spinner /> : (
        <Table head={['Order', 'Customer', 'Date', 'Total', 'Method', 'Payment', 'Status']} empty={orders.length ? '' : 'No orders found.'}>
          {orders.map((o) => (<tr key={o._id}><td className="px-4 py-3"><Link className="font-semibold underline underline-offset-4" to={`/admin/orders/${o._id}`}>{o.orderNumber}</Link></td><td className="px-4 py-3">{o.contact?.name}</td><td className="px-4 py-3">{dateFmt(o.createdAt)}</td><td className="px-4 py-3">{money(o.total)}</td><td className="px-4 py-3">{o.paymentMethod.replace('_', ' ')}</td><td className="px-4 py-3 capitalize">{o.paymentStatus}</td><td className="px-4 py-3"><StatusBadge s={o.status} /></td></tr>))}
        </Table>
      )}
    </div>
  );
}

export function AdminOrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [order, , setOrder] = useLoad(`/admin/orders/${id}`, 'order');
  const [f, setF] = useState({});
  if (!order) return <Spinner />;
  const val = (k) => f[k] ?? order[k] ?? '';
  const update = async (patch) => {
    try { const r = await api.put(`/admin/orders/${id}`, patch); setOrder(r.data.order); setF({}); toast.success('Order updated'); } catch (e) { toast.error(errMsg(e)); }
  };
  const sel = (label, key, opts) => (
    <div><label className="label">{label}</label><select className="field" value={val(key)} onChange={(e) => setF({ ...f, [key]: e.target.value })}>{opts.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}</select></div>
  );
  return (
    <div>
      <Link to="/admin/orders" className="underline underline-offset-4">← All orders</Link>
      <div className="mt-6 grid gap-10 xl:grid-cols-[1.5fr_1fr]">
        <div className="border border-beige bg-paper p-6 sm:p-8">
          <p className="mb-4 text-[14px]">Customer: <b>{order.contact?.name}</b> · {order.contact?.email} · {order.contact?.phone}</p>
          <OrderBody order={order} onChange={setOrder} />
        </div>
        <div className="h-fit space-y-5 border border-beige bg-paper p-6">
          <h2 className="font-serif text-2xl">Manage order</h2>
          {sel('Order status', 'status', ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'])}
          {sel('Shipping status', 'shippingStatus', ['not_shipped', 'packed', 'in_transit', 'out_for_delivery', 'delivered'])}
          {sel('Payment status', 'paymentStatus', ['unpaid', 'pending', 'paid', 'failed', 'refunded'])}
          {sel('Refund status', 'refundStatus', ['none', 'requested', 'approved', 'refunded', 'rejected'])}
          <div><label className="label">Tracking number</label><input className="field" value={val('trackingNumber')} onChange={(e) => setF({ ...f, trackingNumber: e.target.value })} /></div>
          <div><label className="label">Note (added to timeline)</label><input className="field" value={f.note || ''} onChange={(e) => setF({ ...f, note: e.target.value })} /></div>
          <button className="btn btn-dark w-full" onClick={() => update({ ...Object.fromEntries(Object.entries(f).filter(([k, v]) => k === 'note' || k === 'trackingNumber' || v !== order[k])) })}>Save changes</button>
          <p className="text-[12px] text-charcoal/60">Cancelling or refunding returns the stock automatically. Mark COD orders “paid” when the courier hands over the cash. Easypaisa orders stay pending until you verify them in your merchant portal.</p>
          {order.timeline?.length > 0 && <div><p className="eyebrow mb-2">Timeline</p><ul className="space-y-2 text-[13px]">{[...order.timeline].reverse().map((t, i) => <li key={i}><b className="capitalize">{t.status}</b> · {dateFmt(t.at)}{t.note ? ` — ${t.note}` : ''}</li>)}</ul></div>}
        </div>
      </div>
    </div>
  );
}

/* ---------- Customers ---------- */
export function Customers() {
  const toast = useToast();
  const [list, load] = useLoad('/admin/customers', 'customers');
  const [view, setView] = useState(null);
  const toggle = async (c) => {
    const status = c.status === 'active' ? 'suspended' : 'active';
    if (!window.confirm(`${status === 'suspended' ? 'Suspend' : 'Reactivate'} ${c.name}?`)) return;
    try { await api.put(`/admin/customers/${c._id}/status`, { status }); toast.success('Updated'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const orders = async (c) => { const r = await api.get(`/admin/customers/${c._id}/orders`); setView({ c, orders: r.data.orders }); };
  if (!list) return <Spinner />;
  return (
    <div>
      <PageHead title="Customers" />
      <Table head={['Name', 'Email', 'Joined', 'Verified', 'Status', '']} empty={list.length ? '' : 'No customers yet.'}>
        {list.map((c) => (<tr key={c._id}><td className="px-4 py-3 font-medium text-ink">{c.name}</td><td className="px-4 py-3">{c.email}</td><td className="px-4 py-3">{dateFmt(c.createdAt)}</td><td className="px-4 py-3">{c.emailVerified ? 'Yes' : 'No'}</td><td className={`px-4 py-3 capitalize ${c.status === 'suspended' ? 'text-alert' : ''}`}>{c.status}</td><td className="whitespace-nowrap px-4 py-3"><button className="underline underline-offset-4" onClick={() => orders(c)}>Orders</button><button className="ml-4 underline underline-offset-4" onClick={() => toggle(c)}>{c.status === 'active' ? 'Suspend' : 'Reactivate'}</button></td></tr>))}
      </Table>
      {view && (
        <div className="mt-8 border border-beige bg-paper p-6">
          <div className="mb-4 flex justify-between"><h2 className="font-serif text-2xl">{view.c.name}’s orders</h2><button className="underline" onClick={() => setView(null)}>Close</button></div>
          {view.orders.length === 0 ? <p>No orders.</p> : <ul className="divide-y divide-beige">{view.orders.map((o) => <li key={o._id} className="flex justify-between py-2"><Link className="underline" to={`/admin/orders/${o._id}`}>{o.orderNumber}</Link><span>{money(o.total)} · <StatusBadge s={o.status} /></span></li>)}</ul>}
        </div>
      )}
    </div>
  );
}

/* ---------- Coupons ---------- */
export function Coupons() {
  const toast = useToast();
  const [items, load] = useLoad('/admin/coupons', 'items');
  const [f, setF] = useState(null);
  if (!items) return <Spinner />;
  const save = async (e) => {
    e.preventDefault();
    try {
      const body = { ...f, value: Number(f.value), minSubtotal: Number(f.minSubtotal) || 0, usageLimit: Number(f.usageLimit) || 0 };
      if (f._id) await api.put(`/admin/coupons/${f._id}`, body); else await api.post('/admin/coupons', body);
      toast.success('Coupon saved'); setF(null); load();
    } catch (er) { toast.error(errMsg(er)); }
  };
  const del = async (c) => { if (window.confirm(`Delete ${c.code}?`)) { await api.delete(`/admin/coupons/${c._id}`); load(); } };
  const s = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <div>
      <PageHead title="Coupons &amp; promotions">{!f && <button className="btn btn-dark btn-sm" onClick={() => setF({ code: '', type: 'percent', value: 10, minSubtotal: 0, usageLimit: 0, expiresAt: '', campaign: '', active: true })}>New coupon</button>}</PageHead>
      {f && (
        <form onSubmit={save} className="mb-8 grid gap-4 border border-beige bg-paper p-6 sm:grid-cols-3">
          <div><label className="label">Code *</label><input className="field uppercase" required value={f.code} onChange={s('code')} /></div>
          <div><label className="label">Type</label><select className="field" value={f.type} onChange={s('type')}><option value="percent">Percentage</option><option value="fixed">Fixed amount (PKR)</option></select></div>
          <div><label className="label">Value *</label><input className="field" type="number" min="1" required value={f.value} onChange={s('value')} /></div>
          <div><label className="label">Minimum order (PKR)</label><input className="field" type="number" min="0" value={f.minSubtotal} onChange={s('minSubtotal')} /></div>
          <div><label className="label">Usage limit (0 = unlimited)</label><input className="field" type="number" min="0" value={f.usageLimit} onChange={s('usageLimit')} /></div>
          <div><label className="label">Expires</label><input className="field" type="date" value={f.expiresAt ? String(f.expiresAt).slice(0, 10) : ''} onChange={s('expiresAt')} /></div>
          <div className="sm:col-span-2"><label className="label">Campaign name</label><input className="field" value={f.campaign || ''} onChange={s('campaign')} /></div>
          <label className="flex items-center gap-2 pt-7 text-[14px]"><input type="checkbox" className="h-4 w-4 accent-black" checked={!!f.active} onChange={s('active')} /> Active</label>
          <div className="flex gap-3 sm:col-span-3"><button className="btn btn-dark btn-sm">Save</button><button type="button" className="btn btn-light btn-sm" onClick={() => setF(null)}>Cancel</button></div>
        </form>
      )}
      <Table head={['Code', 'Discount', 'Min order', 'Used', 'Expires', 'Active', '']} empty={items.length ? '' : 'No coupons yet.'}>
        {items.map((c) => (<tr key={c._id}><td className="px-4 py-3 font-semibold text-ink">{c.code}<div className="text-[12px] font-normal text-taupe">{c.campaign}</div></td><td className="px-4 py-3">{c.type === 'percent' ? `${c.value}%` : money(c.value)}</td><td className="px-4 py-3">{money(c.minSubtotal)}</td><td className="px-4 py-3">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td><td className="px-4 py-3">{c.expiresAt ? dateFmt(c.expiresAt) : 'Never'}</td><td className="px-4 py-3">{c.active ? 'Yes' : 'No'}</td><td className="whitespace-nowrap px-4 py-3"><button className="underline underline-offset-4" onClick={() => setF(c)}>Edit</button><button className="ml-4 text-alert underline underline-offset-4" onClick={() => del(c)}>Delete</button></td></tr>))}
      </Table>
    </div>
  );
}

/* ---------- Reviews ---------- */
export function AdminReviews() {
  const toast = useToast();
  const [items, load] = useLoad('/admin/reviews', 'reviews');
  if (!items) return <Spinner />;
  const mod = async (r, approved) => { try { await api.put(`/admin/reviews/${r._id}`, { approved }); load(); } catch (e) { toast.error(errMsg(e)); } };
  const del = async (r) => { if (!window.confirm('Remove this review?')) return; try { await api.delete(`/admin/reviews/${r._id}`); toast.success('Review removed'); load(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <div>
      <PageHead title="Reviews" />
      <Table head={['Product', 'Rating', 'Review', 'By', 'Visible', '']} empty={items.length ? '' : 'No reviews yet.'}>
        {items.map((r) => (<tr key={r._id}><td className="px-4 py-3">{r.product?.name || '—'}</td><td className="px-4 py-3">{r.rating} / 5</td><td className="max-w-md px-4 py-3">{r.title && <b className="block">{r.title}</b>}{r.comment}</td><td className="px-4 py-3">{r.userName}<div className="text-[12px] text-taupe">{dateFmt(r.createdAt)}</div></td><td className="px-4 py-3">{r.approved ? 'Yes' : 'Hidden'}</td><td className="whitespace-nowrap px-4 py-3"><button className="underline underline-offset-4" onClick={() => mod(r, !r.approved)}>{r.approved ? 'Hide' : 'Approve'}</button><button className="ml-4 text-alert underline underline-offset-4" onClick={() => del(r)}>Delete</button></td></tr>))}
      </Table>
    </div>
  );
}

/* ---------- Inbox (contact messages + newsletter) ---------- */
export function Inbox() {
  const [msgs] = useLoad('/admin/messages', 'items');
  const [subs] = useLoad('/admin/subscribers', 'items');
  if (!msgs || !subs) return <Spinner />;
  return (
    <div>
      <PageHead title="Inbox" />
      <h2 className="mb-3 font-serif text-2xl">Contact messages</h2>
      <Table head={['From', 'Subject', 'Message', 'Date']} empty={msgs.length ? '' : 'No messages yet.'}>
        {msgs.map((m) => (<tr key={m._id}><td className="px-4 py-3">{m.name}<div className="text-[12px] text-taupe">{m.email}</div></td><td className="px-4 py-3">{m.subject || '—'}</td><td className="max-w-md px-4 py-3">{m.message}</td><td className="px-4 py-3">{dateFmt(m.createdAt)}</td></tr>))}
      </Table>
      <h2 className="mb-3 mt-10 font-serif text-2xl">Newsletter subscribers ({subs.length})</h2>
      <Table head={['Email', 'Subscribed']} empty={subs.length ? '' : 'No subscribers yet.'}>
        {subs.map((s) => <tr key={s._id}><td className="px-4 py-3">{s.email}</td><td className="px-4 py-3">{dateFmt(s.createdAt)}</td></tr>)}
      </Table>
    </div>
  );
}

/* ---------- Settings ---------- */
export function AdminSettings() {
  const toast = useToast();
  const [s, , setS] = useLoad('/admin/settings', 'settings');
  const [p, setP] = useState({ name: '', currentPassword: '', newPassword: '' });
  if (!s) return <Spinner />;
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    try {
      await api.put('/admin/settings', { ...s, standardShipping: Number(s.standardShipping), expressShipping: Number(s.expressShipping), freeShippingThreshold: Number(s.freeShippingThreshold) });
      toast.success('Settings saved');
    } catch (er) { toast.error(errMsg(er)); }
  };
  const saveProfile = async (e) => {
    e.preventDefault();
    try { await api.put('/admin/profile', p); toast.success('Profile updated'); setP({ name: '', currentPassword: '', newPassword: '' }); } catch (er) { toast.error(errMsg(er)); }
  };
  const field = (label, k, type = 'text') => <div><label className="label">{label}</label><input className="field" type={type} value={s[k] ?? ''} onChange={set(k)} /></div>;
  return (
    <div className="max-w-3xl">
      <PageHead title="Settings" />
      <form onSubmit={save} className="grid gap-5 sm:grid-cols-2">
        <h2 className="font-serif text-2xl sm:col-span-2">Store information</h2>
        {field('Store name', 'storeName')}{field('Contact email', 'email', 'email')}{field('Phone', 'phone')}{field('Address', 'address')}
        <div className="sm:col-span-2">{field('Announcement bar text', 'announcement')}</div>
        <h2 className="mt-4 font-serif text-2xl sm:col-span-2">Shipping</h2>
        {field('Standard shipping (PKR)', 'standardShipping', 'number')}{field('Express shipping (PKR)', 'expressShipping', 'number')}{field('Free standard shipping over (PKR, 0 to disable)', 'freeShippingThreshold', 'number')}
        <h2 className="mt-4 font-serif text-2xl sm:col-span-2">Payment methods</h2>
        <div className="grid gap-2 sm:col-span-2">
          {Object.keys(s.paymentMethods).filter((k) => !k.startsWith('$')).map((k) => (
            <label key={k} className="flex items-center gap-3 text-[14px] capitalize"><input type="checkbox" className="h-4 w-4 accent-black" checked={!!s.paymentMethods[k]} onChange={(e) => setS({ ...s, paymentMethods: { ...s.paymentMethods, [k]: e.target.checked } })} /> {k.replace('_', ' ')}</label>
          ))}
          <p className="text-[12px] text-charcoal/60">Card, JazzCash and Easypaisa also need their API keys in the server .env file before they appear at checkout.</p>
        </div>
        <div className="sm:col-span-2"><label className="label">Bank transfer details (shown to customers)</label><textarea className="field min-h-[100px]" value={s.bankDetails || ''} onChange={set('bankDetails')} /></div>
        <button className="btn btn-dark w-fit">Save settings</button>
      </form>
      <form onSubmit={saveProfile} className="mt-14 grid gap-5 border-t border-beige pt-10 sm:grid-cols-2">
        <h2 className="font-serif text-2xl sm:col-span-2">Admin profile</h2>
        <div className="sm:col-span-2"><label className="label">Display name</label><input className="field" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></div>
        <div><label className="label">Current password</label><input className="field" type="password" autoComplete="current-password" value={p.currentPassword} onChange={(e) => setP({ ...p, currentPassword: e.target.value })} /></div>
        <div><label className="label">New password (min 10 chars)</label><input className="field" type="password" autoComplete="new-password" value={p.newPassword} onChange={(e) => setP({ ...p, newPassword: e.target.value })} /></div>
        <button className="btn btn-light w-fit">Update profile</button>
      </form>
    </div>
  );
}
