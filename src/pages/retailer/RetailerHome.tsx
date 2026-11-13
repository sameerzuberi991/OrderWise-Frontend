import { useAuth } from '../../auth';
import { Kicker } from '../../components/ui';
import KhataPanel from './KhataPanel';
import OffersPanel from './OffersPanel';
import OrdersPanel from './OrdersPanel';
import ReorderPanel from './ReorderPanel';

// Retailer dashboard home. A shell for now: each panel is its own component
// (OrdersPanel, KhataPanel, OffersPanel, ReorderPanel) to be filled in next.
export default function RetailerHome() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-7xl px-5 py-9 sm:px-8">
      <header>
        <Kicker>Your shop</Kicker>
        <h1 className="mt-2 break-words text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Salaam, {user?.name}
        </h1>
        <p className="mt-1.5 text-[15px] text-muted">
          Your orders, khata, offers and reorder suggestions in one place.
        </p>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
        <OrdersPanel />
        <KhataPanel />
        <OffersPanel />
        <ReorderPanel />
      </div>
    </div>
  );
}
