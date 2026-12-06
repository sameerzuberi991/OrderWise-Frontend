// Messenger-style chat pieces, shared by the retailer's chats and the distributor's:
// a list of chats on the left, the open chat on the right (one at a time on a phone),
// bubbles with tails, day separators, times, ticks and the message box; each message's
// menu (star, pin, forward, copy), the pinned bar, the forward dialog and starred messages.
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode, RefObject } from 'react';
import { Link } from 'react-router-dom';
import type { MarkedMessage } from '../types';
import { Icon, Skeleton } from './ui';

/** What a bubble needs from a stored message (a shop's chat, between distributors, or the assistant chat). */
export interface ThreadMessage {
  id: number;
  text: string;
  created_at: string;
  forwarded?: boolean;
}

/** What a message's menu offers. Copy is done here; the rest go to the page. */
export type MessageAction = 'star' | 'pin' | 'forward' | 'copy';

/** A message the reader typed that the server has not stored yet. */
export interface PendingBubble {
  id: string;
  text: string;
  failed: boolean;
}

// ---------------------------------------------------------------- text and time
/** '923001234567' -> '+92 300 1234567'. */
export function formatPhone(phone: string): string {
  const d = phone.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('92')) return `+92 ${d.slice(2, 5)} ${d.slice(5)}`;
  return d ? `+${d}` : phone;
}

/** The agent writes *bold* and ~struck-out~; a one-line preview shows the words only. */
export function plainText(text: string): string {
  return text.replace(/[*~]/g, '').replace(/\s+/g, ' ').trim();
}

/** The agent's *bold* and ~struck-out~ (a list price an offer lowered). */
function formatted(text: string): ReactNode[] {
  return text.split(/(\*[^*\n]+\*|~[^~\n]+~)/g).map((part, i) => {
    if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) return <strong key={i}>{part.slice(1, -1)}</strong>;
    if (part.length > 2 && part.startsWith('~') && part.endsWith('~')) {
      return (
        <s key={i} className="opacity-60">
          {part.slice(1, -1)}
        </s>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function daysAgo(d: Date): number {
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  return Math.round((start(new Date()) - start(d)) / 86_400_000);
}

function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/** In the chat list: a time today, 'Yesterday', a weekday this week, else a date. */
export function listTime(iso: string): string {
  const d = new Date(iso);
  const ago = daysAgo(d);
  if (ago <= 0) return clock(iso);
  if (ago === 1) return 'Yesterday';
  if (ago < 7) return d.toLocaleDateString([], { weekday: 'long' });
  const thisYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: thisYear ? undefined : 'numeric' });
}

/** Between messages of different days. */
function dayLabel(d: Date): string {
  const ago = daysAgo(d);
  if (ago <= 0) return 'Today';
  if (ago === 1) return 'Yesterday';
  if (ago < 7) return d.toLocaleDateString([], { weekday: 'long' });
  const thisYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString([], { day: 'numeric', month: 'long', year: thisYear ? undefined : 'numeric' });
}

// ---------------------------------------------------------------- layout
/** Chats on the left, the open chat on the right. On a phone, only one of them shows. */
export function ChatLayout({ list, thread, threadOpen }: { list: ReactNode; thread: ReactNode; threadOpen: boolean }) {
  return (
    <div className="mx-auto h-[calc(100dvh-var(--shell-header,4rem))] w-full max-w-7xl md:px-6 md:py-5 lg:px-10 lg:py-8">
      <div className="flex h-full overflow-hidden bg-surface md:rounded-2xl md:border md:border-line md:shadow-lift">
        <aside
          aria-label="Chats"
          className={`${threadOpen ? 'hidden md:flex' : 'flex'} w-full min-w-0 flex-col md:w-[340px] md:shrink-0 md:border-r md:border-line lg:w-[380px]`}
        >
          {list}
        </aside>
        <section className={`${threadOpen ? 'flex' : 'hidden md:flex'} min-w-0 flex-1 flex-col`}>{thread}</section>
      </div>
    </div>
  );
}

export function PaneHeader({ children }: { children: ReactNode }) {
  return <div className="flex h-16 shrink-0 items-center gap-3 border-b border-line bg-surface px-4">{children}</div>;
}

export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="shrink-0 border-b border-line bg-surface px-3 py-2.5">
      <div className="flex items-center gap-2.5 rounded-lg bg-paper px-3 text-muted focus-within:ring-2 focus-within:ring-brand/30">
        <Icon name="search" className="h-[18px] w-[18px] shrink-0" />
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="min-w-0 flex-1 bg-transparent py-2 text-base text-ink outline-none placeholder:text-muted/80 sm:text-[14px]"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search"
            className="-mr-1 rounded-full p-1 text-muted transition-colors hover:bg-line hover:text-ink"
          >
            <Icon name="plus" className="h-4 w-4 rotate-45" />
          </button>
        )}
      </div>
    </div>
  );
}

const AVATAR_TONES = [
  'bg-brand-tint text-brand-deep',
  'bg-pine-tint text-pine',
  'bg-ochre-tint text-ochre-deep',
  'bg-brick-tint text-brick-deep',
  'bg-line text-ink-soft',
];

/** The assistant chat's picture: a spark on the brand green. */
export function AssistantAvatar({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const dims = size === 'sm' ? 'h-10 w-10' : 'h-12 w-12';
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full bg-brand text-white ${dims}`}>
      <Icon name="sparkle" className={size === 'sm' ? 'h-5 w-5' : 'h-6 w-6'} />
    </span>
  );
}

/** Initials in a circle, its colour fixed by the id. */
export function Avatar({ id, name, size = 'md' }: { id: number; name: string; size?: 'sm' | 'md' }) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || '?';
  const dims = size === 'sm' ? 'h-10 w-10 text-[14px]' : 'h-12 w-12 text-[15px]';
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${dims} ${AVATAR_TONES[Math.abs(id) % AVATAR_TONES.length]}`}
    >
      {initials}
    </span>
  );
}

/** One row of the chat list. */
export function ChatRow({
  to,
  active,
  avatar,
  title,
  time,
  preview,
  previewIcon,
  onClick,
}: {
  to: string;
  active: boolean;
  avatar: ReactNode;
  title: string;
  time?: string;
  preview: string;
  previewIcon?: ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`relative flex items-center gap-3 px-3 transition-colors ${active ? 'bg-brand-tint/45' : 'hover:bg-sunken/70'}`}
    >
      {active && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-brand" />}
      {avatar}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 border-b border-line/70 py-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate text-[15px] font-medium text-ink">{title}</span>
          {time && <span className="shrink-0 text-[12px] text-muted">{time}</span>}
        </div>
        <div className="flex min-w-0 items-center gap-1 text-[13px] text-muted">
          {previewIcon}
          <span dir="auto" className="truncate">
            {preview}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function ListSection({ children }: { children: ReactNode }) {
  return (
    <p className="px-4 pb-1 pt-4 text-[12.5px] font-semibold text-brand-deep">{children}</p>
  );
}

export function ListNote({ children }: { children: ReactNode }) {
  return <p className="px-6 py-10 text-center text-[14px] leading-relaxed text-muted">{children}</p>;
}

export function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-1 p-3">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 py-2">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** The right pane when no chat is open (wide screens only). */
export function NoChatOpen({ title, body }: { title: string; body: ReactNode }) {
  return (
    <div className="fade flex flex-1 flex-col items-center justify-center gap-3 bg-paper px-8 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-tint text-brand-deep">
        <Icon name="chats" className="h-8 w-8" />
      </span>
      <h2 className="font-display mt-1 text-[22px] font-semibold text-ink">{title}</h2>
      <p className="max-w-sm text-[14px] leading-relaxed text-muted">{body}</p>
    </div>
  );
}

/** The open chat's header: back (phones), who it is with, and anything on the right. */
export function ThreadHeader({
  backTo,
  avatar,
  title,
  subtitle,
  right,
}: {
  backTo: string;
  avatar: ReactNode;
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <PaneHeader>
      <Link
        to={backTo}
        aria-label="Back to chats"
        className="press -ml-2 flex h-10 w-10 items-center justify-center rounded-full text-ink-soft hover:bg-sunken md:hidden"
      >
        <Icon name="back" className="h-5 w-5" />
      </Link>
      {avatar}
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-[15px] font-medium text-ink">{title}</div>
        {subtitle && <div className="tnum mt-0.5 truncate text-[12px] text-muted">{subtitle}</div>}
      </div>
      {right}
    </PaneHeader>
  );
}

/** The card in an empty chat: what to write first. */
export function EmptyHint({ title, body }: { title: string; body: ReactNode }) {
  return (
    <div className="mx-auto mt-8 max-w-xs rounded-xl bg-surface/90 px-5 py-6 text-center shadow-[0_1px_0.5px_rgba(12,38,38,0.13)]">
      <p className="text-[15px] font-medium text-ink">{title}</p>
      <p className="mt-1 text-[13px] leading-relaxed text-muted">{body}</p>
    </div>
  );
}

/** The pale notice at the top of a chat. */
export function ThreadNotice({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto mb-2 mt-1 max-w-md rounded-lg bg-ochre-tint px-3 py-2 text-center text-[12.5px] leading-snug text-ochre-deep shadow-[0_1px_0.5px_rgba(12,38,38,0.1)]">
      {children}
    </div>
  );
}

// ---------------------------------------------------------------- the messages
const WALLPAPER: CSSProperties = {
  backgroundColor: '#eef2ef',
  backgroundImage: 'radial-gradient(rgba(12, 38, 38, 0.07) 1px, transparent 1px)',
  backgroundSize: '18px 18px',
};

const BUBBLE_SHADOW = 'shadow-[0_1px_0.5px_rgba(12,38,38,0.13)]';

/** sending: not on the server yet · delivered: stored, so the other side has it · read:
 *  the other side has written since · failed: not sent, offer a retry. */
type Delivery = 'sending' | 'delivered' | 'read' | 'failed';

function Tail({ mine }: { mine: boolean }) {
  return (
    <svg
      viewBox="0 0 8 13"
      aria-hidden="true"
      className={`absolute top-0 h-[13px] w-2 ${mine ? '-right-2 text-brand-tint' : '-left-2 text-surface'}`}
    >
      <path d={mine ? 'M0 0h8L0 13z' : 'M8 0H0l8 13z'} fill="currentColor" />
    </svg>
  );
}

const DELIVERY_LABEL: Record<Delivery, string> = {
  sending: 'Sending',
  delivered: 'Delivered',
  read: 'Read',
  failed: 'Not sent',
};

function Ticks({ delivery }: { delivery: Delivery }) {
  const icon =
    delivery === 'sending' ? (
      <Icon name="clock" className="h-3.5 w-3.5" />
    ) : delivery === 'failed' ? (
      <Icon name="alert" className="h-3.5 w-3.5 text-brick" />
    ) : (
      <Icon name="checks" className={`h-4 w-4 ${delivery === 'read' ? 'text-read' : 'text-muted'}`} />
    );
  return (
    <>
      {icon}
      <span className="sr-only">{DELIVERY_LABEL[delivery]}</span>
    </>
  );
}

const MENU_ITEM =
  'flex w-full items-center gap-3 px-3.5 py-2 text-left text-[14px] text-ink transition-colors hover:bg-paper focus-visible:bg-paper focus-visible:outline-none';

/** About the menu's height: four items and its padding. */
const MENU_HEIGHT = 160;

/** Which way a message's menu opens: down, unless the chat's scrolling area has no room below it. */
function menuSide(bubble: HTMLElement | null): 'down' | 'up' {
  if (!bubble) return 'down';
  let area = bubble.parentElement;
  while (area && !/(auto|scroll)/.test(getComputedStyle(area).overflowY)) area = area.parentElement;
  const box = area ? area.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
  const { top } = bubble.getBoundingClientRect();
  const below = box.bottom - top - 28;
  return below >= MENU_HEIGHT || below >= top - box.top ? 'down' : 'up';
}

/** A message's menu: star, pin, forward, copy. Closes on a click outside or Escape. */
function MessageMenu({
  mine,
  side,
  starred,
  pinned,
  toggle,
  onPick,
  onClose,
}: {
  mine: boolean;
  side: 'down' | 'up';
  starred: boolean;
  pinned: boolean;
  /** The button that opens the menu: a press on it is its own toggle, not a click outside. */
  toggle: RefObject<HTMLButtonElement>;
  onPick: (action: MessageAction) => void;
  onClose: () => void;
}) {
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    menu.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const outside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (toggle.current?.contains(target)) return;
      if (menu.current && !menu.current.contains(target)) onClose();
    };
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [onClose, toggle]);

  const items: { action: MessageAction; icon: 'star' | 'pushpin' | 'forward' | 'copy'; label: string }[] = [
    { action: 'star', icon: 'star', label: starred ? 'Unstar' : 'Star' },
    { action: 'pin', icon: 'pushpin', label: pinned ? 'Unpin' : 'Pin' },
    { action: 'forward', icon: 'forward', label: 'Forward' },
    { action: 'copy', icon: 'copy', label: 'Copy' },
  ];
  return (
    <div
      ref={menu}
      role="menu"
      aria-label="Message options"
      className={`absolute z-30 w-44 overflow-hidden rounded-lg bg-surface py-1 shadow-[0_6px_24px_rgba(12,38,38,0.18)] ring-1 ring-line ${
        side === 'down' ? 'top-7' : 'bottom-full mb-1'
      } ${mine ? 'right-1' : 'left-1'}`}
      style={{ animation: 'fade 120ms ease-out' }}
    >
      {items.map((item) => (
        <button key={item.action} type="button" role="menuitem" onClick={() => onPick(item.action)} className={MENU_ITEM}>
          <Icon name={item.icon} className="h-[18px] w-[18px] text-muted" />
          {item.label}
        </button>
      ))}
    </div>
  );
}

function Bubble({
  mine,
  tail,
  label,
  text,
  rich,
  time,
  delivery,
  onRetry,
  forwarded = false,
  starred = false,
  pinned = false,
  onAction,
  domId,
  flash = false,
}: {
  mine: boolean;
  tail: boolean;
  /** A small name at the top of the bubble (who wrote it). */
  label?: string;
  text: string;
  rich: boolean;
  time: string;
  delivery?: Delivery;
  onRetry?: () => void;
  forwarded?: boolean;
  starred?: boolean;
  pinned?: boolean;
  /** The message's menu; none for messages not stored yet. */
  onAction?: (action: MessageAction) => void;
  domId?: string;
  /** Briefly highlighted: the reader jumped here from a pin or a starred message. */
  flash?: boolean;
}) {
  const [menu, setMenu] = useState<'down' | 'up' | null>(null);
  const menuOpen = menu !== null;
  const closeMenu = useRef(() => setMenu(null)).current;
  const bubble = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const openMenu = () => setMenu(menuSide(bubble.current));
  // Room on the last line for what sits in the bottom corner: the time, ticks, star and pin.
  const corner = (delivery ? 4.6 : 3.4) + (starred ? 0.95 : 0) + (pinned ? 0.95 : 0);
  return (
    <div id={domId} className={`flex scroll-mt-16 flex-col ${mine ? 'items-end' : 'items-start'} ${tail ? 'mt-2' : 'mt-0.5'}`}>
      <div
        ref={bubble}
        onContextMenu={
          onAction
            ? (e) => {
                e.preventDefault(); // right-click, or a long press on a phone
                openMenu();
              }
            : undefined
        }
        className={`group relative max-w-[85%] rounded-lg px-2.5 pb-1.5 pt-1.5 text-[14.5px] leading-[1.42] text-ink transition-shadow duration-500 sm:max-w-[70%] ${BUBBLE_SHADOW} ${
          mine ? 'bg-brand-tint' : 'bg-surface'
        } ${tail ? (mine ? 'rounded-tr-none' : 'rounded-tl-none') : ''} ${delivery === 'failed' ? 'ring-1 ring-brick/60' : ''} ${
          flash ? 'ring-2 ring-ochre' : ''
        }`}
      >
        {tail && <Tail mine={mine} />}
        {onAction && (
          <button
            ref={toggle}
            type="button"
            onClick={() => (menuOpen ? closeMenu() : openMenu())}
            aria-label="Message options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className={`absolute right-1 top-1 z-10 rounded-full p-0.5 text-muted opacity-0 transition-opacity hover:text-ink focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-70 ${
              mine ? 'bg-brand-tint' : 'bg-surface'
            } ${menuOpen ? 'opacity-100' : ''}`}
          >
            <Icon name="chevron" className="h-4 w-4" />
          </button>
        )}
        {menu && onAction && (
          <MessageMenu
            mine={mine}
            side={menu}
            starred={starred}
            pinned={pinned}
            toggle={toggle}
            onClose={closeMenu}
            onPick={(action) => {
              closeMenu();
              onAction(action);
            }}
          />
        )}
        {forwarded && (
          <span className="mb-0.5 flex items-center gap-1 text-[12px] italic leading-tight text-muted">
            <Icon name="forward" className="h-3.5 w-3.5" />
            Forwarded
          </span>
        )}
        {label && <span className="mb-0.5 block text-[12.5px] font-semibold leading-tight text-brand">{label}</span>}
        <span dir="auto" className="whitespace-pre-wrap [overflow-wrap:anywhere]">
          {rich ? formatted(text) : text}
        </span>
        <span aria-hidden="true" className="inline-block" style={{ width: `${corner}rem` }} />
        <span className="absolute bottom-1 right-2 flex items-center gap-1 text-[11px] leading-none text-muted">
          {pinned && (
            <>
              <Icon name="pushpin" className="h-3 w-3" />
              <span className="sr-only">Pinned</span>
            </>
          )}
          {starred && (
            <>
              <Icon name="star" className="h-3 w-3 fill-current" />
              <span className="sr-only">Starred</span>
            </>
          )}
          {time}
          {delivery && <Ticks delivery={delivery} />}
        </span>
      </div>
      {delivery === 'failed' && onRetry && (
        <button type="button" onClick={onRetry} className="mt-1 text-[12px] font-medium text-brick hover:underline">
          Not sent · Retry
        </button>
      )}
    </div>
  );
}

function DayChip({ label }: { label: string }) {
  return (
    <div className="my-2.5 flex justify-center">
      <span className={`rounded-lg bg-surface/95 px-3 py-1 text-[12px] font-medium text-ink-soft ${BUBBLE_SHADOW}`}>
        {label}
      </span>
    </div>
  );
}

function Typing() {
  return (
    <div className="mt-2 flex justify-start" aria-label="Typing">
      <div className={`relative flex items-center gap-1 rounded-lg rounded-tl-none bg-surface px-3.5 py-3 ${BUBBLE_SHADOW}`}>
        <Tail mine={false} />
        {[0, 1, 2].map((d) => (
          <span
            key={d}
            className="h-1.5 w-1.5 rounded-full bg-muted"
            style={{ animation: `blink 1.2s ${d * 0.18}s ease-in-out infinite` }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * The messages of one chat on the wallpaper, oldest at the top. It follows new messages
 * while the reader is at the bottom, and leaves them alone while they scroll back.
 * `isMine` says which side a message sits on; `pending` are the reader's own unsent ones.
 */
export function Thread<M extends ThreadMessage>({
  messages,
  isMine,
  isRead,
  rich,
  label,
  loading = false,
  pending = [],
  onRetry,
  typing = false,
  notice,
  empty,
  starred,
  pinned,
  onAction,
  focus,
}: {
  messages: M[];
  isMine: (m: M) => boolean;
  /** Has the other side read this message of mine? By default: they have written since. */
  isRead?: (m: M) => boolean;
  /** Show the *bold* and ~struck-out~ the assistant writes. */
  rich?: (m: M) => boolean;
  /** Who wrote it, shown small at the top of the first bubble of theirs in a row. */
  label?: (m: M) => string | undefined;
  loading?: boolean;
  pending?: PendingBubble[];
  onRetry?: (id: string) => void;
  typing?: boolean;
  notice?: ReactNode;
  empty?: ReactNode;
  starred?: (m: M) => boolean;
  pinned?: (m: M) => boolean;
  /** Star, pin or forward a message (copy is done here). Without it, messages have no menu. */
  onAction?: (m: M, action: Exclude<MessageAction, 'copy'>) => void;
  /** Scroll to this message and flash it; a new `seq` does it again. */
  focus?: { id: number; seq: number } | null;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const [flashId, setFlashId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && atBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages.length, pending.length, typing, loading]);

  // Jump to a message (from a pin or a starred message) once it is loaded.
  const focusLoaded = focus != null && messages.some((m) => m.id === focus.id);
  const focusedSeq = useRef(0);
  useEffect(() => {
    if (!focus || !focusLoaded || focusedSeq.current === focus.seq) return;
    focusedSeq.current = focus.seq;
    atBottom.current = false; // stay on it while new messages arrive
    document.getElementById(`msg-${focus.id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setFlashId(focus.id);
    const timer = setTimeout(() => setFlashId(null), 1600);
    return () => clearTimeout(timer);
  }, [focus, focusLoaded]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const act = (m: M, action: MessageAction) => {
    if (action === 'copy') {
      void navigator.clipboard?.writeText(m.text).then(() => setCopied(true));
    } else {
      onAction?.(m, action);
    }
  };

  const last = messages[messages.length - 1];
  // Without read receipts: my messages before the other side's latest one have been read.
  let lastTheirs = -1;
  messages.forEach((m, i) => {
    if (!isMine(m)) lastTheirs = i;
  });
  const read = (m: M, i: number) => (isRead ? isRead(m) : i < lastTheirs);
  return (
    <div
      ref={scroller}
      onScroll={(e) => {
        const el = e.currentTarget;
        atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }}
      role="log"
      aria-live="polite"
      aria-label="Messages"
      className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pt-2 sm:px-[5%]"
      style={WALLPAPER}
    >
      <div className="mx-auto flex max-w-3xl flex-col">
        {notice}
        {loading ? (
          <div role="status" aria-label="Loading messages" className="mt-3 flex flex-col gap-2">
            <Skeleton className="h-10 w-2/3 rounded-lg" />
            <Skeleton className="ml-auto h-10 w-1/2 rounded-lg" />
            <Skeleton className="h-14 w-3/4 rounded-lg" />
          </div>
        ) : (
          <>
            {messages.length === 0 && pending.length === 0 && empty}
            {messages.map((m, i) => {
              const prev = messages[i - 1];
              const day = new Date(m.created_at);
              const newDay = !prev || !sameDay(new Date(prev.created_at), day);
              const mine = isMine(m);
              const tail = newDay || isMine(prev) !== mine;
              const name = label?.(m);
              return (
                <Fragment key={m.id}>
                  {newDay && <DayChip label={dayLabel(day)} />}
                  <Bubble
                    mine={mine}
                    tail={tail}
                    label={name && (tail || label?.(prev) !== name) ? name : undefined}
                    text={m.text}
                    rich={rich?.(m) ?? false}
                    time={clock(m.created_at)}
                    delivery={mine ? (read(m, i) ? 'read' : 'delivered') : undefined}
                    forwarded={m.forwarded ?? false}
                    starred={starred?.(m) ?? false}
                    pinned={pinned?.(m) ?? false}
                    onAction={onAction ? (action) => act(m, action) : undefined}
                    domId={`msg-${m.id}`}
                    flash={flashId === m.id}
                  />
                </Fragment>
              );
            })}
            {pending.map((p, i) => (
              <Bubble
                key={p.id}
                mine
                tail={i === 0 && (!last || !isMine(last))}
                text={p.text}
                rich={false}
                time=""
                delivery={p.failed ? 'failed' : 'sending'}
                onRetry={onRetry ? () => onRetry(p.id) : undefined}
              />
            ))}
            {typing && <Typing />}
          </>
        )}
      </div>
      {copied && (
        <div role="status" className="pointer-events-none sticky bottom-2 flex justify-center">
          <span className="rounded-full bg-ink/85 px-3 py-1.5 text-[12.5px] font-medium text-paper">Message copied</span>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- pins, forwarding, starred messages
/** Under a chat's header: its pinned messages, the latest first. A tap jumps to the one shown
 *  and moves on to the next, as on WhatsApp. */
export function PinnedBar({
  pins,
  onOpen,
  onUnpin,
}: {
  pins: { id: number; text: string }[];
  onOpen: (id: number) => void;
  onUnpin: (id: number) => void;
}) {
  const [index, setIndex] = useState(0);
  if (pins.length === 0) return null;
  const i = index % pins.length;
  const pin = pins[i];
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-line bg-surface px-3 py-1.5">
      {pins.length > 1 && (
        <span aria-hidden="true" className="flex h-8 flex-col gap-0.5">
          {pins.map((p, n) => (
            <span key={p.id} className={`w-[3px] flex-1 rounded-full ${n === i ? 'bg-brand' : 'bg-line-strong'}`} />
          ))}
        </span>
      )}
      <button
        type="button"
        onClick={() => {
          onOpen(pin.id);
          setIndex(i + 1);
        }}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md py-0.5 text-left transition-colors hover:bg-paper"
      >
        <Icon name="pushpin" className="h-4 w-4 shrink-0 text-muted" />
        <span className="min-w-0 leading-tight">
          <span className="block text-[11.5px] font-semibold text-brand">
            {pins.length > 1 ? `Pinned message ${i + 1} of ${pins.length}` : 'Pinned message'}
          </span>
          <span dir="auto" className="block truncate text-[13px] text-ink-soft">
            {plainText(pin.text)}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={() => onUnpin(pin.id)}
        aria-label="Unpin this message"
        title="Unpin"
        className="rounded-full p-1.5 text-muted press hover:bg-sunken hover:text-ink"
      >
        <Icon name="close" className="h-4 w-4" />
      </button>
    </div>
  );
}

/** A chat a message can be forwarded to. */
export interface ForwardTarget {
  key: string;
  title: string;
  subtitle?: string;
  avatar: ReactNode;
}

export const FORWARD_LIMIT = 5;

/** Pick up to five chats and send the message to them. */
export function ForwardDialog({
  text,
  targets,
  onSend,
  onClose,
}: {
  text: string;
  targets: ForwardTarget[];
  /** Resolves once sent; rejects with a message to show. */
  onSend: (keys: string[]) => Promise<void>;
  onClose: () => void;
}) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onClose();
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [busy, onClose]);

  const q = query.trim().toLowerCase();
  const shown = q
    ? targets.filter((t) => t.title.toLowerCase().includes(q) || (t.subtitle ?? '').toLowerCase().includes(q))
    : targets;
  const full = chosen.length >= FORWARD_LIMIT;
  const toggle = (key: string) =>
    setChosen((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : full ? prev : [...prev, key]));

  async function send() {
    setBusy(true);
    setError(null);
    try {
      await onSend(chosen);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The message could not be forwarded. Try again.');
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4"
      onPointerDown={(e) => e.target === e.currentTarget && !busy && onClose()}
      style={{ animation: 'fade 150ms ease-out' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="forward-title"
        className="flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-surface shadow-xl sm:max-w-md sm:rounded-2xl"
      >
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-ink-soft press hover:bg-sunken"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
          <h2 id="forward-title" className="text-[16px] font-semibold text-ink">
            Forward to…
          </h2>
          <span className="ml-auto text-[12.5px] text-muted">
            {chosen.length ? `${chosen.length} of ${FORWARD_LIMIT}` : `Up to ${FORWARD_LIMIT} chats`}
          </span>
        </div>
        {/* The clamp is on the inner line: on the padded box, half a third line shows in the padding. */}
        <div className="mx-3 mt-3 shrink-0 rounded-lg border-l-[3px] border-brand bg-paper px-3 py-2">
          <p dir="auto" className="line-clamp-2 text-[13px] leading-snug text-ink-soft">
            {plainText(text)}
          </p>
        </div>
        <SearchBox value={query} onChange={setQuery} placeholder="Search chats" />
        <ul className="min-h-0 flex-1 overflow-y-auto py-1" aria-label="Chats">
          {shown.map((t) => {
            const on = chosen.includes(t.key);
            return (
              <li key={t.key}>
                <label
                  className={`flex cursor-pointer items-center gap-3 px-4 py-2 transition-colors hover:bg-paper ${
                    !on && full ? 'cursor-not-allowed opacity-50' : ''
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={!on && full}
                    onChange={() => toggle(t.key)}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40 ${
                      on ? 'border-brand bg-brand text-white' : 'border-line-strong'
                    }`}
                  >
                    {on && <Icon name="check" className="h-3.5 w-3.5" />}
                  </span>
                  {t.avatar}
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-[15px] text-ink">{t.title}</span>
                    {t.subtitle && <span className="block truncate text-[12.5px] text-muted">{t.subtitle}</span>}
                  </span>
                </label>
              </li>
            );
          })}
          {shown.length === 0 && <ListNote>No chat matches “{query.trim()}”.</ListNote>}
        </ul>
        <div className="flex shrink-0 items-center gap-3 border-t border-line bg-paper px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <p role={error ? 'alert' : undefined} className={`min-w-0 flex-1 truncate text-[13px] ${error ? 'text-brick' : 'text-muted'}`}>
            {error ??
              (chosen.length
                ? targets
                    .filter((t) => chosen.includes(t.key))
                    .map((t) => t.title)
                    .join(', ')
                : 'Pick the chats to send it to')}
          </p>
          <button
            type="button"
            onClick={() => void send()}
            disabled={chosen.length === 0 || busy}
            aria-label="Forward"
            className="press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-[0_2px_6px_rgba(8,126,77,0.3)] hover:bg-brand-deep disabled:opacity-40 disabled:shadow-none"
          >
            <Icon name="send" className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );
}

/** The list pane's view of every starred message, the latest starred first. */
export function StarredList({
  items,
  linkFor,
  onBack,
  onUnstar,
}: {
  items: MarkedMessage[];
  linkFor: (m: MarkedMessage) => string;
  onBack: () => void;
  onUnstar: (m: MarkedMessage) => void;
}) {
  return (
    <>
      <PaneHeader>
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to chats"
          className="-ml-2 rounded-full p-1.5 text-ink-soft press hover:bg-sunken"
        >
          <Icon name="back" className="h-5 w-5" />
        </button>
        <h1 className="font-display text-[22px] font-semibold text-ink">Starred messages</h1>
      </PaneHeader>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <ListNote>
            Nothing starred yet. Open a message's menu (the arrow on it, or a long press) and tap Star to keep it here.
          </ListNote>
        ) : (
          items.map((m) => (
            <div key={`${m.kind}:${m.message_id}`} className="group relative border-b border-line/70">
              <Link to={linkFor(m)} className="block px-4 py-3 pr-11 transition-colors hover:bg-paper">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[13px] font-medium text-ink">
                    {m.mine ? 'You' : m.chat_name}
                    {m.mine && m.chat.kind !== 'assistant' && <span className="text-muted"> ▸ {m.chat_name}</span>}
                  </span>
                  <span className="shrink-0 text-[12px] text-muted">{listTime(m.created_at)}</span>
                </div>
                <p dir="auto" className="mt-1 line-clamp-3 whitespace-pre-wrap text-[14px] leading-snug text-ink-soft">
                  {plainText(m.text)}
                </p>
              </Link>
              <button
                type="button"
                onClick={() => onUnstar(m)}
                aria-label="Unstar"
                title="Unstar"
                className="absolute right-2 top-3 rounded-full p-1.5 text-ochre press hover:bg-sunken"
              >
                <Icon name="star" className="h-4 w-4 fill-current" />
              </button>
            </div>
          ))
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- writing
/** The message box under a chat, with optional one-tap replies above it. */
export function Composer({
  onSend,
  disabled = false,
  error,
  quick = [],
}: {
  onSend: (text: string) => void;
  disabled?: boolean;
  error?: string | null;
  quick?: string[];
}) {
  const [draft, setDraft] = useState('');

  function submit(text: string) {
    if (!text.trim() || disabled) return;
    onSend(text);
    setDraft('');
  }

  return (
    <div className="shrink-0 border-t border-line bg-surface px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2.5 sm:px-4">
      {error && (
        <p role="alert" className="mb-1.5 text-[13px] text-brick">
          {error}
        </p>
      )}
      {quick.length > 0 && (
        // One scrolling row; hidden on very short screens (phones held sideways).
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [@media(max-height:480px)]:hidden">
          {quick.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => submit(q)}
              disabled={disabled}
              className="press shrink-0 whitespace-nowrap rounded-full border border-line-strong bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink-soft hover:border-brand hover:bg-brand-tint/40 hover:text-ink disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(draft);
        }}
        className="flex items-center gap-2"
      >
        {/* 16px text on phones: smaller makes iOS zoom in when the field is tapped. */}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a message"
          aria-label="Message"
          dir="auto"
          maxLength={1000}
          enterKeyHint="send"
          disabled={disabled}
          className="min-w-0 flex-1 rounded-full border border-line-strong bg-surface px-4 py-2.5 text-base text-ink outline-none transition-[border-color,box-shadow] placeholder:text-muted/70 focus:border-brand focus:ring-4 focus:ring-brand/12 disabled:opacity-60 sm:text-[15px]"
        />
        <button
          type="submit"
          disabled={!draft.trim() || disabled}
          aria-label="Send"
          className="press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-[0_2px_6px_rgba(8,126,77,0.3)] hover:bg-brand-deep disabled:opacity-40 disabled:shadow-none"
        >
          <Icon name="send" className="h-[18px] w-[18px]" />
        </button>
      </form>
    </div>
  );
}
