// Shared visual primitives for OrderWise — kept tiny and dependency-free.
// All icons are inline SVG at strokeWidth 1.5 (no emoji, no icon library).

import type { CSSProperties, HTMLAttributes, ReactNode, SVGProps } from 'react';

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

// OrderWise logo. `onDark` swaps the dark wordmark for one that reads on the sidebar.
export function BrandMark({ onDark = false, compact = false }: { onDark?: boolean; compact?: boolean }) {
  if (onDark) {
    return (
      <span className="flex items-center gap-2.5">
        <img src="/brand/orderwise-mark.png" alt="" className="h-8 w-8" />
        <span className="font-display text-[21px] font-bold leading-none text-white">
          Order<span className="text-brand-bright">Wise</span>
        </span>
      </span>
    );
  }
  return (
    <span className="flex items-center">
      <img src="/brand/orderwise-mark.png" alt="OrderWise" className={`h-8 w-8 ${compact ? '' : 'sm:hidden'}`} />
      {!compact && <img src="/brand/orderwise-logo-web.png" alt="OrderWise" className="hidden h-8 w-auto sm:block" />}
    </span>
  );
}

// Breathing status dot with label.
export function LiveDot({ label = 'Live', tone = 'pine' }: { label?: string; tone?: 'pine' | 'brick' | 'ochre' }) {
  const c = tone === 'brick' ? 'bg-brick' : tone === 'ochre' ? 'bg-ochre' : 'bg-pine';
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted">
      <span className="relative flex h-2 w-2">
        <span className={`live-dot absolute inset-0 rounded-full ${c} opacity-40`} />
        <span className={`relative m-auto h-1.5 w-1.5 rounded-full ${c}`} />
      </span>
      {label}
    </span>
  );
}

// Full-screen placeholder while a stored session is being checked.
export function SessionLoading() {
  return (
    <div role="status" className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 bg-paper text-ink">
      <span className="fade">
        <BrandMark />
      </span>
      <LiveDot label="Signing you in" />
    </div>
  );
}

export function Skeleton({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return <div style={style} className={`skeleton ${/\brounded/.test(className) ? '' : 'rounded-md'} ${className}`} />;
}

// ---------------------------------------------------------------- page frame
/**
 * Every signed-in page sits in the same frame, so edges line up from tab to tab.
 * `wide` pages hold tables and side panels; `narrow` ones are a single reading column.
 */
export function Page({ children, width = 'wide' }: { children: ReactNode; width?: 'wide' | 'narrow' }) {
  const max = width === 'narrow' ? 'max-w-3xl' : 'max-w-7xl';
  return <div className={`mx-auto w-full ${max} px-4 pb-10 pt-6 sm:px-6 sm:pt-8 lg:px-10 lg:pb-14 lg:pt-10`}>{children}</div>;
}

interface PageHeaderProps {
  title: ReactNode;
  /** One line under the title: what this page is for, or its live summary. */
  description?: ReactNode;
  /** Buttons or status on the right; they wrap under the title on phones. */
  actions?: ReactNode;
  /** Above the title: a back link or the page's context. */
  before?: ReactNode;
}

export function PageHeader({ title, description, actions, before }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <div className="min-w-0">
        {before && <div className="mb-3">{before}</div>}
        <h1 className="font-display break-words text-[30px] font-semibold leading-[1.1] text-ink sm:text-[38px]">{title}</h1>
        {description && <div className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">{actions}</div>}
    </header>
  );
}

/** A white surface. Panels, tables and forms all sit on one of these. */
export function Card({
  children,
  className = '',
  as: Tag = 'section',
  ...rest
}: {
  children: ReactNode;
  className?: string;
  as?: 'section' | 'div' | 'article' | 'aside' | 'form';
} & HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={`min-w-0 rounded-2xl border border-line bg-surface shadow-card ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

/** Title row of a card: icon tile, title, optional note and actions. */
export function CardHeader({
  icon,
  title,
  note,
  actions,
  className = '',
}: {
  icon?: IconName;
  title: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {icon && (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand-deep">
          <Icon name={icon} className="h-[18px] w-[18px]" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h2 className="font-display truncate text-[17px] font-semibold leading-tight text-ink">{title}</h2>
        {note && <p className="mt-0.5 truncate text-[13px] text-muted">{note}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- figures
export type StatTone = 'ink' | 'brick' | 'pine' | 'brand' | 'ochre';
const STAT_TONE: Record<StatTone, string> = {
  ink: 'text-ink',
  brick: 'text-brick',
  pine: 'text-pine',
  brand: 'text-brand',
  ochre: 'text-ochre-deep',
};

export interface StatItem {
  label: string;
  value: ReactNode | null;
  tone?: StatTone;
  icon?: IconName;
  hint?: ReactNode;
}

/** A row of headline figures in one card, divided by hairlines; 2-up on phones. */
export function StatStrip({ items }: { items: StatItem[] }) {
  const cols = items.length === 4 ? 'lg:grid-cols-4' : 'sm:grid-cols-3';
  return (
    <Card as="div" className={`grid grid-cols-2 overflow-hidden ${cols}`}>
      {items.map((s, i) => (
        <div
          key={s.label}
          className={`min-w-0 border-line px-4 py-4 sm:px-6 sm:py-5 ${
            items.length === 3 && i === 2 ? 'col-span-2 border-t sm:col-span-1 sm:border-l sm:border-t-0' : ''
          } ${i % 2 === 1 ? 'border-l' : ''} ${items.length === 4 && i >= 2 ? 'border-t lg:border-t-0' : ''} ${
            items.length === 4 && i === 2 ? 'lg:border-l' : ''
          }`}
        >
          <div className="flex items-center gap-1.5 text-[13px] font-medium text-muted">
            {s.icon && <Icon name={s.icon} className="h-4 w-4" />}
            <span className="truncate">{s.label}</span>
          </div>
          {s.value === null ? (
            <Skeleton className="mt-2.5 h-8 w-24" />
          ) : (
            <div className={`tnum count-in mt-1.5 truncate text-[26px] font-semibold leading-tight sm:text-[30px] ${STAT_TONE[s.tone ?? 'ink']}`}>
              {s.value}
            </div>
          )}
          {s.hint && <div className="mt-1 text-[12px] text-muted">{s.hint}</div>}
        </div>
      ))}
    </Card>
  );
}

// ---------------------------------------------------------------- states
// Composed empty state — never a bare "no data" line.
interface EmptyStateProps {
  icon?: IconName;
  title: string;
  hint?: string;
  action?: ReactNode;
}

export function EmptyState({ icon = 'box', title, hint, action }: EmptyStateProps) {
  return (
    <div className="fade flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface/50 px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-tint text-brand-deep">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <p className="font-display mt-4 text-[17px] font-semibold text-ink">{title}</p>
      {hint && <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted">{hint}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <div className="drop flex items-center gap-2 rounded-xl border border-brick/25 bg-brick-tint/70 px-3 py-2 text-sm text-brick-deep">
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
      className="drop flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-brick/25 bg-brick-tint/70 px-3.5 py-2.5 text-sm text-brick-deep"
    >
      <Icon name="alert" className="h-4 w-4 shrink-0" />
      <span className="min-w-0 flex-1 break-words">{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className={BUTTON_SM.secondary}>
          <Icon name="refresh" className="h-4 w-4" />
          Retry
        </button>
      )}
    </div>
  );
}

/** A confirmation that something worked; dismissable. */
export function Notice({ children, onDismiss }: { children: ReactNode; onDismiss?: () => void }) {
  return (
    <div
      role="status"
      className="drop flex items-start gap-2.5 rounded-xl border border-pine/20 bg-pine-tint/70 px-3.5 py-2.5 text-sm text-pine"
    >
      <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-pine text-white">
        <Icon name="check" className="h-3 w-3" />
      </span>
      <span className="min-w-0 flex-1 break-words">{children}</span>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss" className="-my-1 -mr-1.5 rounded-lg p-1.5 text-pine/70 hover:bg-pine/10 hover:text-pine">
          <Icon name="close" className="h-4 w-4" />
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
  muted: 'bg-sunken text-ink-soft',
  brand: 'bg-brand-tint text-brand-deep',
};
const BADGE_DOT: Record<BadgeTone, string> = {
  pine: 'bg-pine',
  brick: 'bg-brick',
  ochre: 'bg-ochre',
  muted: 'bg-muted',
  brand: 'bg-brand',
};

export function Badge({ tone, children, dot = false }: { tone: BadgeTone; children: ReactNode; dot?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-5 ${BADGE_TONE[tone]}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${BADGE_DOT[tone]}`} />}
      {children}
    </span>
  );
}

// ---------------------------------------------------------------- controls
// Sizes are separate strings, not overrides: in Tailwind v4 a later `py-1.5` does not beat `py-2`.
const BUTTON_SHAPE =
  'press inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium disabled:pointer-events-none disabled:opacity-50';
const SIZE_MD = 'min-h-10 px-4 py-2 text-[14px]';
const SIZE_SM = 'min-h-9 px-3 py-1.5 text-[13px]';
const TONE = {
  primary: 'bg-ink text-white shadow-[0_1px_2px_rgba(12,38,38,0.2)] hover:bg-rail-soft',
  brand: 'bg-brand text-white shadow-[0_1px_2px_rgba(8,126,77,0.25)] hover:bg-brand-deep',
  secondary: 'border border-line-strong bg-surface text-ink hover:border-ink/25 hover:bg-sunken',
  ghost: 'text-ink-soft hover:bg-sunken hover:text-ink',
  danger: 'border border-brick/30 bg-brick-tint/60 text-brick-deep hover:bg-brick-tint',
} as const;
const buttons = (size: string) =>
  Object.fromEntries(Object.entries(TONE).map(([k, v]) => [k, `${BUTTON_SHAPE} ${size} ${v}`])) as Record<keyof typeof TONE, string>;
export const BUTTON = buttons(SIZE_MD);
/** The same buttons, smaller: for actions inside a table row or a banner. */
export const BUTTON_SM = buttons(SIZE_SM);

const INPUT_BASE =
  'w-full min-w-0 rounded-xl border bg-surface px-3.5 py-2.5 text-[15px] text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted/70 hover:border-ink/25 focus:border-brand focus:ring-4 focus:ring-brand/12 disabled:opacity-60 sm:text-[14px]';
export const inputCls = `${INPUT_BASE} border-line-strong`;
/** The same input, outlined as invalid. */
export const invalidInputCls = `${INPUT_BASE} border-brick focus:border-brick focus:ring-brick/12`;

// A labelled form control: the label wraps the input, so it needs no id.
export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <span className="text-[13px] font-medium text-ink-soft">{label}</span>
      {children}
    </label>
  );
}

/** Two to four mutually exclusive choices, with a sliding highlight. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string; icon?: IconName }[];
  onChange: (v: T) => void;
  label: string;
}) {
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div role="group" aria-label={label} className="relative grid rounded-xl bg-sunken p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 rounded-[10px] bg-surface shadow-card transition-transform duration-300 ease-[var(--ease-out)]"
        style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`relative z-10 flex min-h-10 items-center justify-center gap-2 rounded-[10px] px-2 text-[14px] font-medium transition-colors ${
            o.value === value ? 'text-ink' : 'text-muted hover:text-ink-soft'
          }`}
        >
          {o.icon && <Icon name={o.icon} className="h-[18px] w-[18px] shrink-0" />}
          <span className="truncate">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

// Sets --i, the index the `.rise` entrance animation staggers on (see index.css).
export function riseDelay(i: number): CSSProperties {
  return { '--i': i } as CSSProperties;
}
