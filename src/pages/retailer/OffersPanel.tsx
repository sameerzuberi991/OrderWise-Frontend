import { Panel, PanelEmpty } from './Panel';

// Shell only. TODO(Phase 1): active offers that apply to this retailer.
export default function OffersPanel() {
  return (
    <Panel icon="tag" title="Offers">
      <PanelEmpty title="No offers right now" hint="Offers from your distributor will appear here." />
    </Panel>
  );
}
