import { Link } from 'react-router-dom';

/**
 * Reusable Sana Fashion brand component.
 *   variant: 'primary' (full wordmark) | 'compact' (monogram)
 *   tone:    'dark'  (dark logo, for light backgrounds)
 *            'light' (light logo, for dark backgrounds)
 *   size:    'sm' | 'md' | 'lg'
 *   to:      where it links (set to null for no link)
 */
export default function Logo({ variant = 'primary', tone = 'dark', size = 'md', to = '/', className = '' }) {
  const color = tone === 'light' ? 'text-ivory' : 'text-ink';
  const border = tone === 'light' ? 'border-ivory' : 'border-ink';

  const sizes = {
    sm: { word: 'text-[22px]', sub: 'text-[8px] tracking-[0.5em]', mono: 'h-8 w-8 text-lg' },
    md: { word: 'text-[30px]', sub: 'text-[9px] tracking-[0.62em]', mono: 'h-10 w-10 text-2xl' },
    lg: { word: 'text-[46px]', sub: 'text-[11px] tracking-[0.7em]', mono: 'h-14 w-14 text-4xl' },
  }[size];

  const content =
    variant === 'compact' ? (
      <span className={`inline-flex items-center justify-center border ${border} ${color} ${sizes.mono} font-serif font-semibold italic`} aria-label="Sana Fashion">
        S
      </span>
    ) : (
      <span className={`inline-flex flex-col items-center leading-none ${color}`} aria-label="Sana Fashion">
        <span className={`font-serif font-semibold tracking-[0.28em] pl-[0.28em] ${sizes.word}`}>SANA</span>
        <span className={`mt-1.5 flex items-center gap-2 font-sans font-semibold ${sizes.sub}`}>
          <span className={`inline-block h-px w-3 ${tone === 'light' ? 'bg-ivory' : 'bg-ink'}`} />
          FASHION
          <span className={`inline-block h-px w-3 ${tone === 'light' ? 'bg-ivory' : 'bg-ink'}`} />
        </span>
      </span>
    );

  if (!to) return <span className={className}>{content}</span>;
  return (
    <Link to={to} className={`inline-block ${className}`} aria-label="Sana Fashion home">
      {content}
    </Link>
  );
}
