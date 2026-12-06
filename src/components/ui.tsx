// Shared visual primitives for OrderWise — kept tiny and dependency-free.
// All icons are inline SVG at strokeWidth 1.5 (no emoji, no icon library).

import type { CSSProperties, ReactNode, SVGProps } from 'react';

const ic: SVGProps<SVGSVGElement> = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

const paths = {
  store: (
    <>
      <path d="M4 9.5 5.2 4.5h13.6L20 9.5" />
      <path d="M4 9.5c0 1.4 1 2.5 2.3 2.5S8.6 10.9 8.6 9.5c0 1.4 1 2.5 2.3 2.5s2.3-1.1 2.3-2.5c0 1.4 1 2.5 2.3 2.5s2.3-1.1 2.3-2.5" />
      <path d="M5.5 12v7.5h13V12" />
      <path d="M10 19.5V15h4v4.5" />
    </>
  ),
  truck: (
    <>
      <path d="M2.5 6.5h11v9h-11z" />
      <path d="M13.5 9.5H18l3 3v3h-7.5" />
      <circle cx="6.5" cy="17" r="1.8" />
      <circle cx="16.5" cy="17" r="1.8" />
    </>
  ),
  chart: (
    <>
      <path d="M3.5 3.5v17h17" />
      <path d="M7 15l3.2-4 3 2.4L20 6.5" />
    </>
  ),
  check: <path d="M4.5 12.5 9 17l10.5-11" />,
  box: (
    <>
      <path d="M12 3.5 20 8v8l-8 4.5L4 16V8z" />
      <path d="M4 8l8 4.5L20 8" />
      <path d="M12 12.5V20.5" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s6.5-5.6 6.5-10.5A6.5 6.5 0 0 0 5.5 10.5C5.5 15.4 12 21 12 21z" />
      <circle cx="12" cy="10.3" r="2.3" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4 22 20H2z" />
      <path d="M12 10v4.5" />
      <circle cx="12" cy="17.4" r="0.4" fill="currentColor" stroke="none" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  send: <path d="M4 12 20 4l-6 16-3.5-6.5z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  trash: (
    <>
      <path d="M4 7h16" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
      <path d="M6 7l1 12.5A1.5 1.5 0 0 0 8.5 21h7a1.5 1.5 0 0 0 1.5-1.5L18 7" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="16" rx="2.5" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" />
    </>
  ),
  chat: (
    <>
      <path d="M4 5.5h16v11H10.5L6 20v-3.5H4z" />
      <path d="M8 9.5h8M8 12.5h5" />
    </>
  ),
  book: (
    <>
      <path d="M5 4.5h11.5A2.5 2.5 0 0 1 19 7v12.5H7.5A2.5 2.5 0 0 1 5 17z" />
      <path d="M5 17a2.5 2.5 0 0 1 2.5-2.5H19" />
      <path d="M9 8.5h6" />
    </>
  ),
  tag: (
    <>
      <path d="M3.5 12.5V4.5h8l9 9-8 8z" />
      <circle cx="8" cy="9" r="1.3" />
    </>
  ),
  refresh: (
    <>
      <path d="M19.5 12a7.5 7.5 0 0 1-13.2 4.9M4.5 12a7.5 7.5 0 0 1 13.2-4.9" />
      <path d="M18 3.5v4h-4M6 20.5v-4h4" />
    </>
  ),
  logout: (
    <>
      <path d="M10 4.5H5.5v15H10" />
      <path d="M10 12h10M16 8l4 4-4 4" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z" />
      <path d="M9 8h6M9 11.5h6M9 15h3.5" />
    </>
  ),
  camera: (
    <>
      <path d="M3.5 8.5A1.5 1.5 0 0 1 5 7h2.5L9 4.5h6L16.5 7H19a1.5 1.5 0 0 1 1.5 1.5v9.5A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  pencil: (
    <>
      <path d="M4.5 19.5 5.5 15 16 4.5l3.5 3.5L9 18.5z" />
      <path d="M13.5 7l3.5 3.5" />
    </>
  ),
  chevron: <path d="M6.5 9.5 12 15l5.5-5.5" />,
  trace: (
    <>
      <circle cx="5.5" cy="6" r="1.5" />
      <circle cx="5.5" cy="18" r="1.5" />
      <path d="M5.5 7.5v9M9.5 6h10M9.5 12h10M9.5 18h6" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </>
  ),
  back: <path d="M15 5l-7 7 7 7" />,
  // Two ticks: the message is stored.
  checks: <path d="M1.5 12.8l4 4 8.5-9M10.2 15.6l1.2 1.2 8.5-9" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  chats: (
    <>
      <path d="M3.5 4.5h11v8.5H8.5L5 16v-3H3.5z" />
      <path d="M17.5 8.5h3v9h-1.5v3l-3.5-3H10V16" />
    </>
  ),
  // Message actions: star, pin (a pushpin, not the map pin above), forward, copy.
  star: <path d="M12 3.8l2.5 5.1 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z" />,
  pushpin: (
    <>
      <path d="M9 3.5h6l-1 5.5 3.5 3.5v1.5h-11v-1.5L10 9z" />
      <path d="M12 14v6.5" />
    </>
  ),
  forward: (
    <>
      <path d="M14 5.5l6 6-6 6" />
      <path d="M20 11.5h-8.5A7.5 7.5 0 0 0 4 19" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
    </>
  ),
  // The assistant: a spark.
  sparkle: (
    <>
      <path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1-5.1-1.9 5.1-1.9z" />
      <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
    </>
  ),
  more: (
    <>
      <circle cx="12" cy="5.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="18.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
};

export type IconName = keyof typeof paths;

export function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...ic} aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

// OrderWise logo: the icon alone on small screens, the full lockup from sm up.
export function BrandMark() {
  return (
    <span className="flex items-center">
      <img src="/brand/orderwise-mark.png" alt="OrderWise" className="h-8 w-8 sm:hidden" />
      <img
        src="/brand/orderwise-logo-web.png"
        alt="OrderWise"
        className="hidden h-8 w-auto sm:block"
      />
    </span>
  );
}

// Breathing status dot with label.
export function LiveDot({ label = 'live', tone = 'pine' }: { label?: string; tone?: 'pine' | 'brick' }) {
  const c = tone === 'brick' ? 'bg-brick' : 'bg-pine';
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
      <span className={`live-dot h-1.5 w-1.5 rounded-full ${c}`} />
      {label}
    </span>
  );
}

// Full-screen placeholder while a stored session is being checked.
export function SessionLoading() {
  return (
    <div
      role="status"
      className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 bg-paper text-ink"
    >
      <BrandMark />
      <LiveDot label="Signing you in" />
    </div>
  );
}

// Small all-caps section label.
export function Kicker({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`text-[11px] font-semibold uppercase tracking-[0.18em] text-muted ${className}`}>
      {children}
    </div>
  );
}

export function Skeleton({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return <div style={style} className={`skeleton rounded ${className}`} />;
}

// Composed empty state — never a bare "no data" line.
interface EmptyStateProps {
  icon?: IconName;
  title: string;
  hint?: string;
}

export function EmptyState({ icon = 'box', title, hint }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong px-6 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-line/60 text-muted">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <p className="mt-4 text-sm font-medium text-ink">{title}</p>
      {hint && <p className="mt-1 max-w-xs text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <div className="flex items-center gap-2 rounded-lg border border-brick/25 bg-brick-tint/60 px-3 py-2 text-sm text-brick-deep">
      <Icon name="alert" className="h-4 w-4 shrink-0" />
      <span className="truncate">{message}</span>
    </div>
  );
}

// Error with a Retry button, for a panel or page whose request failed.
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-brick/25 bg-brick-tint/60 px-3 py-2.5 text-sm text-brick-deep"
    >
      <Icon name="alert" className="h-4 w-4 shrink-0" />
      <span className="min-w-0 flex-1 break-words">{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className={`${BUTTON.secondary} py-1.5`}>
          <Icon name="refresh" className="h-4 w-4" />
          Retry
        </button>
      )}
    </div>
  );
}

// Small rounded status label. Colour comes only from the brand tokens.
export type BadgeTone = 'pine' | 'brick' | 'ochre' | 'muted' | 'brand';
const BADGE_TONE: Record<BadgeTone, string> = {
  pine: 'bg-pine-tint text-pine',
  brick: 'bg-brick-tint text-brick-deep',
  ochre: 'bg-ochre-tint text-ochre-deep',
  muted: 'bg-line/70 text-muted',
  brand: 'bg-brand-tint text-brand-deep',
};

export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-medium ${BADGE_TONE[tone]}`}
    >
      {children}
    </span>
  );
}

const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-all active:translate-y-px disabled:pointer-events-none disabled:opacity-50';
export const BUTTON = {
  primary: `${BUTTON_BASE} bg-ink text-paper hover:bg-ink-soft`,
  secondary: `${BUTTON_BASE} border border-line-strong bg-surface text-ink hover:bg-line/50`,
  ghost: `${BUTTON_BASE} text-muted hover:bg-line/60 hover:text-ink`,
} as const;

const INPUT_BASE =
  'w-full min-w-0 rounded-lg border bg-paper px-3 py-2.5 text-[14px] text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-brand';
export const inputCls = `${INPUT_BASE} border-line`;
/** The same input, outlined as invalid. */
export const invalidInputCls = `${INPUT_BASE} border-brick`;

// A labelled form control: the label wraps the input, so it needs no id.
export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</span>
      {children}
    </label>
  );
}

// Sets --i, the index the `.rise` entrance animation staggers on (see index.css).
export function riseDelay(i: number): CSSProperties {
  return { '--i': i } as CSSProperties;
}
