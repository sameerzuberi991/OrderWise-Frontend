import { Icon } from '../../components/ui';
import { fmtDay } from '../../format';
import { useApi } from '../../useApi';
import type { Offer } from '../../types';
import { Panel, PanelBody, PanelEmpty } from './Panel';

// Active offers that apply to this retailer, each with why it applies.
export default function OffersPanel() {
  const offers = useApi<Offer[]>('/me/offers');

  return (
    <Panel icon="tag" title="Offers" note="Running now, and why they apply to you" busy={offers.loading}>
      <PanelBody
        resource={offers}
        isEmpty={(list) => list.length === 0}
        empty={<PanelEmpty title="No offers right now" hint="Offers from your distributor will appear here." />}
      >
        {(list) => (
          <ul className="space-y-3">
            {list.map((o) => (
              <li key={o.offer_id} className="relative overflow-hidden rounded-xl border border-brand/20 bg-brand-tint/30 py-3 pl-5 pr-4">
                <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-brand" />
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3 className="text-[15px] font-medium text-ink">{o.name}</h3>
                  <span className="flex items-center gap-1 text-[12px] font-medium text-brand-deep">
                    <Icon name="calendar" className="h-3.5 w-3.5" />
                    {o.ends_at ? `Ends ${fmtDay(o.ends_at)}` : 'No end date'}
                  </span>
                </div>
                <p className="mt-1 text-[14px] text-ink-soft">{o.explanation}</p>
              </li>
            ))}
          </ul>
        )}
      </PanelBody>
    </Panel>
  );
}
