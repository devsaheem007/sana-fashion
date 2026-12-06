import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

/* Scroll reveal: eases elements in from the bottom or from the sides, once. */
export function Reveal({ children, from = 'bottom', delay = 0, className = '', as: Tag = 'div' }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) { setShown(true); return; }
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} data-from={from} style={{ transitionDelay: `${delay}ms` }} className={`reveal ${shown ? 'is-in' : ''} ${className}`}>
      {children}
    </Tag>
  );
}

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex items-center justify-center py-24" role="status" aria-label={label}>
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-beige border-t-ink" />
    </div>
  );
}

export function Empty({ title, text, cta, to }) {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <h3 className="font-serif text-3xl">{title}</h3>
      {text && <p className="mt-3 text-charcoal/70">{text}</p>}
      {cta && <Link to={to} className="btn btn-dark mt-8">{cta}</Link>}
    </div>
  );
}

export function Stars({ value = 0, size = 14 }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={value >= i - 0.25 ? '#111' : 'none'} stroke="#111" strokeWidth="1.5">
          <path d="m12 3 2.8 5.9 6.2.8-4.6 4.3 1.2 6.3L12 17.3 6.4 20.3l1.2-6.3L3 9.7l6.2-.8z" />
        </svg>
      ))}
    </span>
  );
}

export function Icon({ name, size = 20 }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
    bag: <><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
    heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    menu: <path d="M3 7h18M3 12h18M3 17h18" />,
    close: <path d="M5 5l14 14M19 5 5 19" />,
    eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
    eyeOff: <><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a15 15 0 0 1-3.1 3.9M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10 10 0 0 0 4-.8" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    chevron: <path d="m6 9 6 6 6-6" />,
    filter: <path d="M4 6h16M7 12h10M10 18h4" />,
    check: <path d="m5 12 5 5 9-10" />,
    trash: <><path d="M4 7h16M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
    share: <><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6" /></>,
  };
  return <svg {...p} aria-hidden="true">{paths[name]}</svg>;
}

// Sets the page title and meta description (basic SEO per page).
export function Seo({ title, description, image }) {
  useEffect(() => {
    document.title = title ? `${title} — Sana Fashion` : 'Sana Fashion — Considered clothing, made to be worn';
    const set = (sel, attr, val, create) => {
      let el = document.head.querySelector(sel);
      if (!el && create) { el = document.createElement('meta'); create(el); document.head.appendChild(el); }
      if (el && val) el.setAttribute(attr, val);
    };
    if (description) {
      set('meta[name="description"]', 'content', description);
      set('meta[property="og:description"]', 'content', description, (el) => el.setAttribute('property', 'og:description'));
    }
    set('meta[property="og:title"]', 'content', title || 'Sana Fashion', (el) => el.setAttribute('property', 'og:title'));
    if (image) set('meta[property="og:image"]', 'content', image, (el) => el.setAttribute('property', 'og:image'));
  }, [title, description, image]);
  return null;
}
