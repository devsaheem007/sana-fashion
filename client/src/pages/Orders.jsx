import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import Logo from '../components/Brand.jsx';
import { Empty, Seo, Spinner } from '../components/ui.jsx';
import { useCart, useToast } from '../context/Providers.jsx';
import { api, dateFmt, errMsg, img, money } from '../lib/api.js';

export const STATUS_LABEL = { pending: 'Pending', confirmed: 'Confirmed', processing: 'Processing', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled', refunded: 'Refunded' };
const FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export function StatusBadge({ s }) {
  const bad = ['cancelled', 'refunded'].includes(s);
  return <span className={`inline-block border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${bad ? 'border-alert text-alert' : s === 'delivered' ? 'border-ok text-ok' : 'border-ink text-ink'}`}>{STATUS_LABEL[s] || s}</span>;
}

function Tracker({ status }) {
  if (['cancelled', 'refunded'].includes(status)) return <p className="text-sm text-alert">This order was {status}.</p>;
  const idx = FLOW.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-1 text-center">
      {FLOW.map((s, i) => (
        <li key={s}>
          <div className={`h-1.5 ${i <= idx ? 'bg-ink' : 'bg-beige'}`} />
          <p className={`mt-2 text-[10px] font-semibold uppercase tracking-[0.1em] sm:text-[11px] ${i <= idx ? 'text-ink' : 'text-taupe'}`}>{STATUS_LABEL[s]}</p>
        </li>
      ))}
    </ol>
  );
}

export function OrderBody({ order, onChange }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const cancel = async () => {
    if (!window.confirm('Cancel this order?')) return;
    setBusy(true);
    try { const r = await api.post(`/orders/${order._id}/cancel`); onChange(r.data.order); toast.success('Order cancelled'); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const retry = async () => {
    setBusy(true);
    try {
      const r = await api.post(`/orders/${order._id}/pay`);
      const p = r.data.payment;
      if (p.type === 'redirect') window.location.href = p.url;
      else if (p.type === 'form') {
        const f = document.createElement('form'); f.method = 'POST'; f.action = p.action;
        Object.entries(p.fields).forEach(([k, v]) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.appendChild(i); });
        document.body.appendChild(f); f.submit();
      }
    } catch (e) { toast.error(errMsg(e)); setBusy(false); }
  };
  const canCancel = ['pending', 'confirmed'].includes(order.status);
  const canPay = ['stripe', 'jazzcash', 'easypaisa'].includes(order.paymentMethod) && order.paymentStatus !== 'paid' && !['cancelled', 'refunded'].includes(order.status);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="eyebrow">Order</p><h2 className="font-serif text-3xl font-semibold">{order.orderNumber}</h2><p className="text-sm text-charcoal/70">Placed {dateFmt(order.createdAt)}</p></div>
        <StatusBadge s={order.status} />
      </div>
      <div className="mt-8"><Tracker status={order.status} /></div>
      {order.trackingNumber && <p className="mt-5 text-[14px]">Tracking number: <b>{order.trackingNumber}</b> · Shipping: {order.shippingStatus.replace(/_/g, ' ')}</p>}

      <ul className="mt-8 divide-y divide-beige border-y border-beige">
        {order.items.map((it, i) => (
          <li key={i} className="flex gap-4 py-4">
            <img src={img(it.image)} alt="" className="h-24 w-[76px] object-cover" />
            <div className="flex-1 text-[14px]"><Link to={`/product/${it.slug}`} className="font-medium text-ink">{it.name}</Link><p className="text-charcoal/70">{it.color} · {it.size} · Qty {it.quantity}</p></div>
            <p className="text-[14px]">{money(it.unitPrice * it.quantity)}</p>
          </li>
        ))}
      </ul>

      <div className="mt-8 grid gap-8 sm:grid-cols-2">
        <div className="text-[14px] leading-relaxed">
          <p className="eyebrow mb-2">Shipping address</p>
          {order.shippingAddress.fullName}<br />{order.shippingAddress.line1}{order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ''}<br />{order.shippingAddress.city} {order.shippingAddress.postalCode}<br />{order.shippingAddress.phone}
          <p className="eyebrow mb-2 mt-6">Payment</p>
          {order.paymentMethod.replace('_', ' ')} · <b className="capitalize">{order.paymentStatus}</b>
          {order.paymentRef && <><br /><span className="text-charcoal/70">Ref: {order.paymentRef}</span></>}
          {order.refundStatus !== 'none' && <><br />Refund: <b className="capitalize">{order.refundStatus}</b></>}
        </div>
        <dl className="space-y-2 text-[14px]">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between text-ok"><dt>Discount {order.couponCode && `(${order.couponCode})`}</dt><dd>−{money(order.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Shipping</dt><dd>{order.shipping === 0 ? 'Free' : money(order.shipping)}</dd></div>
          <div className="flex justify-between border-t border-ink pt-3 text-lg font-semibold text-ink"><dt>Total</dt><dd>{money(order.total)}</dd></div>
        </dl>
      </div>

      {order.paymentHistory?.length > 0 && (
        <details className="mt-8 border border-beige p-4 text-[13px]">
          <summary className="cursor-pointer font-semibold uppercase tracking-[0.12em]">Payment history</summary>
          <ul className="mt-3 space-y-2">{order.paymentHistory.map((h, i) => <li key={i} className="flex justify-between gap-4"><span>{h.provider} · <b className="capitalize">{h.status}</b>{h.note ? ` — ${h.note}` : ''}</span><span className="shrink-0 text-taupe">{dateFmt(h.at)}</span></li>)}</ul>
        </details>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        {canPay && <button className="btn btn-dark" disabled={busy} onClick={retry}>Pay now</button>}
        {canCancel && <button className="btn btn-light" disabled={busy} onClick={cancel}>Cancel order</button>}
        {order.status === 'delivered' && <Link to={`/product/${order.items[0]?.slug}#reviews`} className="btn btn-light">Review your purchase</Link>}
      </div>
    </div>
  );
}

export function OrderConfirmation() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const { state } = useLocation();
  const cart = useCart();
  const [order, setOrder] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      try {
        // When returning from Stripe, ask the server to verify with Stripe before showing "paid".
        if (sp.get('paid')) await api.post(`/payments/stripe/verify/${id}`).catch(() => {});
        const r = await api.get(`/orders/${id}`);
        setOrder(r.data.order);
        cart.refresh();
      } catch (e) { setErr(errMsg(e)); }
    })();
  }, [id]); // eslint-disable-line

  if (err) return <Empty title="Order not found" text={err} cta="Go home" to="/" />;
  if (!order) return <Spinner />;
  const failed = sp.get('failed') || sp.get('cancelled');
  const paid = order.paymentStatus === 'paid';
  const heading = failed && !paid ? 'Payment not completed' : paid || order.paymentMethod === 'cod' ? 'Thank you for your order' : 'Order received';
  return (
    <div className="min-h-screen bg-ivory">
      <Seo title="Order confirmation" />
      <header className="border-b border-beige"><div className="container-page flex h-[84px] items-center justify-center"><Logo /></div></header>
      <div className="container-page max-w-3xl py-16">
        <p className="eyebrow text-center">Order {order.orderNumber}</p>
        <h1 className="mt-3 text-center font-serif text-display-md font-semibold">{heading}</h1>
        <p className="mx-auto mt-5 max-w-xl text-center text-charcoal/80">
          {failed && !paid ? 'Your payment was not completed and you have not been charged. You can try again below.' :
            order.paymentMethod === 'cod' ? 'Your order is confirmed. Please keep the amount ready for the courier.' :
            paid ? 'Payment verified. We are preparing your order.' :
            order.paymentMethod === 'bank_transfer' ? 'Please transfer the total to the account below and keep your order number as reference. We will confirm once the payment arrives.' :
            sp.get('review') ? 'We have noted your Easypaisa payment. Our team will verify it and confirm your order shortly.' :
            'We are waiting for payment confirmation from the provider.'}
        </p>
        {order.paymentMethod === 'bank_transfer' && state?.payment?.details && <pre className="mx-auto mt-6 max-w-md whitespace-pre-wrap border border-beige bg-paper p-4 font-sans text-[14px]">{state.payment.details}</pre>}
        <div className="mt-12 border border-beige bg-paper p-6 sm:p-10"><OrderBody order={order} onChange={setOrder} /></div>
        <div className="mt-10 flex justify-center gap-3"><Link to="/shop" className="btn btn-dark">Continue shopping</Link><Link to="/account/orders" className="btn btn-light">My orders</Link></div>
      </div>
    </div>
  );
}
