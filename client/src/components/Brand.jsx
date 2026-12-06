import { Link } from 'react-router-dom';

/** Clean, transparent wordmark with a circular SF monogram. */
export default function Logo({ variant = 'primary', tone = 'dark', size = 'md', to = '/', className = '' }) {
  const light = tone === 'light';
  const compact = variant === 'compact';
  const sizes = {
    sm: { mark: 'h-8 w-8 text-[11px]', name: 'text-[12px]', sub: 'text-[7px]' },
    md: { mark: 'h-10 w-10 text-[13px]', name: 'text-[15px]', sub: 'text-[8px]' },
    lg: { mark: 'h-14 w-14 text-[17px]', name: 'text-[20px]', sub: 'text-[9px]' },
  };
  const s = sizes[size] || sizes.md;
  const content = (
    <span className={`inline-flex min-w-0 items-center gap-3 ${light ? 'text-ivory' : 'text-ink'}`}>
      <span className={`${s.mark} inline-flex shrink-0 items-center justify-center rounded-full border ${light ? 'border-ivory/70' : 'border-ink/70'} font-serif leading-none`} aria-hidden="true">SF</span>
      {!compact && (
        <span className="flex min-w-0 flex-col leading-none">
          <span className={`${s.name} whitespace-nowrap font-serif font-semibold tracking-[0.12em]`}>SANA FASHION</span>
          <span className={`${s.sub} mt-1.5 whitespace-nowrap font-sans font-medium uppercase tracking-[0.28em] opacity-65`}>CONSIDERED STYLE</span>
        </span>
      )}
    </span>
  );
  if (!to) return <span className={`inline-flex ${className}`}>{content}</span>;
  return <Link to={to} className={`inline-flex max-w-full ${className}`} aria-label="Sana Fashion home">{content}</Link>;
}
