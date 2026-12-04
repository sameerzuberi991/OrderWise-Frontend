// Distributor: the trace explorer. Every engine and reconciliation decision is logged as a trace;
// this lists them with filters and opens one in full (inputs, rules fired, outcome, explanation,
// model and prompt version). Talks to the FastAPI backend (GET /traces, GET /traces/{id}).
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../useApi';
import { Badge, EmptyState, ErrorState, Icon, Kicker, Skeleton, inputCls } from '../components/ui';
import type { RetailerAccount, TraceDetail, TracePage, TraceSummary } from '../types';

const FILTERS = ['kind', 'action', 'retailer_id', 'on'] as const;

/** "send_reminder" -> "Send reminder". */
const label = (action: string) => action.charAt(0).toUpperCase() + action.slice(1).replace(/_/g, ' ');

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-PK', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export default function TraceExplorer() {
  const [params, setParams] = useSearchParams();
  const query = new URLSearchParams();
  FILTERS.forEach((f) => { const v = params.get(f); if (v) query.set(f, v); });
  const page = useApi<TracePage>(`/traces?${query.toString()}`);
  const shops = useApi<RetailerAccount[]>('/retailers');
  const selected = params.get('id');

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'id') next.delete('id');
    setParams(next, { replace: key !== 'id' });
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-9 sm:px-8">
      <header>
        <Kicker>Decisions</Kicker>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight text-ink">Trace explorer</h1>
        <p className="mt-1.5 text-[15px] text-muted">
          Every price, offer, reminder and invoice check, with the facts it was based on and the explanation the shop saw.
        </p>
      </header>

      <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Filter label="Kind" value={params.get('kind') ?? ''} onChange={(v) => setParam('kind', v)}
          options={[['engine', 'Engine'], ['reconciliation', 'Invoice checks']]} />
        <Filter label="Decision" value={params.get('action') ?? ''} onChange={(v) => setParam('action', v)}
          options={(page.data?.actions ?? []).map((a) => [a, label(a)])} />
        <Filter label="Shop" value={params.get('retailer_id') ?? ''} onChange={(v) => setParam('retailer_id', v)}
          options={(shops.data ?? []).map((s) => [String(s.id), s.name])} />
        <label className="block min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Day</span>
          <input type="date" className={`${inputCls} mt-1.5`} value={params.get('on') ?? ''}
            onChange={(e) => setParam('on', e.target.value || null)} />
        </label>
      </div>

      {page.error && <div className="mt-5"><ErrorState message={page.error} onRetry={page.reload} /></div>}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <section aria-label="Decisions" className="min-w-0">
          <p className="mb-2 text-[13px] text-muted">
            {page.data ? `${page.data.total.toLocaleString('en-PK')} decisions${page.data.total > page.data.traces.length ? `, newest ${page.data.traces.length} shown` : ''}` : ' '}
          </p>
          {page.data === null && !page.error ? (
            <div className="space-y-2 rounded-xl border border-line bg-surface p-4">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : page.data && page.data.traces.length === 0 ? (
            <EmptyState icon="book" title="No decisions match" hint="Clear a filter, or place an order in the chat to make one." />
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {page.data?.traces.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => setParam('id', t.id)} aria-current={selected === t.id}
                    className={`block w-full px-4 py-3 text-left transition-colors hover:bg-line/40 ${selected === t.id ? 'bg-brand-tint/50' : ''}`}>
                    <Row trace={t} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Decision detail" className={`min-w-0 ${selected ? 'order-first lg:order-none' : ''}`}>
          {selected ? <Detail id={selected} onClose={() => setParam('id', null)} /> : (
            <div className="hidden rounded-xl border border-dashed border-line-strong p-10 text-center text-sm text-muted lg:block">
              Choose a decision to see what it was based on.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Filter({ label: name, value, onChange, options }: {
  label: string; value: string; onChange: (v: string | null) => void; options: string[][];
}) {
  return (
    <label className="block min-w-0">
      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{name}</span>
      <select className={`${inputCls} mt-1.5`} value={value} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">All</option>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  );
}

function Wording({ trace }: { trace: TraceSummary }) {
  return trace.model ? <Badge tone="brand">{trace.model}</Badge> : <Badge tone="muted">template</Badge>;
}

function Row({ trace }: { trace: TraceSummary }) {
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 truncate text-sm font-medium text-ink">
          {label(trace.action)}{trace.retailer ? <span className="font-normal text-muted"> · {trace.retailer}</span> : null}
        </span>
        <span className="tnum shrink-0 text-[12px] text-muted">{when(trace.created_at)}</span>
      </div>
      <p dir="auto" className="mt-1 line-clamp-2 text-start text-[13px] text-ink-soft">{trace.explanation || <span className="text-muted">No explanation needed</span>}</p>
    </>
  );
}

function Detail({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, error, reload } = useApi<TraceDetail>(`/traces/${id}`);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Skeleton className="h-96 w-full" />;
  return (
    <article className="fade rounded-xl border border-line bg-surface p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight text-ink">{label(data.action)}</h2>
          <p className="mt-0.5 text-[13px] text-muted">
            {data.retailer ?? 'No shop'} · {when(data.created_at)}{data.latency_ms != null ? ` · ${data.latency_ms} ms` : ''}
          </p>
        </div>
        <button type="button" onClick={onClose} className="rounded-md p-1 text-muted hover:bg-line/60 hover:text-ink lg:hidden" aria-label="Close">
          <Icon name="chevron" className="h-5 w-5 rotate-180" />
        </button>
      </div>

      <h3 className="mt-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">What the shop was told</h3>
      <p dir="auto" className="mt-2 whitespace-pre-line text-start text-[15px] text-ink">{data.explanation || '—'}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-muted">
        <Wording trace={data} />
        {data.prompt_version && <span className="tnum">{data.prompt_version}</span>}
      </div>

      <h3 className="mt-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Rules fired, in order</h3>
      {data.rules_fired.length ? (
        <ol className="mt-2 flex flex-wrap gap-1.5">
          {data.rules_fired.map((r, i) => (
            <li key={i} className="tnum rounded-md bg-line/60 px-2 py-0.5 font-mono text-[12px] text-ink-soft">{r}</li>
          ))}
        </ol>
      ) : <p className="mt-2 text-sm text-muted">None</p>}

      <Json title="Outcome" value={data.outcome} open />
      <Json title="Inputs (everything the decision was based on)" value={data.inputs} />
    </article>
  );
}

function Json({ title, value, open = false }: { title: string; value: unknown; open?: boolean }) {
  return (
    <details open={open} className="group mt-6">
      <summary className="cursor-pointer list-none text-[11px] font-semibold uppercase tracking-[0.14em] text-muted hover:text-ink">
        <Icon name="chevron" className="mr-1 inline h-3.5 w-3.5 -rotate-90 transition-transform group-open:rotate-0" />
        {title}
      </summary>
      <pre className="mt-2 max-h-96 overflow-auto rounded-lg bg-paper p-3 font-mono text-[12px] leading-relaxed text-ink-soft">
        {JSON.stringify(value, null, 2)}
      </pre>
    </details>
  );
}
