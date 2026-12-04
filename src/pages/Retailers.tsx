// Distributor: every shop's khata balance, and recording a payment received (a khata credit).
// Talks to the FastAPI backend (GET /retailers, POST /retailers/{id}/payments).
import { useState } from 'react';
import type { FormEvent } from 'react';
import { api, errorText } from '../api';
import { PKR } from '../format';
import { useApi } from '../useApi';
import { BUTTON, EmptyState, ErrorState, Icon, Kicker, Skeleton, inputCls, riseDelay } from '../components/ui';
import type { PaymentRecorded, RetailerAccount } from '../types';

export default function Retailers() {
  const { data, error, reload } = useApi<RetailerAccount[]>('/retailers');
  const [notice, setNotice] = useState<string | null>(null);
  const shops = data ?? [];
  const owed = shops.reduce((sum, r) => sum + Math.max(0, r.balance), 0);

  return (
    <div className="mx-auto max-w-5xl px-5 py-9 sm:px-8">
      <header>
        <Kicker>Retailers</Kicker>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight text-ink">Khata</h1>
        <p className="mt-1.5 text-[15px] text-muted">
          {data ? `${shops.length} shops · ${PKR(owed)} owed in all` : 'Loading…'}
        </p>
      </header>

      {notice && (
        <div role="status" className="fade mt-5 inline-flex items-center gap-2 rounded-lg border border-pine/25 bg-pine-tint/60 px-3 py-2 text-sm text-pine">
          <Icon name="check" className="h-4 w-4" />
          {notice}
        </div>
      )}
      {error && <div className="mt-5"><ErrorState message={error} onRetry={reload} /></div>}

      <section className="mt-7">
        {data === null && !error ? (
          <div className="space-y-2 rounded-xl border border-line bg-surface p-5">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : data && shops.length === 0 ? (
          <EmptyState icon="store" title="No retailers yet" hint="Shops appear here once they are added." />
        ) : (
          <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {shops.map((shop, idx) => (
              <ShopRow key={shop.id} shop={shop} idx={idx}
                onPaid={(paid) => { setNotice(`Recorded ${PKR(paid.amount)} from ${shop.name}. Balance now ${PKR(paid.balance)}.`); reload(); }} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function ShopRow({ shop, idx, onPaid }: { shop: RetailerAccount; idx: number; onPaid: (p: PaymentRecorded) => void }) {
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
      onPaid(paid);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const owes = shop.balance > 0;
  return (
    <div style={riseDelay(idx)} className="rise px-5 py-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium text-ink">{shop.name}</div>
          <div className="text-[12px] text-muted">
            {shop.area}
            <span className="tnum"> · {shop.phone}</span>
            {shop.segment === 'gold' && <span className="ml-1.5 rounded-full bg-ochre-tint px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ochre-deep">Gold</span>}
          </div>
        </div>
        <div className="text-right">
          <div className={`tnum text-[15px] font-semibold ${owes ? 'text-brick' : 'text-pine'}`}>{PKR(Math.abs(shop.balance))}</div>
          <div className="text-[11px] uppercase tracking-[0.12em] text-muted">{owes ? 'owes' : shop.balance < 0 ? 'in credit' : 'settled'}</div>
        </div>
        <button type="button" onClick={() => { setOpen((o) => !o); setError(null); }}
          className={open ? BUTTON.ghost : BUTTON.secondary} aria-expanded={open}>
          {open ? 'Cancel' : 'Record payment'}
        </button>
      </div>

      {open && (
        <form onSubmit={record} className="fade mt-3 flex flex-wrap items-end gap-3 rounded-lg bg-paper p-3">
          <label className="flex w-36 flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Amount (Rs)</span>
            <input autoFocus type="number" min="1" step="0.01" required value={amount}
              onChange={(e) => setAmount(e.target.value)} placeholder={owes ? String(shop.balance) : '1000'}
              className={`${inputCls} tnum`} />
          </label>
          <label className="flex min-w-[10rem] flex-1 flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Note (optional)</span>
            <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)}
              placeholder="Cash, cheque, bank transfer…" className={inputCls} />
          </label>
          <button type="submit" disabled={busy} className={BUTTON.primary}>
            {busy ? 'Saving…' : 'Save payment'}
          </button>
          {error && <p className="w-full text-sm text-brick">{error}</p>}
        </form>
      )}
    </div>
  );
}
