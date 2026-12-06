import { useState } from 'react';
import { api, errorText } from '../../api';
import { BUTTON_SM, ErrorState, Icon } from '../../components/ui';
import { PKR, fmtDay } from '../../format';
import { useApi } from '../../useApi';
import type { Order, PlaceOrderResponse } from '../../types';
import { Panel, PanelBody, PanelEmpty, ShowAllToggle } from './Panel';
import { OrderStatusBadge, PlaceOrderResult, itemSummary } from './orderUi';

const LIMIT = 5;

interface OrdersPanelProps {
  /** Changes whenever an order is placed anywhere on the dashboard. */
  refreshKey: number;
  onOrderPlaced: () => void;
}

// Order history with live status, and one-tap reorder from a past order.
export default function OrdersPanel({ refreshKey, onOrderPlaced }: OrdersPanelProps) {
  const orders = useApi<Order[]>('/me/orders', refreshKey);
  const [showAll, setShowAll] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [result, setResult] = useState<PlaceOrderResponse | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function reorder(id: number) {
    setBusyId(id);
    setActionError(null);
    setResult(null);
    try {
      setResult(await api<PlaceOrderResponse>(`/me/orders/${id}/reorder`, { method: 'POST' }));
      onOrderPlaced();
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Panel icon="truck" title="Orders" note="Tap an order to see its lines" busy={orders.loading}>
      <div aria-live="polite" className="*:mb-4">
        {result && <PlaceOrderResult result={result} onDismiss={() => setResult(null)} />}
        {actionError && <ErrorState message={actionError} />}
      </div>
      <PanelBody
        resource={orders}
        isEmpty={(list) => list.length === 0}
        empty={<PanelEmpty title="No orders yet" hint="Your order history and live order status will appear here." />}
      >
        {(list) => (
          <>
            <ul className="divide-y divide-line">
              {(showAll ? list : list.slice(0, LIMIT)).map((o) => (
                <OrderRow key={o.id} order={o} busy={busyId === o.id} disabled={busyId !== null} onReorder={reorder} />
              ))}
            </ul>
            <ShowAllToggle total={list.length} limit={LIMIT} open={showAll} onToggle={() => setShowAll((v) => !v)} />
          </>
        )}
      </PanelBody>
    </Panel>
  );
}

interface OrderRowProps {
  order: Order;
  busy: boolean;
  disabled: boolean;
  onReorder: (id: number) => void;
}

function OrderRow({ order, busy, disabled, onReorder }: OrderRowProps) {
  const [open, setOpen] = useState(false);
  const linesId = `order-${order.id}-lines`;

  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={linesId}
          className="-mx-2 min-w-0 flex-1 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-sunken/70"
        >
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[15px] font-medium text-ink">Order #{order.id}</span>
            <OrderStatusBadge status={order.status} />
            <span className="text-[13px] text-muted">{fmtDay(order.created_at)}</span>
          </span>
          <span className="mt-0.5 flex items-center gap-1 text-[13px] text-ink-soft">
            <span className="min-w-0 truncate">{itemSummary(order)}</span>
            <Icon name="chevron" className={`h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
          </span>
        </button>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className="tnum text-[15px] font-medium text-ink">{PKR(order.total)}</span>
          <button
            type="button"
            onClick={() => onReorder(order.id)}
            disabled={disabled}
            aria-label={`Reorder order #${order.id}`}
            className={BUTTON_SM.secondary}
          >
            <Icon name="refresh" className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
            {busy ? 'Ordering…' : 'Reorder'}
          </button>
        </div>
      </div>

      {open && (
        <ul id={linesId} className="drop mt-2.5 space-y-1.5 rounded-xl bg-sunken/70 px-3.5 py-3 text-[13px]">
          {order.items.map((i) => (
            <li key={i.product_id} className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 text-ink-soft">
                {i.name} <span className="tnum text-muted">×{i.quantity} @ {PKR(i.unit_price)}</span>
              </span>
              <span className="tnum shrink-0 text-ink">{PKR(i.line_total)}</span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
