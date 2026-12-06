import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import Logo from '../components/Brand.jsx';
import { Seo, Spinner, Icon } from '../components/ui.jsx';
import { useAuth, useToast } from '../context/Providers.jsx';
import { api, errMsg } from '../lib/api.js';

export function AuthShell({ title, subtitle, children, footer, admin = false }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className={`relative hidden lg:block ${admin ? 'bg-ink' : 'bg-beige'}`}>
        <img src="/editorial/hero.svg" alt="" className={`absolute inset-0 h-full w-full object-cover ${admin ? 'opacity-30 grayscale' : ''}`} />
        <div className="absolute inset-x-0 bottom-0 p-12">
          <p className={`font-serif text-5xl font-semibold leading-tight ${admin ? 'text-ivory' : 'text-ink'}`}>{admin ? 'Studio.' : 'Considered clothing, made to be worn.'}</p>
        </div>
      </div>
      <div className="flex flex-col bg-ivory px-6 py-8 sm:px-12">
        <div className="flex justify-center lg:justify-start"><Logo size="md" to={admin ? '/admin' : '/'} /></div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <h1 className="font-serif text-5xl font-semibold">{title}</h1>
          {subtitle && <p className="mt-3 text-charcoal/75">{subtitle}</p>}
          <div className="mt-9">{children}</div>
          {footer && <div className="mt-8 text-[14px] text-charcoal/80">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

export const Input = ({ label, id, ...p }) => {
  const [visible, setVisible] = useState(false);
  const isPassword = p.type === 'password';

  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="relative">
        <input
          id={id}
          className={`field ${isPassword ? 'pr-12' : ''}`}
          {...p}
          type={isPassword && visible ? 'text' : p.type}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-charcoal/60 transition-colors hover:text-ink"
          >
            <Icon name={visible ? 'eyeOff' : 'eye'} size={19} />
          </button>
        )}
      </div>
    </div>
  );
};

export function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const { state } = useLocation();
  const [f, setF] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const to = state?.from || '/account';
  if (user) return <Navigate to={to} replace />;
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await login(f.email, f.password); toast.success('Welcome back'); nav(to, { replace: true }); }
    catch (er) { setErr(errMsg(er)); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Sign in" subtitle="Welcome back. Sign in to track orders and check out faster." footer={<>New to Sana? <Link to="/register" state={state} className="link-u font-semibold">Create an account</Link></>}>
      <Seo title="Sign in" />
      <form onSubmit={submit} className="grid gap-5" noValidate>
        <Input label="Email" id="email" type="email" autoComplete="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Input label="Password" id="password" type="password" autoComplete="current-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        {err && <p role="alert" className="text-[14px] text-alert">{err}</p>}
        <button className="btn btn-dark w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <Link to="/forgot-password" className="link-u text-center text-[13px]">Forgot your password?</Link>
      </form>
    </AuthShell>
  );
}

export function Register() {
  const { user, register } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const { state } = useLocation();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (user) return <Navigate to={state?.from || '/account'} replace />;
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) return setErr('Password must be at least 8 characters with letters and numbers');
    setBusy(true);
    try { await register(f); toast.success('Account created. Please check your email to verify it.'); nav(state?.from || '/account', { replace: true }); }
    catch (er) { setErr(errMsg(er)); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Create account" subtitle="Save your details, track orders and keep a wishlist." footer={<>Already have an account? <Link to="/login" state={state} className="link-u font-semibold">Sign in</Link></>}>
      <Seo title="Create account" />
      <form onSubmit={submit} className="grid gap-5" noValidate>
        <Input label="Full name" id="name" autoComplete="name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Input label="Email" id="email" type="email" autoComplete="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Input label="Phone (optional)" id="phone" type="tel" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        <Input label="Password" id="password" type="password" autoComplete="new-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <p className="-mt-2 text-[12px] text-charcoal/60">At least 8 characters, with letters and numbers.</p>
        {err && <p role="alert" className="text-[14px] text-alert">{err}</p>}
        <button className="btn btn-dark w-full" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
    </AuthShell>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api.post('/auth/forgot-password', { email }); setDone(r.data.message); } catch (er) { setErr(errMsg(er)); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Forgot password" subtitle="Enter your email and we will send you a link to choose a new password." footer={<Link to="/login" className="link-u">← Back to sign in</Link>}>
      <Seo title="Forgot password" />
      {done ? <p className="border border-ok p-4 text-ok" role="status">{done}</p> : (
        <form onSubmit={submit} className="grid gap-5">
          <Input label="Email" id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          {err && <p role="alert" className="text-[14px] text-alert">{err}</p>}
          <button className="btn btn-dark w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPassword() {
  const { token } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (pw !== pw2) return setErr('Passwords do not match');
    setBusy(true);
    try { await api.post(`/auth/reset-password/${token}`, { password: pw }); toast.success('Password updated. Please sign in.'); nav('/login'); }
    catch (er) { setErr(errMsg(er)); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="New password" subtitle="Choose a strong password you have not used before.">
      <Seo title="Reset password" />
      <form onSubmit={submit} className="grid gap-5">
        <Input label="New password" id="pw" type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} />
        <Input label="Confirm password" id="pw2" type="password" autoComplete="new-password" required value={pw2} onChange={(e) => setPw2(e.target.value)} />
        {err && <p role="alert" className="text-[14px] text-alert">{err}</p>}
        <button className="btn btn-dark w-full" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button>
      </form>
    </AuthShell>
  );
}

export function VerifyEmail() {
  const { token } = useParams();
  const { user, setUser } = useAuth();
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    api.get(`/auth/verify-email/${token}`)
      .then((r) => { setState({ ok: true, message: r.data.message }); if (user) setUser({ ...user, emailVerified: true }); })
      .catch((e) => setState({ ok: false, message: errMsg(e) }));
  }, [token]); // eslint-disable-line
  return (
    <AuthShell title={state.loading ? 'Verifying…' : state.ok ? 'Email verified' : 'Link not valid'} subtitle={state.message}>
      <Seo title="Verify email" />
      {state.loading ? <Spinner /> : <Link to={user ? '/account' : '/login'} className="btn btn-dark w-full">{user ? 'Go to my account' : 'Sign in'}</Link>}
    </AuthShell>
  );
}
