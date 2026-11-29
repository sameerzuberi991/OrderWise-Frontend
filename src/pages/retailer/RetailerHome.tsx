import { useReducer } from 'react';
import { useAuth } from '../../auth';
import { Kicker } from '../../components/ui';
import KhataPanel from './KhataPanel';
import OffersPanel from './OffersPanel';
import OrdersPanel from './OrdersPanel';
import ReorderPanel from './ReorderPanel';

// Retailer dashboard home. Each panel loads (and fails) on its own. Placing an
// order from Orders or Reorder suggestions bumps `ordersVersion`, which
// refreshes the panels that depend on orders.
export default function RetailerHome() {
  const { user } = useAuth();
  const [ordersVersion, orderPlaced] = useReducer((n: number) => n + 1, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-9">
      <header>
        <Kicker>Your shop</Kicker>
        <h1 className="mt-2 break-words text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Salaam, {user?.name}
        </h1>
        <p className="mt-1.5 text-[15px] text-muted">
          Your orders, khata, offers and reorder suggestions in one place.
        </p>
      </header>

      <div className="mt-8 grid grid-cols-1 items-start gap-5 md:grid-cols-2">
        <OrdersPanel refreshKey={ordersVersion} onOrderPlaced={orderPlaced} />
        <KhataPanel refreshKey={ordersVersion} />
        <OffersPanel />
        <ReorderPanel refreshKey={ordersVersion} onOrderPlaced={orderPlaced} />
      </div>
    </div>
  );
}
