import { Link } from 'react-router-dom';
import { Icon } from '../../../components/ui';
import { PKR, fmtDay } from '../../../format';
import { useApi } from '../../../useApi';
import type { InvoiceSummary } from '../../../types';
import { Panel, PanelBody, PanelEmpty } from '../Panel';
import { InvoiceStatusBadge, invoiceTitle } from './invoiceUi';

// Past invoices, newest first, each linking to its result.
export default function InvoiceList() {
  const invoices = useApi<InvoiceSummary[]>('/me/invoices');

  return (
    <Panel icon="book" title="Past invoices" note="Newest first" busy={invoices.loading}>
      <PanelBody
        resource={invoices}
        isEmpty={(list) => list.length === 0}
        empty={<PanelEmpty title="No invoices yet" hint="Invoices you check will be listed here." />}
      >
        {(list) => (
          <ul className="divide-y divide-line">
            {list.map((inv) => (
              <li key={inv.id}>
                <Link
                  to={`/retailer/invoices/${inv.id}`}
                  className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-sunken/70"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sunken text-muted">
                    <Icon name={inv.source === 'ocr' ? 'camera' : 'pencil'} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium text-ink">{invoiceTitle(inv)}</span>
                    <span className="block text-[13px] text-muted">
                      {fmtDay(inv.invoice_date ?? inv.created_at)}
                      {inv.order_id !== null && ` · order #${inv.order_id}`}
                      {inv.total !== null && <span className="tnum whitespace-nowrap"> · {PKR(inv.total)}</span>}
                    </span>
                  </span>
                  <InvoiceStatusBadge invoice={inv} />
                  <Icon name="chevron" className="h-4 w-4 shrink-0 -rotate-90 text-muted transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PanelBody>
    </Panel>
  );
}
