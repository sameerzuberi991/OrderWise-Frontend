import { Panel, PanelEmpty } from './Panel';

// Shell only. TODO(Phase 1): order history, live status and one-tap reorder.
export default function OrdersPanel() {
  return (
    <Panel icon="truck" title="Orders">
      <PanelEmpty title="No orders yet" hint="Your order history and live order status will appear here." />
    </Panel>
  );
}
