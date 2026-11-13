import { Panel, PanelEmpty } from './Panel';

// Shell only. TODO(Phase 1): reorder suggestions, each with a Why? explanation.
export default function ReorderPanel() {
  return (
    <Panel icon="refresh" title="Reorder suggestions">
      <PanelEmpty title="No suggestions yet" hint="Suggested reorders, with the reason for each, will appear here." />
    </Panel>
  );
}
