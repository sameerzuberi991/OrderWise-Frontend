import { useState } from 'react';
import { PKR, fmtDay } from '../../format';
import { useApi } from '../../useApi';
import type { Khata, KhataEntry } from '../../types';
import { Panel, PanelBody, PanelEmpty, ShowAllToggle } from './Panel';

const LIMIT = 8;

// "+ Rs 4,450" adds to what you owe; "− Rs 3,120" reduces it.
const signedPKR = (n: number): string => `${n < 0 ? '−' : '+'} ${PKR(Math.abs(n))}`;

function entryLabel(e: KhataEntry): string {
  if (e.note) return e.note;
  if (e.entry_type === 'debit') return e.order_id ? `Order #${e.order_id} delivered` : 'Charge';
  if (e.entry_type === 'credit') return 'Payment';
  return 'Adjustment';
}

// Current balance and statement of dues to the distributor.
export default function KhataPanel({ refreshKey }: { refreshKey: number }) {
  const khata = useApi<Khata>('/me/khata', refreshKey);
  const [showAll, setShowAll] = useState(false);

  return (
    <Panel icon="book" title="Khata" note="What you owe your distributor" busy={khata.loading}>
      <PanelBody
        resource={khata}
        isEmpty={(k) => k.entries.length === 0 && k.balance === 0}
        empty={<PanelEmpty title="No khata entries yet" hint="Your balance and statement of dues will appear here." />}
      >
        {(k) => (
          <>
            <Balance balance={k.balance} />
            {k.entries.length > 0 && (
              <>
                <h3 className="mt-5 text-[12.5px] font-medium text-muted">Statement</h3>
                <ul className="mt-2 divide-y divide-line">
                  {(showAll ? k.entries : k.entries.slice(0, LIMIT)).map((e) => (
                    <li key={e.id} className="flex items-baseline gap-3 py-2.5 text-[14px]">
                      <span className="w-12 shrink-0 text-[13px] text-muted">{fmtDay(e.created_at)}</span>
                      <span className="min-w-0 flex-1 break-words text-ink-soft">{entryLabel(e)}</span>
                      <span className="shrink-0 text-right">
                        <span className={`tnum block font-medium ${e.amount < 0 ? 'text-pine' : 'text-ink'}`}>
                          {signedPKR(e.amount)}
                        </span>
                        <span className="tnum block text-[12px] text-muted">bal {PKR(e.balance_after)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <ShowAllToggle total={k.entries.length} limit={LIMIT} open={showAll} onToggle={() => setShowAll((v) => !v)} />
              </>
            )}
          </>
        )}
      </PanelBody>
    </Panel>
  );
}

function Balance({ balance }: { balance: number }) {
  // PKR() rounds to whole rupees, so treat anything under 50 paisa as settled.
  const owed = Math.round(balance);
  return (
    <div className={`rounded-xl px-4 py-4 ${owed > 0 ? 'bg-ochre-tint/50' : 'bg-pine-tint/60'}`}>
      <p className={`text-[13px] font-medium ${owed > 0 ? 'text-ochre-deep' : 'text-pine'}`}>{owed > 0 ? 'You owe' : owed < 0 ? 'In credit' : 'Balance'}</p>
      <p className={`tnum count-in mt-0.5 text-3xl font-semibold sm:text-4xl ${owed > 0 ? 'text-ink' : 'text-pine'}`}>
        {owed === 0 ? 'Nothing owed' : PKR(Math.abs(owed))}
      </p>
      {owed < 0 && <p className="mt-1 text-[13px] text-ink-soft">You have paid more than you owe.</p>}
    </div>
  );
}
