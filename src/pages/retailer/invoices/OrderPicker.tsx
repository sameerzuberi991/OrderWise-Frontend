import { ErrorState, Field, inputCls } from '../../../components/ui';
import { useApi } from '../../../useApi';
import type { Order } from '../../../types';
import { orderLabel } from '../orderUi';

interface OrderPickerProps {
  label: string;
  value: number | null;
  onChange: (orderId: number | null) => void;
  /** Text of the "no specific order" option. */
  noneLabel: string;
  disabled?: boolean;
}

/** Choose one of the retailer's orders (from GET /me/orders), or none. */
export default function OrderPicker({ label, value, onChange, noneLabel, disabled = false }: OrderPickerProps) {
  const orders = useApi<Order[]>('/me/orders');
  const list = orders.data ?? [];
  // A preselected order that isn't in the (latest 50) list still needs an option.
  const missing = value !== null && orders.data !== null && !list.some((o) => o.id === value);

  return (
    <div className="min-w-0">
      <Field label={label}>
        <select
          value={value === null ? '' : String(value)}
          onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
          disabled={disabled || orders.data === null}
          className={`${inputCls} truncate`}
        >
          <option value="">{orders.data === null && !orders.error ? 'Loading your orders…' : noneLabel}</option>
          {missing && <option value={String(value)}>Order #{value}</option>}
          {list.map((o) => (
            <option key={o.id} value={String(o.id)}>
              {orderLabel(o)}
            </option>
          ))}
        </select>
      </Field>
      {orders.error && (
        <div className="mt-2">
          <ErrorState message={`Couldn't load your orders. ${orders.error}`} onRetry={orders.reload} />
        </div>
      )}
    </div>
  );
}
