// Distributor: every shop's khata balance, and recording a payment received (a khata credit).
// Talks to the FastAPI backend (GET /retailers, POST /retailers/{id}/payments).
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { api, errorText } from '../api';
import { PKR } from '../format';
import { useApi } from '../useApi';
import { BUTTON, Badge, Card, EmptyState, ErrorState, Field, Icon, Notice, Page, PageHeader, Skeleton, StatStrip, inputCls, riseDelay } from '../components/ui';
import type { PaymentRecorded, RetailerAccount } from '../types';

export default function Retailers() {
  const { data, error, reload } = useApi<RetailerAccount[]>('/retailers');
  const [query, setQuery] = useState('');
  const shops = data ?? [];
  const owed = shops.reduce((sum, r) => sum + Math.max(0, r.balance), 0);
  const owing = shops.filter((r) => r.balance > 0).length;
  const q = query.trim().toLowerCase();
  const shown = q
    ? shops.filter((r) => `${r.name} ${r.area} ${r.phone}`.toLowerCase().includes(q))
    : shops;

  return (
    <Page>
      <PageHeader title="Khata" description="What every shop owes you, and the payments you've received." />

      <div className="mt-7">
        <StatStrip
          items={[
            { label: 'Owed to you', value: data ? PKR(owed) : null, tone: owed > 0 ? 'brick' : 'pine', icon: 'book' },
            { label: 'Shops with a balance', value: data ? owing : null, icon: 'store' },
            { label: 'Shops', value: data ? shops.length : null, icon: 'chats' },
          ]}
        />
      </div>

      <div className="mt-6 space-y-3 empty:hidden" aria-live="polite">
        {error && <ErrorState message={error} onRetry={reload} />}
      </div>

      <section className="mt-6" aria-label="Shops">
        <div className="mb-4 max-w-md">
          <label className="relative block">
            <span className="sr-only">Search shops</span>
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by shop, area or number"
              className={`${inputCls} pl-10`}
            />
          </label>
        </div>

        {data === null && error ? null : data === null ? (
          <Card as="div" className="space-y-2 p-5">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </Card>
        ) : data && shops.length === 0 ? (
          <EmptyState icon="store" title="No retailers yet" hint="Shops appear here once they are added." />
        ) : data && shown.length === 0 ? (
          <EmptyState icon="search" title="No shop matches" hint={`Nothing matches “${query.trim()}”. Try part of the name or the area.`}
            action={<button type="button" className={BUTTON.secondary} onClick={() => setQuery('')}>Clear search</button>} />
        ) : (
          <Card as="div" className="divide-y divide-line overflow-hidden">
            {shown.map((shop, idx) => (
              <ShopRow key={shop.id} shop={shop} idx={idx} onPaid={reload} />
            ))}
          </Card>
        )}
      </section>
    </Page>
  );
}

function ShopRow({ shop, idx, onPaid }: { shop: RetailerAccount; idx: number; onPaid: () => void }) {
  const [saved, setSaved] = useState<string | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function record(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError('Enter an amount above zero.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const paid = await api<PaymentRecorded>(`/retailers/${shop.id}/payments`, {
        method: 'POST',
        body: JSON.stringify({ amount: value, note: note.trim() || null }),
      });
      setOpen(false);
      setAmount('');
      setNote('');
      // Confirm right here, next to the shop, and give focus back to the button.
      setSaved(`Recorded ${PKR(paid.amount)}. Balance now ${PKR(paid.balance)}.`);
      toggle.current?.focus();
      onPaid();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const owes = shop.balance > 0;
  const initials = shop.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <div style={riseDelay(idx)} className={`rise px-4 py-4 transition-colors sm:px-5 ${open ? 'bg-sunken/50' : 'hover:bg-sunken/40'}`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <span aria-hidden="true" className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sunken text-[13px] font-semibold text-ink-soft sm:flex">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate font-medium text-ink">{shop.name}</span>
            {shop.segment === 'gold' && <Badge tone="ochre">Gold</Badge>}
          </div>
          <div className="mt-0.5 truncate text-[13px] text-muted">
            {shop.area}
            <span className="tnum"> · {shop.phone}</span>
          </div>
        </div>
        <div className="text-right">
          <div className={`tnum text-[16px] font-semibold ${owes ? 'text-brick' : 'text-pine'}`}>{PKR(Math.abs(shop.balance))}</div>
          <div className="text-[12px] text-muted">{owes ? 'owes you' : shop.balance < 0 ? 'in credit' : 'settled'}</div>
        </div>
        <button ref={toggle} type="button" onClick={() => { setOpen((o) => !o); setError(null); setSaved(null); }}
          className={`${open ? BUTTON.ghost : BUTTON.secondary} w-full sm:w-auto`} aria-expanded={open}>
          {open ? 'Cancel' : (
            <>
              <Icon name="plus" className="h-4 w-4" />
              Record payment
            </>
          )}
        </button>
      </div>

      {saved && !open && (
        <div className="mt-3"><Notice onDismiss={() => setSaved(null)}>{saved}</Notice></div>
      )}

      {open && (
        <form onSubmit={record} className="drop mt-4 grid grid-cols-1 gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-end">
          <Field label="Amount (Rs)">
            <input autoFocus type="number" min="1" step="0.01" required value={amount}
              onChange={(e) => setAmount(e.target.value)} placeholder={owes ? String(shop.balance) : '1000'}
              className={`${inputCls} tnum`} />
          </Field>
          <Field label="Note (optional)">
            <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)}
              placeholder="Cash, cheque, bank transfer…" className={inputCls} />
          </Field>
          <button type="submit" disabled={busy} className={`${BUTTON.brand} min-h-[46px]`}>
            {busy ? 'Saving…' : 'Save payment'}
          </button>
          {error && <p className="text-sm text-brick-deep sm:col-span-3">{error}</p>}
        </form>
      )}
    </div>
  );
}
