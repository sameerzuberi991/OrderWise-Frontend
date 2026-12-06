// Order bits shared by the dashboard and the invoice pages.
import { Badge, Icon } from '../../components/ui';
import { PKR, fmtDay } from '../../format';
import type { Order, OrderStatus, PlaceOrderResponse } from '../../types';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return status === 'pending' ? <Badge tone="ochre">Pending</Badge> : <Badge tone="pine">Delivered</Badge>;
}

/** "Biryani Masala ×9, Ketchup ×4 +1 more" */
export function itemSummary(order: Order, max = 2): string {
  const shown = order.items.slice(0, max).map((i) => `${i.name} ×${i.quantity}`).join(', ');
  const more = order.items.length - max;
  return more > 0 ? `${shown} +${more} more` : shown;
}

/** One line naming an order, e.g. for a picker: "#12 · 23 Nov · Rs 4,450 · Delivered" */
export function orderLabel(order: Order): string {
  return `#${order.id} · ${fmtDay(order.created_at)} · ${PKR(order.total)} · ${order.status === 'pending' ? 'Pending' : 'Delivered'}`;
}

/** What an order placement did: added, capped at stock, or skipped (and why). */
export function PlaceOrderResult({ result, onDismiss }: { result: PlaceOrderResponse; onDismiss: () => void }) {
  const { order, added, skipped } = result;
  const capped = added.filter((a) => a.quantity < a.requested);
  return (
    <div className="drop rounded-xl border border-pine/20 bg-pine-tint/60 px-3.5 py-3 text-sm text-ink">
      <div className="flex items-start gap-2">
        <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-pine" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-pine">
            Order #{order.id} placed · {PKR(order.total)}
          </p>
          <p className="mt-0.5 text-ink-soft">
            {added.map((a) => `${a.name} ×${a.quantity}`).join(', ')}
          </p>
          {capped.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-ochre-deep">
              {capped.map((a) => (
                <li key={a.product_id}>
                  {a.name}: only {a.quantity} in stock, so {a.quantity} added instead of {a.requested}.
                </li>
              ))}
            </ul>
          )}
          {skipped.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-brick-deep">
              {skipped.map((s) => (
                <li key={s.product_id}>
                  {s.name} was left out: {s.reason}.
                </li>
              ))}
            </ul>
          )}
        </div>
        <button type="button" onClick={onDismiss} aria-label="Dismiss" className="press -my-1 -mr-1.5 shrink-0 rounded-lg p-1.5 text-pine/70 hover:bg-pine/10 hover:text-pine">
          <Icon name="close" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
