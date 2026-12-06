import { createContext, useContext, useEffect, useState } from 'react';
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import Logo from '../components/Brand.jsx';
import { Seo, Spinner } from '../components/ui.jsx';
import { useToast } from '../context/Providers.jsx';
import { api, errMsg } from '../lib/api.js';
import { AuthShell, Input } from '../pages/Auth.jsx';

const AdminCtx = createContext();
export const useAdmin = () => useContext(AdminCtx);

export function AdminProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get('/admin/auth/me').then((r) => setAdmin(r.data.user)).catch(() => setAdmin(null)).finally(() => setLoading(false));
  }, []);
  const value = {
    admin, loading,
    async login(email, password) { const r = await api.post('/admin/auth/login', { email, password }); setAdmin(r.data.user); },
    async logout() { await api.post('/admin/auth/logout').catch(() => {}); setAdmin(null); },
  };
  return <AdminCtx.Provider value={value}>{children}</AdminCtx.Provider>;
}

export function AdminLogin() {
  const { admin, login } = useAdmin();
  const nav = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (admin) return <Navigate to="/admin" replace />;
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await login(f.email, f.password); toast.success('Signed in'); nav('/admin', { replace: true }); }
    catch (er) { setErr(errMsg(er)); } finally { setBusy(false); }
  };
  return (
    <AuthShell admin title="Admin sign in" subtitle="Authorised Sana Fashion staff only.">
      <Seo title="Admin sign in" />
      <form onSubmit={submit} className="grid gap-5">
        <Input label="Email" id="ae" type="email" autoComplete="username" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Input label="Password" id="ap" type="password" autoComplete="current-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        {err && <p role="alert" className="text-[14px] text-alert">{err}</p>}
        <button className="btn btn-dark w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </AuthShell>
  );
}

const LINKS = [
  ['/admin', 'Dashboard', true], ['/admin/products', 'Products'], ['/admin/categories', 'Categories'], ['/admin/brands', 'Brands'],
  ['/admin/collections', 'Collections'], ['/admin/orders', 'Orders'], ['/admin/customers', 'Customers'], ['/admin/coupons', 'Coupons'],
  ['/admin/reviews', 'Reviews'], ['/admin/inbox', 'Inbox'], ['/admin/settings', 'Settings'],
];

export function AdminLayout() {
  const { admin, loading, logout } = useAdmin();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  if (loading) return <Spinner />;
  if (!admin) return <Navigate to="/admin/login" replace />;
  const out = async () => { await logout(); nav('/admin/login'); };
  const Side = (
    <>
      <div className="px-6 py-7"><Logo tone="light" size="md" to="/admin" /><p className="mt-3 text-center text-[10px] uppercase tracking-[0.3em] text-taupe">Admin</p></div>
      <nav className="flex-1 overflow-y-auto px-3" aria-label="Admin">
        {LINKS.map(([to, label, end]) => (
          <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `block px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.15em] ${isActive ? 'bg-ivory text-ink' : 'text-ivory/75 hover:text-ivory'}`}>{label}</NavLink>
        ))}
      </nav>
      <div className="border-t border-ivory/15 p-5 text-[12px] text-ivory/70">
        <p className="truncate">{admin.email}</p>
        <div className="mt-3 flex gap-4"><a href="/" target="_blank" rel="noreferrer" className="underline">View store</a><button className="underline" onClick={out}>Sign out</button></div>
      </div>
    </>
  );
  return (
    <div className="min-h-screen bg-ivory lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-ink lg:flex">{Side}</aside>
      <div className="flex items-center justify-between bg-ink px-5 py-3 lg:hidden"><Logo tone="light" size="sm" to="/admin" /><button className="text-[12px] font-semibold uppercase tracking-[0.15em] text-ivory" onClick={() => setOpen(true)}>Menu</button></div>
      {open && (<div className="fixed inset-0 z-50 flex"><div className="flex w-72 flex-col bg-ink">{Side}</div><button className="flex-1 bg-ink/50" aria-label="Close menu" onClick={() => setOpen(false)} /></div>)}
      <main className="min-w-0 p-5 sm:p-8 lg:p-10"><Outlet /></main>
    </div>
  );
}

export const PageHead = ({ title, children }) => (
  <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><h1 className="font-serif text-4xl font-semibold">{title}</h1><div className="flex gap-3">{children}</div></div>
);

export function Table({ head, children, empty }) {
  return (
    <div className="overflow-x-auto border border-beige bg-paper">
      <table className="w-full min-w-[640px] text-left text-[14px]">
        <thead><tr className="border-b border-ink">{head.map((h) => <th key={h} className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.15em]">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-beige">{children}</tbody>
      </table>
      {empty && <p className="p-8 text-center text-charcoal/70">{empty}</p>}
    </div>
  );
}

// small hook: load a list from an admin endpoint
export function useLoad(url, key) {
  const [data, setData] = useState(null);
  const toast = useToast();
  const load = () => api.get(url).then((r) => setData(key ? r.data[key] : r.data)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => { load(); }, [url]); // eslint-disable-line
  return [data, load, setData];
}
