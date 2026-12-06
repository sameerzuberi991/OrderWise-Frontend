// Distributor demand overview: this week at a glance, orders per day, top products.
// Talks to the FastAPI backend (/analytics/summary, /analytics/orders-per-day, /analytics/top-products).
import { PKR, fmtDay } from '../format';
import { useApi } from '../useApi';
import { Card, CardHeader, EmptyState, ErrorState, Page, PageHeader, Skeleton, StatStrip } from '../components/ui';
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
    <Page>
      <PageHeader title="Demand" description="Orders from every shop, in the app and in the chat." />
      {error && <div className="mt-5"><ErrorState message={error} onRetry={retry} /></div>}

      {/* This week: three headline numbers, no chart needed. */}
      <div className="mt-7">
        <StatStrip
          items={[
            { label: 'Orders, last 7 days', value: summary.data ? summary.data.ordersThisWeek : null, icon: 'truck' },
            { label: 'Order value, last 7 days', value: summary.data ? PKR(summary.data.valueThisWeek) : null, icon: 'receipt' },
            { label: 'Shops that ordered', value: summary.data ? summary.data.activeRetailers : null, icon: 'store' },
          ]}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="p-5 sm:p-6">
          <CardHeader icon="chart" title="Orders per day" note="Last 14 days" />
          {days.data ? <DayBars days={days.data} /> : <Skeleton className="mt-6 h-48 w-full" />}
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader icon="tag" title="Top products" note="Pieces ordered, last 6 weeks" />
          {top.data === null ? (
            <Skeleton className="mt-6 h-48 w-full" />
          ) : top.data.length === 0 ? (
            <div className="mt-6"><EmptyState icon="chart" title="No orders yet" /></div>
          ) : (
            <TopList products={top.data} />
          )}
        </Card>
      </div>
    </Page>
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
          {days.map((d, i) => (
            <div key={d.day} tabIndex={0} aria-label={`${fmtDay(d.day)}: ${d.orders} orders`}
              className="group relative flex h-full flex-1 items-end justify-center outline-none">
              <div
                className="bar-grow w-full max-w-[22px] origin-bottom rounded-t-md bg-pine transition-[opacity,background-color] group-hover:bg-brand group-focus:bg-brand"
                style={{ height: d.orders ? `${(d.orders / max) * 100}%` : '2px', opacity: d.orders ? undefined : 0.35, animationDelay: `${i * 30}ms` }}
              />
              <div className="pointer-events-none absolute bottom-full z-10 mb-1.5 hidden whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[12px] text-white shadow-pop group-hover:block group-focus:block">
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
    <ol className="mt-6 space-y-4">
      {products.map((p, i) => (
        <li key={p.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-ink-soft"><span className="tnum mr-2 text-muted">{i + 1}</span>{p.name}</span>
            <span className="tnum shrink-0 font-medium text-ink">{p.quantity.toLocaleString('en-PK')}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
            <div className="bar-fill h-full origin-left rounded-full bg-pine" style={{ width: `${(p.quantity / max) * 100}%`, animationDelay: `${i * 60}ms` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}
