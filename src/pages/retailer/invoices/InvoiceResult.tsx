import { useState } from 'react';
import type { FormEvent } from 'react';
import { api, errorText } from '../../../api';
import { Badge, BUTTON, ErrorState, Icon } from '../../../components/ui';
import { PKR, fmtQty } from '../../../format';
import type { InvoiceDetail, InvoiceLine, ReconciliationResult } from '../../../types';
import { orderLabel } from '../orderUi';
import OrderPicker from './OrderPicker';
import { OUTCOME_LABEL, plural } from './invoiceUi';

const money = (n: number | null): string => (n === null ? '—' : PKR(n));

interface InvoiceResultProps {
  invoice: InvoiceDetail;
  onChange: (next: InvoiceDetail) => void;
}

// The reconciliation result: summary, totals, the matched order, then every line.
export default function InvoiceResult({ invoice, onChange }: InvoiceResultProps) {
  const { totals, lines, results } = invoice;
  const byLine = new Map<number, ReconciliationResult[]>();
  for (const r of results) {
    if (r.invoice_line_id !== null) byLine.set(r.invoice_line_id, [...(byLine.get(r.invoice_line_id) ?? []), r]);
  }
  const wholeOrder = results.filter((r) => r.invoice_line_id === null);

  return (
    <div className="space-y-6">
      <section aria-label="Summary" className="rounded-xl border border-line bg-surface p-5 sm:p-6">
        <p className={`text-xl font-semibold tracking-tight ${totals.flagged > 0 ? 'text-brick-deep' : 'text-pine'}`}>
          {totals.flagged === 0
            ? `Everything matches · ${plural(totals.matched, 'line')}`
            : `${totals.matched === 0 ? 'No lines match' : plural(totals.matched, 'line matches', 'lines match')} · ${plural(totals.flagged, 'difference')}`}
        </p>
        <dl className="mt-4 grid grid-cols-3 divide-x divide-line border-y border-line">
          <Total label="Invoice total" value={money(totals.invoice_total)} />
          <Total label="Order total" value={money(totals.order_total)} />
          <Total label="Khata charged" value={money(totals.khata_charged)} />
        </dl>
        <MatchedOrder invoice={invoice} onChange={onChange} />
      </section>

      <section aria-label="Invoice lines">
        <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
          Invoice lines · {lines.length}
        </h2>
        {lines.length === 0 ? (
          <p className="text-sm text-muted">This invoice has no lines.</p>
        ) : (
          <ul className="space-y-2.5">
            {lines.map((l) => (
              <LineCard key={l.id} line={l} results={byLine.get(l.id) ?? []} />
            ))}
          </ul>
        )}
      </section>

      {wholeOrder.length > 0 && (
        <section aria-label="Whole order">
          <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Whole order</h2>
          <ul className="space-y-2.5">
            {wholeOrder.map((r) => (
              <li key={r.id} className={cardTone(r.result !== 'matched')}>
                <ResultNote result={r} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 px-2 py-3 first:pl-0 sm:px-4">
      <dt className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted sm:text-[11px]">{label}</dt>
      <dd className="tnum mt-1 truncate text-[15px] font-semibold text-ink sm:text-xl">{value}</dd>
    </div>
  );
}

const cardTone = (flagged: boolean): string =>
  `rounded-lg border px-4 py-3 ${flagged ? 'border-brick/30 bg-brick-tint/40' : 'border-pine/25 bg-pine-tint/40'}`;

function LineCard({ line, results }: { line: InvoiceLine; results: ReconciliationResult[] }) {
  const flagged = results.some((r) => r.result !== 'matched');
  return (
    <li className={results.length === 0 ? 'rounded-lg border border-line bg-surface px-4 py-3' : cardTone(flagged)}>
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div className="min-w-0 flex-1">
          <p className="break-words text-[15px] font-medium text-ink">{line.description}</p>
          {line.product_name && line.product_name !== line.description && (
            <p className="text-[12px] text-muted">Matched product: {line.product_name}</p>
          )}
        </div>
        <p className="tnum shrink-0 text-[13px] text-ink-soft">
          {fmtQty(line.quantity)} × {money(line.unit_price)} = <span className="font-medium text-ink">{money(line.line_total)}</span>
        </p>
      </div>
      {results.map((r) => (
        <div key={r.id} className="mt-2">
          <ResultNote result={r} />
        </div>
      ))}
    </li>
  );
}

function ResultNote({ result }: { result: ReconciliationResult }) {
  const flagged = result.result !== 'matched';
  return (
    <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:gap-2.5">
      <Badge tone={flagged ? 'brick' : 'pine'}>
        <Icon name={flagged ? 'alert' : 'check'} className="h-3.5 w-3.5" />
        {OUTCOME_LABEL[result.result]}
      </Badge>
      <div className="min-w-0">
        <p className="text-[14px] text-ink-soft">{result.explanation}</p>
        {flagged && result.trace_id && (
          <p className="mt-0.5 break-all font-mono text-[10px] text-muted">trace {result.trace_id}</p>
        )}
      </div>
    </div>
  );
}

// Which order the invoice was matched to, and a control to match another one.
function MatchedOrder({ invoice, onChange }: InvoiceResultProps) {
  const [open, setOpen] = useState(invoice.order === null);
  const [choice, setChoice] = useState<number | null>(invoice.order_id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function rematch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const next = await api<InvoiceDetail>(`/me/invoices/${invoice.id}/reconcile`, {
        method: 'POST',
        body: JSON.stringify({ order_id: choice }),
      });
      onChange(next);
      setChoice(next.order_id);
      setOpen(next.order === null);
      setNotice(next.order ? `Matched again against order #${next.order.id}.` : 'Matched again: no matching order was found.');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4">
      {invoice.order ? (
        <p className="text-[14px] text-ink-soft">
          Matched to <span className="font-medium text-ink">order {orderLabel(invoice.order)}</span>
        </p>
      ) : (
        <p className="text-[14px] font-medium text-brick-deep">No matching order was found for this invoice. Pick the order it belongs to.</p>
      )}

      <div aria-live="polite" className="*:mt-3">
        {notice && <p className="text-[13px] text-pine">{notice}</p>}
        {error && <ErrorState message={error} />}
      </div>

      {open ? (
        <form onSubmit={rematch} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <OrderPicker label="Match against" value={choice} onChange={setChoice} noneLabel="Best match (automatic)" disabled={busy} />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={BUTTON.primary}>
              {busy ? 'Matching…' : 'Match'}
            </button>
            {invoice.order && (
              <button type="button" onClick={() => setOpen(false)} disabled={busy} className={BUTTON.ghost}>
                Cancel
              </button>
            )}
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className={`${BUTTON.secondary} mt-3`}>
          Match against a different order
        </button>
      )}
    </div>
  );
}
