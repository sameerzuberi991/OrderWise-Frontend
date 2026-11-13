import { Panel, PanelEmpty } from './Panel';

// Shell only. TODO(Phase 1): current balance and statement of dues.
export default function KhataPanel() {
  return (
    <Panel icon="book" title="Khata">
      <PanelEmpty title="No khata entries yet" hint="Your balance and statement of dues will appear here." />
    </Panel>
  );
}
