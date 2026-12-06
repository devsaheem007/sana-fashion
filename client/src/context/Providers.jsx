import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, errMsg } from '../lib/api.js';

/* ------------------------------------------------------------------ Toasts */
const ToastCtx = createContext();
export const useToast = () => useContext(ToastCtx);

function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const id = useRef(0);
  const push = useCallback((message, type = 'ok') => {
    const k = ++id.current;
    setItems((s) => [...s, { k, message, type }]);
    setTimeout(() => setItems((s) => s.filter((t) => t.k !== k)), 4200);
  }, []);
  const value = useMemo(() => ({ success: (m) => push(m, 'ok'), error: (m) => push(m, 'err') }), [push]);
  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[100] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {items.map((t) => (
          <div key={t.k} className={`pointer-events-auto flex max-w-md items-start gap-3 border px-5 py-4 text-sm ${t.type === 'ok' ? 'border-ink bg-ink text-ivory' : 'border-alert bg-paper text-alert'}`}>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------------------------------------------------------------- Settings */
const SettingsCtx = createContext({});
export const useSettings = () => useContext(SettingsCtx);

function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({ storeName: 'Sana Fashion', standardShipping: 250, expressShipping: 500, freeShippingThreshold: 10000, paymentMethods: { cod: true } });
  useEffect(() => { api.get('/settings').then((r) => setSettings(r.data)).catch(() => {}); }, []);
  return <SettingsCtx.Provider value={settings}>{children}</SettingsCtx.Provider>;
}

/* -------------------------------------------------------------------- Auth */
const AuthCtx = createContext();
export const useAuth = () => useContext(AuthCtx);

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/auth/me').then((r) => setUser(r.data.user)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  const value = useMemo(() => ({
    user, loading,
    async login(email, password) { const r = await api.post('/auth/login', { email, password }); setUser(r.data.user); return r.data.user; },
    async register(body) { const r = await api.post('/auth/register', body); setUser(r.data.user); return r.data; },
    async logout() { await api.post('/auth/logout').catch(() => {}); setUser(null); },
    setUser,
  }), [user, loading]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

/* -------------------------------------------------------------------- Cart */
// Guests keep their cart in localStorage. After login it lives on the server so it
// follows the customer between devices, and the guest cart is merged into it.
const CartCtx = createContext();
export const useCart = () => useContext(CartCtx);
const LS = 'sana_guest_cart';
const readLocal = () => { try { return JSON.parse(localStorage.getItem(LS)) || []; } catch { return []; } };

function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (user) {
      const r = await api.get('/cart');
      setItems(r.data.items);
    } else setItems(readLocal());
  }, [user]);

  // when auth state settles: merge guest cart -> server, then load
  useEffect(() => {
    if (authLoading) return;
    (async () => {
      try {
        if (user) {
          const guest = readLocal();
          if (guest.length) {
            const r = await api.post('/cart/merge', { items: guest.map((g) => ({ productId: g.product._id, size: g.size, color: g.color, quantity: g.quantity })) });
            localStorage.removeItem(LS);
            setItems(r.data.items);
          } else await refresh();
        } else setItems(readLocal());
      } catch { setItems([]); }
    })();
  }, [user, authLoading]); // eslint-disable-line

  const saveLocal = (next) => { localStorage.setItem(LS, JSON.stringify(next)); setItems(next); };

  const add = async (product, size, color, quantity = 1) => {
    setBusy(true);
    try {
      if (user) {
        const r = await api.post('/cart', { productId: product._id, size, color, quantity });
        setItems(r.data.items);
      } else {
        const v = product.variants.find((x) => x.size === size && x.color === color);
        if (!v) throw new Error('Please choose a size and color');
        const cur = readLocal();
        const ex = cur.find((l) => l.product._id === product._id && l.size === size && l.color === color);
        const q = (ex?.quantity || 0) + quantity;
        if (q > v.stock) throw new Error(v.stock === 0 ? 'This item is out of stock' : `Only ${v.stock} left in this size and color`);
        if (ex) ex.quantity = q;
        else cur.push({
          _id: `${product._id}|${size}|${color}`,
          product: { _id: product._id, name: product.name, slug: product.slug, image: product.images?.[0]?.url },
          size, color, quantity, stock: v.stock,
          unitPrice: product.discountPrice && product.discountPrice < product.price ? product.discountPrice : product.price,
          originalPrice: product.price,
        });
        saveLocal(cur);
      }
      toast.success('Added to your bag');
      setOpen(true);
      return true;
    } catch (e) { toast.error(errMsg(e)); return false; } finally { setBusy(false); }
  };

  const setQty = async (line, quantity) => {
    if (quantity < 1) return remove(line);
    try {
      if (user) { const r = await api.put(`/cart/${line._id}`, { quantity }); setItems(r.data.items); }
      else {
        if (quantity > line.stock) throw new Error(`Only ${line.stock} available`);
        saveLocal(readLocal().map((l) => (l._id === line._id ? { ...l, quantity } : l)));
      }
    } catch (e) { toast.error(errMsg(e)); }
  };

  const remove = async (line) => {
    try {
      if (user) { const r = await api.delete(`/cart/${line._id}`); setItems(r.data.items); }
      else saveLocal(readLocal().filter((l) => l._id !== line._id));
    } catch (e) { toast.error(errMsg(e)); }
  };

  const count = items.reduce((s, l) => s + l.quantity, 0);
  const subtotal = items.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
  const value = { items, count, subtotal, add, setQty, remove, refresh, open, setOpen, busy };
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

/* ---------------------------------------------------------------- Wishlist */
const WishCtx = createContext();
export const useWishlist = () => useContext(WishCtx);

function WishlistProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [ids, setIds] = useState([]);

  useEffect(() => {
    if (user) api.get('/wishlist/ids').then((r) => setIds(r.data.ids)).catch(() => {});
    else setIds([]);
  }, [user]);

  const toggle = async (productId, navigate) => {
    if (!user) {
      toast.error('Please sign in to save items to your wishlist');
      navigate?.('/login', { state: { from: window.location.pathname } });
      return;
    }
    try {
      const r = await api.post(`/wishlist/${productId}`);
      setIds(r.data.ids);
      toast.success(r.data.added ? 'Saved to your wishlist' : 'Removed from your wishlist');
    } catch (e) { toast.error(errMsg(e)); }
  };
  return <WishCtx.Provider value={{ ids, toggle, has: (id) => ids.includes(id) }}>{children}</WishCtx.Provider>;
}

/* ------------------------------------------------------ Recently viewed (local) */
export function trackViewed(id) {
  try {
    const cur = JSON.parse(localStorage.getItem('sana_viewed')) || [];
    localStorage.setItem('sana_viewed', JSON.stringify([id, ...cur.filter((x) => x !== id)].slice(0, 12)));
  } catch { /* ignore */ }
}
export const getViewed = () => { try { return JSON.parse(localStorage.getItem('sana_viewed')) || []; } catch { return []; } };

export default function Providers({ children }) {
  return (
    <ToastProvider>
      <SettingsProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>{children}</WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </SettingsProvider>
    </ToastProvider>
  );
}
