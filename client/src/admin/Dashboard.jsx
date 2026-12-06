import { Link } from 'react-router-dom';
import { Seo, Spinner } from '../components/ui.jsx';
import { dateFmt, money } from '../lib/api.js';
import { StatusBadge } from '../pages/Orders.jsx';
import { PageHead, Table, useLoad } from './AdminShell.jsx';

function BarChart({ data, field, label }) {
  const max = Math.max(1, ...data.map((d) => d[field]));
  return (
    <figure>
      <div className="flex h-48 items-end gap-1" role="img" aria-label={label}>
        {data.map((d) => (
          <div key={d._id} className="group relative flex-1" title={`${d._id}: ${field === 'revenue' ? money(d[field]) : d[field]}`}>
            <div className="w-full bg-ink transition-colors group-hover:bg-taupe" style={{ height: `${Math.max(3, (d[field] / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between text-[11px] text-taupe"><span>{data[0]?._id}</span><span>{data[data.length - 1]?._id}</span></figcaption>
    </figure>
  );
}

export default function Dashboard() {
  const [d] = useLoad('/admin/dashboard');
  if (!d) return <Spinner />;
  const cards = [['Total revenue', money(d.revenue)], ['Total orders', d.totalOrders], ['Customers', d.customers], ['Products', d.products], ['Pending orders', d.pending]];
  const totalStatus = d.byStatus.reduce((s, x) => s + x.count, 0) || 1;
  return (
    <div>
      <Seo title="Admin dashboard" />
      <PageHead title="Dashboard" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {cards.map(([t, v]) => <div key={t} className="border border-beige bg-paper p-5"><p className="eyebrow">{t}</p><p className="mt-2 font-serif text-3xl">{v}</p></div>)}
      </div>
      <p className="mt-2 text-[12px] text-charcoal/60">Revenue counts paid orders only (cash on delivery counts once marked paid).</p>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <section className="border border-beige bg-paper p-6"><h2 className="mb-5 font-serif text-2xl">Revenue, last 30 days</h2>{d.daily.length ? <BarChart data={d.daily} field="revenue" label="Daily revenue" /> : <p className="text-charcoal/70">No orders in the last 30 days.</p>}</section>
        <section className="border border-beige bg-paper p-6"><h2 className="mb-5 font-serif text-2xl">Orders, last 30 days</h2>{d.daily.length ? <BarChart data={d.daily} field="orders" label="Daily orders" /> : <p className="text-charcoal/70">No orders in the last 30 days.</p>}</section>
        <section className="border border-beige bg-paper p-6">
          <h2 className="mb-5 font-serif text-2xl">Orders by status</h2>
          <ul className="space-y-3">{d.byStatus.map((s) => (
            <li key={s._id} className="text-[13px]"><div className="mb-1 flex justify-between capitalize"><span>{s._id}</span><b>{s.count}</b></div><div className="h-2 bg-beige"><div className="h-2 bg-ink" style={{ width: `${(s.count / totalStatus) * 100}%` }} /></div></li>
          ))}{d.byStatus.length === 0 && <p className="text-charcoal/70">No orders yet.</p>}</ul>
        </section>
        <section className="border border-beige bg-paper p-6">
          <h2 className="mb-5 font-serif text-2xl">Low stock</h2>
          {d.lowStock.length === 0 ? <p className="text-charcoal/70">All products are well stocked.</p> : (
            <ul className="divide-y divide-beige text-[14px]">{d.lowStock.map((p) => <li key={p._id} className="flex justify-between py-2.5"><Link to={`/admin/products/${p._id}`} className="underline-offset-4 hover:underline">{p.name}</Link><b className={p.totalStock === 0 ? 'text-alert' : ''}>{p.totalStock} left</b></li>)}</ul>
          )}
        </section>
      </div>

      <h2 className="mb-4 mt-12 font-serif text-3xl">Recent orders</h2>
      <Table head={['Order', 'Customer', 'Date', 'Total', 'Payment', 'Status']} empty={d.recent.length ? '' : 'No orders yet.'}>
        {d.recent.map((o) => (
          <tr key={o._id}><td className="px-4 py-3"><Link className="font-semibold underline-offset-4 hover:underline" to={`/admin/orders/${o._id}`}>{o.orderNumber}</Link></td><td className="px-4 py-3">{o.contact?.name}</td><td className="px-4 py-3">{dateFmt(o.createdAt)}</td><td className="px-4 py-3">{money(o.total)}</td><td className="px-4 py-3 capitalize">{o.paymentStatus}</td><td className="px-4 py-3"><StatusBadge s={o.status} /></td></tr>
        ))}
      </Table>
    </div>
  );
}
