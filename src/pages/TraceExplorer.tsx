// Distributor: the trace explorer. Every engine and reconciliation decision is logged as a trace;
// this lists them with filters and opens one in full (inputs, rules fired, outcome, explanation,
// model and prompt version). Talks to the FastAPI backend (GET /traces, GET /traces/{id}).
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../useApi';
import { BUTTON, Badge, Card, EmptyState, ErrorState, Icon, Page, PageHeader, Skeleton, inputCls } from '../components/ui';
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
  const activeFilters = FILTERS.filter((f) => params.get(f)).length;

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'id') next.delete('id');
    setParams(next, { replace: key !== 'id' });
    // On a phone the detail opens above the list: bring it into view.
    if (key === 'id' && value && window.matchMedia('(max-width: 1023px)').matches) window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Page>
      <PageHeader
        title="Trace explorer"
        description="Every price, offer, reminder and invoice check, with the facts it was based on and the explanation the shop saw."
        actions={
          activeFilters > 0 && (
            <button type="button" className={BUTTON.ghost} onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              <Icon name="close" className="h-4 w-4" />
              Clear filters ({activeFilters})
            </button>
          )
        }
      />

      <Card as="div" className="mt-7 grid grid-cols-2 gap-3 p-4 sm:p-5 lg:grid-cols-4">
        <Filter label="Kind" value={params.get('kind') ?? ''} onChange={(v) => setParam('kind', v)}
          options={[['engine', 'Engine'], ['reconciliation', 'Invoice checks']]} />
        <Filter label="Decision" value={params.get('action') ?? ''} onChange={(v) => setParam('action', v)}
          options={(page.data?.actions ?? []).map((a) => [a, label(a)])} />
        <Filter label="Shop" value={params.get('retailer_id') ?? ''} onChange={(v) => setParam('retailer_id', v)}
          options={(shops.data ?? []).map((s) => [String(s.id), s.name])} />
        <label className="block min-w-0">
          <span className="text-[13px] font-medium text-ink-soft">Day</span>
          <input type="date" className={`${inputCls} mt-1.5`} value={params.get('on') ?? ''}
            onChange={(e) => setParam('on', e.target.value || null)} />
        </label>
      </Card>

      {page.error && <div className="mt-5"><ErrorState message={page.error} onRetry={page.reload} /></div>}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-start">
        <section aria-label="Decisions" className="min-w-0">
          <p className="mb-2 text-[13px] text-muted">
            {page.data ? `${page.data.total.toLocaleString('en-PK')} decisions${page.data.total > page.data.traces.length ? `, newest ${page.data.traces.length} shown` : ''}` : ' '}
          </p>
          {page.data === null && page.error ? null : page.data === null ? (
            <Card as="div" className="space-y-2 p-4">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
            </Card>
          ) : page.data && page.data.traces.length === 0 ? (
            <EmptyState icon="book" title="No decisions match" hint="Clear a filter, or place an order in the chat to make one."
              action={activeFilters > 0 && (
                <button type="button" className={BUTTON.secondary} onClick={() => setParams(new URLSearchParams(), { replace: true })}>Clear filters</button>
              )} />
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
              {page.data?.traces.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => setParam('id', t.id)} aria-current={selected === t.id}
                    className={`relative block w-full px-4 py-3.5 text-left transition-colors hover:bg-sunken/60 sm:px-5 ${selected === t.id ? 'bg-brand-tint/50' : ''}`}>
                    {selected === t.id && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-brand" />}
                    <Row trace={t} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Decision detail" className={`min-w-0 lg:sticky lg:top-8 ${selected ? 'order-first lg:order-none' : ''}`}>
          {selected ? <Detail key={selected} id={selected} onClose={() => setParam('id', null)} /> : (
            <div className="hidden lg:block">
              <EmptyState icon="trace" title="Pick a decision" hint="Choose one on the left to see the facts it was based on, the rules that fired and what the shop was told." />
            </div>
          )}
        </section>
      </div>
    </Page>
  );
}

function Filter({ label: name, value, onChange, options }: {
  label: string; value: string; onChange: (v: string | null) => void; options: string[][];
}) {
  return (
    <label className="block min-w-0">
      <span className="text-[13px] font-medium text-ink-soft">{name}</span>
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
  if (!data) return <Skeleton className="h-96 w-full rounded-2xl" />;
  return (
    <article className="drop rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-[22px] font-semibold text-ink">{label(data.action)}</h2>
          <p className="mt-0.5 text-[13px] text-muted">
            {data.retailer ?? 'No shop'} · {when(data.created_at)}{data.latency_ms != null ? ` · ${data.latency_ms} ms` : ''}
          </p>
        </div>
        <button type="button" onClick={onClose} className="press -mr-2 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-sunken hover:text-ink" aria-label="Close">
          <Icon name="close" className="h-5 w-5" />
        </button>
      </div>

      <h3 className="mt-6 text-[12.5px] font-medium text-muted">What the shop was told</h3>
      <p dir="auto" className="mt-2 whitespace-pre-line text-start text-[15px] text-ink">{data.explanation || '—'}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-muted">
        <Wording trace={data} />
        {data.prompt_version && <span className="tnum">{data.prompt_version}</span>}
      </div>

      <h3 className="mt-6 text-[12.5px] font-medium text-muted">Rules fired, in order</h3>
      {data.rules_fired.length ? (
        <ol className="mt-2 flex flex-wrap gap-1.5">
          {data.rules_fired.map((r, i) => (
            <li key={i} className="tnum rounded-lg bg-sunken px-2 py-0.5 font-mono text-[12px] text-ink-soft">{r}</li>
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
      <summary className="cursor-pointer list-none text-[12.5px] font-medium text-muted hover:text-ink">
        <Icon name="chevron" className="mr-1 inline h-3.5 w-3.5 -rotate-90 transition-transform group-open:rotate-0" />
        {title}
      </summary>
      <pre className="mt-2 max-h-96 overflow-auto rounded-xl bg-sunken p-3.5 font-mono text-[12px] leading-relaxed text-ink-soft">
        {JSON.stringify(value, null, 2)}
      </pre>
    </details>
  );
}
