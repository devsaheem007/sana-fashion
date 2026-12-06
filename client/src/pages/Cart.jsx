import { Link, useNavigate } from 'react-router-dom';
import { Empty, Icon, Seo } from '../components/ui.jsx';
import { useAuth, useCart, useSettings } from '../context/Providers.jsx';
import { img, money } from '../lib/api.js';

export default function Cart() {
  const cart = useCart();
  const { user } = useAuth();
  const s = useSettings();
  const nav = useNavigate();

  if (cart.items.length === 0) return <div className="container-page"><Seo title="Your bag" /><Empty title="Your bag is empty" text="Add a piece you love and it will wait here for you." cta="Start shopping" to="/shop" /></div>;

  const ship = cart.subtotal >= s.freeShippingThreshold ? 0 : s.standardShipping;
  const go = () => (user ? nav('/checkout') : nav('/login', { state: { from: '/checkout' } }));

  return (
    <div className="container-page py-12">
      <Seo title="Your bag" />
      <h1 className="font-serif text-display-md font-semibold">Your bag</h1>
      <div className="mt-10 grid gap-12 lg:grid-cols-[1.6fr_1fr]">
        <ul className="divide-y divide-beige border-y border-beige">
          {cart.items.map((l) => (
            <li key={l._id} className="flex gap-5 py-6">
              <Link to={`/product/${l.product.slug}`}><img src={img(l.product.image)} alt="" className="h-40 w-32 object-cover sm:h-48 sm:w-40" /></Link>
              <div className="flex flex-1 flex-col">
                <div className="flex justify-between gap-4">
                  <div>
                    <Link to={`/product/${l.product.slug}`} className="text-[16px] font-medium text-ink">{l.product.name}</Link>
                    <p className="mt-1 text-[14px] text-charcoal/70">{l.color} · {l.size}</p>
                    {l.stock > 0 && l.stock <= 3 && <p className="mt-1 text-[13px] text-alert">Only {l.stock} left</p>}
                    {l.stock === 0 && <p className="mt-1 text-[13px] text-alert">No longer available. Please remove it.</p>}
                  </div>
                  <b className="text-[15px]">{money(l.unitPrice * l.quantity)}</b>
                </div>
                <div className="mt-auto flex items-center justify-between pt-4">
                  <div className="flex items-center border border-beige">
                    <button className="p-3" aria-label="Decrease quantity" onClick={() => cart.setQty(l, l.quantity - 1)}><Icon name="minus" size={14} /></button>
                    <span className="w-8 text-center">{l.quantity}</span>
                    <button className="p-3" aria-label="Increase quantity" onClick={() => cart.setQty(l, l.quantity + 1)}><Icon name="plus" size={14} /></button>
                  </div>
                  <button className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.15em] text-charcoal/70 hover:text-ink" onClick={() => cart.remove(l)}><Icon name="trash" size={16} /> Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className="h-fit border border-beige bg-paper p-6 sm:p-8">
          <h2 className="font-serif text-2xl">Summary</h2>
          <dl className="mt-6 space-y-3 text-[15px]">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(cart.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Estimated shipping</dt><dd>{ship === 0 ? 'Free' : money(ship)}</dd></div>
            <div className="flex justify-between border-t border-ink pt-4 text-lg font-semibold text-ink"><dt>Estimated total</dt><dd>{money(cart.subtotal + ship)}</dd></div>
          </dl>
          <p className="mt-3 text-[13px] text-charcoal/60">Discount codes and express shipping are applied at checkout. Final prices are confirmed by our server.</p>
          <button className="btn btn-dark mt-6 w-full" onClick={go} disabled={cart.items.some((l) => l.stock === 0)}>Proceed to checkout</button>
          {!user && <p className="mt-3 text-center text-[13px] text-charcoal/70">You will be asked to sign in or create an account.</p>}
          <Link to="/shop" className="link-u mt-5 block text-center text-[12px] font-semibold uppercase tracking-[0.15em]">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}
