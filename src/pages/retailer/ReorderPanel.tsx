import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, errorText } from '../../api';
import { BUTTON, ErrorState } from '../../components/ui';
import { PKR } from '../../format';
import { useApi } from '../../useApi';
import type { NewOrderRequest, PlaceOrderResponse, ReorderSuggestion } from '../../types';
import { Panel, PanelBody, PanelEmpty } from './Panel';
import { PlaceOrderResult } from './orderUi';

const MAX_QTY = 10_000; // the backend's per-line limit

interface Choice {
  picked: boolean;
  /** Raw input text, so the field can be cleared while typing. */
  qty: string;
}

function parseQty(raw: string): number | null {
  const n = Number(raw);
  return raw.trim() !== '' && Number.isInteger(n) && n > 0 && n <= MAX_QTY ? n : null;
}

const defaultChoice = (s: ReorderSuggestion): Choice => ({ picked: true, qty: String(s.quantity) });

interface ReorderPanelProps {
  refreshKey: number;
  onOrderPlaced: () => void;
}

// What to order again, each with the reason; order the ticked ones in one go.
export default function ReorderPanel({ refreshKey, onOrderPlaced }: ReorderPanelProps) {
  const suggestions = useApi<ReorderSuggestion[]>('/me/reorder-suggestions', refreshKey);
  const [choices, setChoices] = useState<Record<number, Choice>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PlaceOrderResponse | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Fresh suggestions (e.g. after an order) start again: all ticked, suggested quantities.
  useEffect(() => setChoices({}), [suggestions.data]);

  const choiceFor = (s: ReorderSuggestion): Choice => choices[s.product_id] ?? defaultChoice(s);
  const update = (s: ReorderSuggestion, patch: Partial<Choice>) =>
    setChoices((c) => ({ ...c, [s.product_id]: { ...(c[s.product_id] ?? defaultChoice(s)), ...patch } }));

  const wanted = (suggestions.data ?? [])
    .filter((s) => choiceFor(s).picked)
    .map((s) => ({ product_id: s.product_id, quantity: parseQty(choiceFor(s).qty) }));
  const invalid = wanted.some((w) => w.quantity === null);

  async function orderThese(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (wanted.length === 0 || invalid) return;
    const body: NewOrderRequest = {
      items: wanted.flatMap(({ product_id, quantity }) => (quantity === null ? [] : [{ product_id, quantity }])),
    };
    setBusy(true);
    setActionError(null);
    setResult(null);
    try {
      setResult(await api<PlaceOrderResponse>('/me/orders', { method: 'POST', body: JSON.stringify(body) }));
      onOrderPlaced();
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel icon="refresh" title="Reorder suggestions" busy={suggestions.loading}>
      <div aria-live="polite" className="*:mb-4">
        {result && <PlaceOrderResult result={result} onDismiss={() => setResult(null)} />}
        {actionError && <ErrorState message={actionError} />}
      </div>
      <PanelBody
        resource={suggestions}
        isEmpty={(l) => l.length === 0}
        empty={<PanelEmpty title="No suggestions yet" hint="Suggested reorders, with the reason for each, will appear here." />}
      >
        {(items) => (
          <form onSubmit={orderThese} noValidate>
            <ul className="divide-y divide-line">
              {items.map((s) => (
                <SuggestionRow
                  key={s.product_id}
                  s={s}
                  choice={choiceFor(s)}
                  onChange={(patch) => update(s, patch)}
                />
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[13px] text-muted">
                {invalid
                  ? `Enter a whole number from 1 to ${MAX_QTY.toLocaleString('en-PK')}.`
                  : `${wanted.length} of ${items.length} selected`}
              </span>
              <button type="submit" disabled={busy || wanted.length === 0 || invalid} className={BUTTON.primary}>
                {busy ? 'Placing order…' : 'Order these'}
              </button>
            </div>
          </form>
        )}
      </PanelBody>
    </Panel>
  );
}

interface SuggestionRowProps {
  s: ReorderSuggestion;
  choice: Choice;
  onChange: (patch: Partial<Choice>) => void;
}

function SuggestionRow({ s, choice, onChange }: SuggestionRowProps) {
  const [why, setWhy] = useState(false);
  const bad = choice.picked && parseQty(choice.qty) === null;
  const whyId = `why-${s.product_id}`;

  return (
    <li className="py-3 first:pt-0">
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          id={`pick-${s.product_id}`}
          checked={choice.picked}
          onChange={(e) => onChange({ picked: e.target.checked })}
          className="h-4 w-4 shrink-0 accent-brand"
        />
        <label htmlFor={`pick-${s.product_id}`} className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium text-ink">{s.name}</span>
          <span className="tnum block text-[12px] text-muted">{PKR(s.unit_price)} each</span>
        </label>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_QTY}
          step={1}
          value={choice.qty}
          disabled={!choice.picked}
          onChange={(e) => onChange({ qty: e.target.value })}
          aria-label={`Quantity of ${s.name}`}
          aria-invalid={bad}
          className={`tnum w-20 shrink-0 rounded-md border bg-paper px-2 py-1.5 text-right text-ink outline-none transition-colors focus:border-brand disabled:opacity-50 ${
            bad ? 'border-brick' : 'border-line'
          }`}
        />
      </div>
      <button
        type="button"
        onClick={() => setWhy((v) => !v)}
        aria-expanded={why}
        aria-controls={whyId}
        className="ml-7 mt-1 text-[12px] font-medium text-brand hover:text-brand-deep"
      >
        Why?
      </button>
      {why && (
        <p id={whyId} className="fade ml-7 mt-1 text-[13px] text-ink-soft">
          {s.explanation}
        </p>
      )}
    </li>
  );
}
