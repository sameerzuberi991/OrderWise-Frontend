import { useReducer } from 'react';
import { useAuth } from '../../auth';
import { Link } from 'react-router-dom';
import { BUTTON, Icon, Page, PageHeader } from '../../components/ui';
import KhataPanel from './KhataPanel';
import OffersPanel from './OffersPanel';
import OrdersPanel from './OrdersPanel';
import ReorderPanel from './ReorderPanel';

// Below md (and at lg, where the sidebar takes the room) the columns dissolve
// with `contents` and the four panels share one grid.
const COLUMN = 'contents md:flex md:flex-col md:gap-5 lg:contents xl:flex xl:gap-6';
const LAST = 'flex flex-col md:flex-1 lg:flex-none xl:flex-1 *:flex-1';

// Retailer dashboard home. Each panel loads (and fails) on its own. Placing an
// order from Orders or Reorder suggestions bumps `ordersVersion`, which
// refreshes the panels that depend on orders.
export default function RetailerHome() {
  const { user } = useAuth();
  const [ordersVersion, orderPlaced] = useReducer((n: number) => n + 1, 0);

  return (
    <Page>
      <PageHeader
        title={`Salaam, ${user?.name ?? ''}`}
        description="Your orders, khata, offers and reorder suggestions in one place."
        actions={
          <Link to="/retailer/chat" className={BUTTON.brand}>
            <Icon name="chat" className="h-[18px] w-[18px]" />
            Order by chat
          </Link>
        }
      />

      {/*
        Two columns that stack independently, so a long statement never leaves a
        hole beside a short order list: ordering on the left (Orders, Reorder),
        money on the right (Khata, Offers). On one column the panels interleave by
        `order` so the balance stays near the top. The last panel in each column
        stretches, so both columns end on the same line.
      */}
      <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-1 lg:gap-6 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className={COLUMN}>
          <div className="order-1 flex flex-col"><OrdersPanel refreshKey={ordersVersion} onOrderPlaced={orderPlaced} /></div>
          <div className={`order-3 ${LAST}`}><ReorderPanel refreshKey={ordersVersion} onOrderPlaced={orderPlaced} /></div>
        </div>
        <div className={COLUMN}>
          <div className="order-2 flex flex-col"><KhataPanel refreshKey={ordersVersion} /></div>
          <div className={`order-4 ${LAST}`}><OffersPanel /></div>
        </div>
      </div>
    </Page>
  );
}
