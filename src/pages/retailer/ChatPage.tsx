import { Fragment, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useChat } from '../../chat';
import type { ChatStatus, PendingMessage } from '../../chat';
import { BUTTON, Icon, Kicker, LiveDot, Skeleton } from '../../components/ui';
import type { ChatMessage } from '../../types';

// The retailer's chat with the ordering agent. They type an order the way they
// would say it (English, Urdu or Roman Urdu); the agent replies with a priced
// quote, and nothing is ordered until they answer "haan".

const QUICK = ['2 carton surf chahiye', 'haan', 'nahi', 'mera khata batao', 'wohi pichla order bhej do'];

const STATUS: Record<ChatStatus, { label: string; tone: 'pine' | 'brick' }> = {
  live: { label: 'connected', tone: 'pine' },
  connecting: { label: 'connecting', tone: 'pine' },
  offline: { label: 'reconnecting', tone: 'brick' },
};

/** The agent writes *bold* and ~struck-out~ (a list price an offer lowered). */
function formatted(text: string): ReactNode[] {
  return text.split(/(\*[^*\n]+\*|~[^~\n]+~)/g).map((part, i) => {
    if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) return <strong key={i}>{part.slice(1, -1)}</strong>;
    if (part.length > 2 && part.startsWith('~') && part.endsWith('~')) {
      return <s key={i} className="opacity-60">{part.slice(1, -1)}</s>;
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function time(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function Bubble({ message }: { message: ChatMessage }) {
  const mine = message.direction === 'in';
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div
        dir="auto"
        className={`fade max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed [overflow-wrap:anywhere] sm:max-w-[75%] lg:max-w-[68%] ${
          mine ? 'rounded-br-md bg-ink text-paper' : 'rounded-bl-md border border-line bg-paper text-ink'
        }`}
      >
        {mine ? message.text : formatted(message.text)}
        <div className={`mt-1 text-right text-[11px] ${mine ? 'text-paper/60' : 'text-muted'}`}>{time(message.created_at)}</div>
      </div>
    </div>
  );
}

function PendingBubble({ message, onRetry }: { message: PendingMessage; onRetry: (id: string) => void }) {
  return (
    <div className="flex flex-col items-end gap-1">
      <div
        dir="auto"
        className={`max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-br-md px-3.5 py-2.5 text-[14px] leading-relaxed [overflow-wrap:anywhere] sm:max-w-[75%] lg:max-w-[68%] ${
          message.failed ? 'border border-brick bg-brick-tint text-ink' : 'bg-ink/70 text-paper'
        }`}
      >
        {message.text}
      </div>
      {message.failed ? (
        <button type="button" onClick={() => onRetry(message.id)} className="text-[12px] font-medium text-brick hover:underline">
          Not sent · Retry
        </button>
      ) : (
        <span className="text-[11px] text-muted">sending…</span>
      )}
    </div>
  );
}

function Typing() {
  return (
    <div className="flex justify-start" aria-label="The agent is replying">
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-line bg-paper px-3.5 py-3">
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

export default function ChatPage() {
  const { messages, pending, status, loaded, error, send, retry } = useChat();
  const [draft, setDraft] = useState('');
  const scrolledOnce = useRef(false);

  const last = messages.length ? messages[messages.length - 1] : undefined;
  // Waiting for the agent: something is still sending, or the latest stored message is the retailer's.
  const waiting =
    pending.some((p) => !p.failed) ||
    (last?.direction === 'in' && Date.now() - new Date(last.created_at).getTime() < 60_000);

  useEffect(() => {
    if (!loaded) return;
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: scrolledOnce.current ? 'smooth' : 'auto' });
    scrolledOnce.current = true;
  }, [loaded, messages.length, pending.length, waiting]);

  function submit(text: string) {
    if (!text.trim()) return;
    send(text);
    setDraft('');
  }

  const { label, tone } = STATUS[status];

  return (
    // The page scrolls as a whole and the composer sticks to the bottom of the screen, so
    // nothing depends on a guessed header height; --shell-header is the real one (App.tsx).
    <div className="mx-auto flex min-h-[calc(100dvh-var(--shell-header,4rem))] w-full max-w-3xl flex-col px-3 pt-4 sm:px-6 sm:pt-7 lg:px-8">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Kicker>Chat with your distributor</Kicker>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink sm:mt-2 sm:text-3xl">Order by chat</h1>
          <p className="mt-1 text-[13px] leading-snug text-muted sm:text-[14px]">
            Type the way you normally would: English, Urdu or Roman Urdu. Nothing is ordered until you say{' '}
            <span className="font-medium text-ink">haan</span>.
          </p>
        </div>
        <div className="shrink-0 pt-0.5">
          <LiveDot label={label} tone={tone} />
        </div>
      </header>

      <section
        aria-label="Messages"
        aria-live="polite"
        className="mt-4 flex flex-1 flex-col gap-2.5 rounded-xl border border-line bg-surface p-3 sm:mt-5 sm:p-5"
      >
        {!loaded ? (
          <div className="space-y-3" role="status" aria-label="Loading">
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="ml-auto h-10 w-1/2" />
            <Skeleton className="h-16 w-3/4" />
          </div>
        ) : messages.length === 0 && pending.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
            <Icon name="chat" className="h-8 w-8 text-brand" />
            <p className="mt-3 text-[15px] font-medium text-ink">Say salaam, or type your order</p>
            <p className="mt-1 max-w-sm text-sm text-muted">
              For example: <span className="font-medium text-ink-soft">2 carton surf excel aur ek carton dalda</span>. You
              get the price first, then confirm.
            </p>
          </div>
        ) : (
          <>
            {messages.map((m) => (
              <Bubble key={m.id} message={m} />
            ))}
            {pending.map((p) => (
              <PendingBubble key={p.id} message={p} onRetry={retry} />
            ))}
            {waiting && <Typing />}
          </>
        )}
      </section>

      <div className="sticky bottom-0 z-10 -mx-3 mt-3 border-t border-line bg-paper/95 px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        {error && (
          <p role="alert" className="mb-2 text-[13px] text-brick">
            {error}
          </p>
        )}

        {/* Quick replies: one scrolling row; hidden on very short screens (phones held sideways). */}
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [@media(max-height:480px)]:hidden">
          {QUICK.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => submit(q)}
              className="shrink-0 whitespace-nowrap rounded-full border border-line-strong bg-surface px-3 py-1.5 text-[12px] font-medium text-ink-soft transition-colors hover:border-brand hover:text-ink"
            >
              {q}
            </button>
          ))}
        </div>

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
            className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-base text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-brand sm:px-4 sm:py-3 sm:text-[15px]"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Send"
            className={`${BUTTON.primary} h-11 w-11 shrink-0 px-0 sm:h-[46px] sm:w-[46px]`}
          >
            <Icon name="send" className="h-[18px] w-[18px]" />
          </button>
        </form>
      </div>
    </div>
  );
}
