// Distributor order desk: incoming orders by route, fulfil, stock sidebar.
// Talks to the FastAPI backend (/orders, /orders/products).
import { useEffect, useState } from 'react';
import { api, errorText } from '../api';
import { PKR, fmtDate, expiryStatus } from '../format';
import type { ExpiryTone } from '../format';
import { BUTTON_SM, Badge, Card, CardHeader, EmptyState, ErrorState, Icon, LiveDot, Page, PageHeader, Segmented, Skeleton, StatStrip, riseDelay } from '../components/ui';
import type { DeskOrder, FulfilResponse, StockLevel } from '../types';

const STOCK_TONE: Partial<Record<ExpiryTone, string>> = {
  brick: 'bg-brick-tint text-brick-deep',
  ochre: 'bg-ochre-tint text-ochre-deep',
};

export default function Distributor() {
  const [orders, setOrders] = useState<DeskOrder[] | null>(null);
  const [products, setProducts] = useState<StockLevel[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fulfilling, setFulfilling] = useState<number | null>(null);
  // Kept apart from `error` so the next successful poll doesn't wipe it.
  const [actionError, setActionError] = useState<string | null>(null);
  const [view, setView] = useState<'pending' | 'done' | 'all'>('pending');

  async function load() {
    try {
      const [o, p] = await Promise.all([
        api<DeskOrder[]>('/orders'),
        api<StockLevel[]>('/orders/products'),
      ]);
      setOrders(o);
      setProducts(p);
      setError(null);
    } catch (err) {
      setError(errorText(err));
    }
  }

  // DEMO: 5-second polling — new chat orders appear "live" on the projector.
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  async function fulfill(id: number) {
    setFulfilling(id);
    setActionError(null);
    try {
      await api<FulfilResponse>(`/orders/${id}/fulfill`, { method: 'POST' });
    } catch (err) {
      setActionError(errorText(err)); // e.g. 409: already fulfilled elsewhere
    } finally {
      setFulfilling(null);
    }
    load();
  }

  const list = orders || [];
  const pending = list.filter((o) => o.status === 'pending');
  const fulfilled = list.filter((o) => o.status !== 'pending');
  const pendingValue = pending.reduce((s, o) => s + o.total, 0);
  const shown = view === 'pending' ? pending : view === 'done' ? fulfilled : list;
  const byArea: Record<string, DeskOrder[]> = {};
  for (const o of shown) (byArea[o.area] ||= []).push(o);

  return (
    <Page>
      <PageHeader
        title="Incoming orders"
        description={
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            Grouped by delivery route
            <LiveDot label="Updates every 5 seconds" />
          </span>
        }
      />

      <div aria-live="polite" className="mt-5 space-y-3 empty:hidden">
        {actionError && (
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1"><ErrorState message={actionError} /></div>
            <button type="button" onClick={() => setActionError(null)} className={BUTTON_SM.ghost}>Dismiss</button>
          </div>
        )}
        {error && <ErrorState message={error} onRetry={load} />}
      </div>

      <div className="mt-7">
        <StatStrip
          items={[
            { label: 'Pending', value: orders ? pending.length : null, tone: pending.length ? 'brick' : 'ink', icon: 'clock' },
            { label: 'Fulfilled', value: orders ? fulfilled.length : null, tone: 'pine', icon: 'check' },
            { label: 'Pending value', value: orders ? PKR(pendingValue) : null, icon: 'receipt' },
          ]}
        />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_19rem] xl:gap-10">
        <div className="min-w-0 space-y-7">
          <div className="max-w-sm">
            <Segmented
              label="Show orders"
              value={view}
              onChange={setView}
              options={[
                { value: 'pending', label: `Pending${orders ? ` (${pending.length})` : ''}` },
                { value: 'done', label: 'Fulfilled' },
                { value: 'all', label: 'All' },
              ]}
            />
          </div>

          {orders === null && <OrdersSkeleton />}

          {orders !== null && shown.length === 0 && (
            <EmptyState
              icon="truck"
              title={view === 'pending' ? 'Nothing waiting' : view === 'done' && list.length > 0 ? 'Nothing fulfilled yet' : 'No orders yet'}
              hint={
                view === 'pending'
                  ? 'Every order is fulfilled. New chat orders land here as soon as a shop confirms.'
                  : view === 'done' && list.length > 0
                    ? 'Orders you fulfil from the Pending tab show up here.'
                    : 'When a retailer confirms an order in the chat, it lands here in real time.'
              }
            />
          )}

          {Object.entries(byArea).map(([area, areaOrders]) => (
            <section key={`${view}-${area}`} aria-label={area} className="fade">
              <div className="mb-3 flex items-center gap-2.5">
                <Icon name="pin" className="h-4 w-4 text-brand" />
                <h2 className="font-display text-[17px] font-semibold text-ink">{area}</h2>
                <Badge tone="muted">{areaOrders.length}</Badge>
                <span className="ml-1 h-px flex-1 bg-line" />
              </div>

              <Card as="div" className="overflow-hidden">
                <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-4 border-b border-line bg-sunken/60 px-4 py-2.5 text-[12.5px] font-medium text-muted sm:grid-cols-[3.5rem_10rem_minmax(0,1fr)_7rem_6.5rem] sm:px-5">
                  <span>Order</span>
                  <span>Retailer</span>
                  <span className="hidden sm:block">Items</span>
                  <span className="hidden text-right sm:block">Total</span>
                  <span className="text-right">Status</span>
                </div>

                <div className="divide-y divide-line">
                  {areaOrders.map((o, idx) => (
                    <div
                      key={o.id}
                      style={riseDelay(idx)}
                      className={`rise grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-4 px-4 py-3.5 text-[15px] transition-colors hover:bg-sunken/50 sm:grid-cols-[3.5rem_10rem_minmax(0,1fr)_7rem_6.5rem] sm:px-5 ${
                        o.status === 'pending' ? 'bg-ochre-tint/25' : ''
                      }`}
                    >
                      <span className="tnum text-[13px] text-muted">#{o.id}</span>
                      <div className="min-w-0">
                        <div className="truncate font-medium text-ink">{o.retailer}</div>
                        <div className="truncate text-[12.5px] text-muted sm:hidden">
                          <span className="tnum text-ink-soft">{PKR(o.total)}</span> · {o.items.length} {o.items.length === 1 ? 'item' : 'items'}
                        </div>
                      </div>
                      <span
                        className="hidden min-w-0 truncate text-[14px] text-ink-soft sm:block"
                        title={o.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                      >
                        {o.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                      </span>
                      <span className="tnum hidden text-right font-medium text-ink sm:block">{PKR(o.total)}</span>
                      <div className="flex justify-end">
                        {o.status === 'pending' ? (
                          <button
                            type="button"
                            onClick={() => fulfill(o.id)}
                            disabled={fulfilling !== null}
                            className={BUTTON_SM.brand}
                          >
                            {fulfilling === o.id ? (
                              <>
                                <Icon name="refresh" className="h-4 w-4 animate-spin" />
                                Fulfilling
                              </>
                            ) : (
                              <>
                                <Icon name="truck" className="h-4 w-4" />
                                Fulfil
                              </>
                            )}
                          </button>
                        ) : (
                          <Badge tone="pine">
                            <Icon name="check" className="h-3.5 w-3.5" />
                            Done
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </section>
          ))}
        </div>

        <StockPanel products={products} loading={orders === null} />
      </div>
    </Page>
  );
}

function StockPanel({ products, loading }: { products: StockLevel[]; loading: boolean }) {
  const max = Math.max(1, ...products.map((p) => p.stock_level));
  return (
    <aside className="h-fit xl:sticky xl:top-8">
      <Card as="div" className="p-5">
        <CardHeader icon="box" title="Warehouse stock" note="Red bars are under 50 pieces" className="mb-5" />
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        ) : (
          <ul className="space-y-4 xl:-mr-3.5 xl:max-h-[calc(100dvh-14rem)] xl:overflow-y-auto xl:pr-3.5 xl:[scrollbar-gutter:stable]">
            {products.map((p) => {
              const low = p.stock_level < 50;
              const status = expiryStatus(p.expiry_date);
              const flag = status.key === 'expired' || status.key === 'soon';
              return (
                <li key={p.id}>
                  <div className="flex items-start justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <div className="truncate text-ink-soft">{p.name}</div>
                      {p.expiry_date && (
                        <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                          <Icon name="calendar" className="h-3 w-3" />
                          {fmtDate(p.expiry_date)}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className={`tnum text-[13px] ${low ? 'text-brick' : 'text-ink'}`}>
                        {p.stock_level}
                      </span>
                      {flag && (
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${STOCK_TONE[status.tone] ?? ''}`}>
                          {status.label}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-line">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${low ? 'bg-brick' : 'bg-pine'}`}
                      style={{ width: `${Math.max(6, (p.stock_level / max) * 100)}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </aside>
  );
}

function OrdersSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-5 w-32" />
      <Card as="div" className="space-y-2 p-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </Card>
    </div>
  );
}
