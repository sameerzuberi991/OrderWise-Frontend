// Labels and badges shared by the invoice list, detail and result views.
import { Badge } from '../../../components/ui';
import type { BadgeTone } from '../../../components/ui';
import type { InvoiceStatus, InvoiceSummary, ReconciliationOutcome } from '../../../types';

/** Still being read by OCR: keep polling until 'reconciled' or 'failed'. */
export const isProcessing = (status: InvoiceStatus): boolean => status !== 'reconciled' && status !== 'failed';

export const OUTCOME_LABEL: Record<ReconciliationOutcome, string> = {
  matched: 'Matches',
  qty_mismatch: 'Quantity differs',
  price_mismatch: 'Price differs',
  missing_in_order: 'Not in your order',
  missing_in_invoice: 'Missing from invoice',
  total_mismatch: 'Total differs',
};

export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

/** "Invoice INV-104", or "Invoice #7" when it has no number. */
export const invoiceTitle = (inv: Pick<InvoiceSummary, 'id' | 'invoice_number'>): string =>
  `Invoice ${inv.invoice_number ?? `#${inv.id}`}`;

function statusLook(invoice: Pick<InvoiceSummary, 'status' | 'flagged'>): [BadgeTone, string] {
  if (invoice.status === 'failed') return ['brick', "Couldn't read"];
  if (isProcessing(invoice.status)) return ['ochre', 'Reading…'];
  if (invoice.flagged > 0) return ['brick', plural(invoice.flagged, 'difference')];
  return ['pine', 'All match'];
}

export function InvoiceStatusBadge({ invoice }: { invoice: Pick<InvoiceSummary, 'status' | 'flagged'> }) {
  const [tone, label] = statusLook(invoice);
  return <Badge tone={tone}>{label}</Badge>;
}
