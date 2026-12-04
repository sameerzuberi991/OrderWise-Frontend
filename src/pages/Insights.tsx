// Distributor demand overview: this week at a glance, orders per day, top products.
// Talks to the FastAPI backend (/analytics/summary, /analytics/orders-per-day, /analytics/top-products).
import { PKR, fmtDay } from '../format';
import { useApi } from '../useApi';
import { EmptyState, ErrorState, Kicker, Skeleton } from '../components/ui';
import type { AnalyticsSummary, OrdersOnDay, TopProduct } from '../types';

export default function Insights() {
  const summary = useApi<AnalyticsSummary>('/analytics/summary');
  const days = useApi<OrdersOnDay[]>('/analytics/orders-per-day');
  const top = useApi<TopProduct[]>('/analytics/top-products');
  const error = summary.error ?? days.error ?? top.error;
  const retry = () => {
    summary.reload();
    days.reload();
    top.reload();
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-9 sm:px-8">
      <header>
        <Kicker>Insights</Kicker>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight text-ink">Demand</h1>
        <p className="mt-1.5 text-[15px] text-muted">Orders from every shop, in the app and in the chat.</p>
      </header>
      {error && <div className="mt-5"><ErrorState message={error} onRetry={retry} /></div>}

      {/* This week: three headline numbers, no chart needed. */}
      <div className="mt-8 grid grid-cols-1 border-y border-line sm:grid-cols-3 sm:divide-x sm:divide-line">
        <Tile label="Orders, last 7 days" value={summary.data ? String(summary.data.ordersThisWeek) : null} />
        <Tile label="Order value, last 7 days" value={summary.data ? PKR(summary.data.valueThisWeek) : null} />
        <Tile label="Shops that ordered" value={summary.data ? String(summary.data.activeRetailers) : null} />
      </div>

      <div className="mt-9 grid grid-cols-1 gap-8 lg:grid-cols-[1.6fr_1fr]">
        <section className="rounded-xl border border-line bg-surface p-6">
          <h2 className="text-sm font-semibold tracking-tight text-ink">Orders per day</h2>
          <p className="mt-0.5 text-[13px] text-muted">Last 14 days</p>
          {days.data ? <DayBars days={days.data} /> : <Skeleton className="mt-6 h-48 w-full" />}
        </section>

        <section className="rounded-xl border border-line bg-surface p-6">
          <h2 className="text-sm font-semibold tracking-tight text-ink">Top products</h2>
          <p className="mt-0.5 text-[13px] text-muted">Pieces ordered, last 6 weeks</p>
          {top.data === null ? (
            <Skeleton className="mt-6 h-48 w-full" />
          ) : top.data.length === 0 ? (
            <div className="mt-6"><EmptyState icon="chart" title="No orders yet" /></div>
          ) : (
            <TopList products={top.data} />
          )}
        </section>
      </div>
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0 py-4 sm:px-5 sm:first:pl-0">
      <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</div>
      {value === null ? <Skeleton className="mt-2 h-8 w-24" /> : <div className="tnum mt-1.5 text-3xl font-semibold text-ink">{value}</div>}
    </div>
  );
}

/** One series, so one hue and no legend; each bar shows its day and count on hover or focus. */
function DayBars({ days }: { days: OrdersOnDay[] }) {
  const max = Math.max(1, ...days.map((d) => d.orders));
  const busiest = days.reduce((a, b) => (b.orders > a.orders ? b : a), days[0]);
  return (
    <figure className="mt-6">
      <div className="relative h-48">
        {/* Recessive guide at the peak value; the baseline is the bottom border. */}
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-line" />
        <span className="tnum absolute -top-2.5 right-0 bg-surface pl-1 text-[11px] text-muted">{max}</span>
        <div className="absolute inset-0 flex items-end gap-[2px] border-b border-line-strong">
          {days.map((d) => (
            <div key={d.day} tabIndex={0} aria-label={`${fmtDay(d.day)}: ${d.orders} orders`}
              className="group relative flex h-full flex-1 items-end justify-center outline-none">
              <div
                className="w-full max-w-[18px] rounded-t-[4px] bg-pine transition-opacity group-hover:opacity-80 group-focus:opacity-80"
                style={{ height: d.orders ? `${(d.orders / max) * 100}%` : '2px', opacity: d.orders ? undefined : 0.35 }}
              />
              <div className="pointer-events-none absolute bottom-full mb-1.5 hidden whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[12px] text-paper group-hover:block group-focus:block">
                {fmtDay(d.day)} · <span className="tnum">{d.orders}</span> {d.orders === 1 ? 'order' : 'orders'}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-muted">
        <span>{fmtDay(days[0].day)}</span>
        <span>{fmtDay(days[days.length - 1].day)}</span>
      </div>
      <figcaption className="mt-3 text-[13px] text-ink-soft">
        Busiest day: {fmtDay(busiest.day)}, <span className="tnum">{busiest.orders}</span> orders.
      </figcaption>
      <table className="sr-only">
        <caption>Orders per day, last 14 days</caption>
        <thead><tr><th>Day</th><th>Orders</th></tr></thead>
        <tbody>{days.map((d) => <tr key={d.day}><td>{fmtDay(d.day)}</td><td>{d.orders}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}

function TopList({ products }: { products: TopProduct[] }) {
  const max = Math.max(1, ...products.map((p) => p.quantity));
  return (
    <ol className="mt-5 space-y-4">
      {products.map((p, i) => (
        <li key={p.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-ink-soft"><span className="tnum mr-2 text-muted">{i + 1}</span>{p.name}</span>
            <span className="tnum shrink-0 font-medium text-ink">{p.quantity.toLocaleString('en-PK')}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-pine" style={{ width: `${(p.quantity / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}
