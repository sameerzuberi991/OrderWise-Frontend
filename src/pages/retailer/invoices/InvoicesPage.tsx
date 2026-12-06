import { useSearchParams } from 'react-router-dom';
import { Card, CardHeader, Page, PageHeader, Segmented } from '../../../components/ui';
import InvoiceList from './InvoiceList';
import ManualInvoiceForm from './ManualInvoiceForm';
import UploadInvoiceForm from './UploadInvoiceForm';

type Mode = 'photo' | 'manual';

// Invoice reconciliation start screen: two ways in, then the past invoices.
// ?mode=manual&order=12 opens the hand-entry form for order #12 (used by a
// failed photo's "Enter the lines by hand").
export default function InvoicesPage() {
  const [params, setParams] = useSearchParams();
  const mode: Mode = params.get('mode') === 'manual' ? 'manual' : 'photo';
  const orderParam = Number(params.get('order'));
  const initialOrderId = Number.isInteger(orderParam) && orderParam > 0 ? orderParam : null;

  const choose = (next: Mode) => setParams(next === 'manual' ? { mode: 'manual' } : {}, { replace: true });

  return (
    <Page>
      <PageHeader
        title="Invoices"
        description="Check a distributor's invoice against what you ordered and what your khata was charged."
      />

      <div className="mt-7 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Card aria-label="Check an invoice" className="p-5 sm:p-6">
          <CardHeader icon="receipt" title="Check an invoice" note="A photo is quickest; typing works for any invoice" className="mb-5" />
          <div className="mb-5">
            <Segmented
              label="How to add the invoice"
              value={mode}
              onChange={choose}
              options={[
                { value: 'photo', label: 'Upload a photo', icon: 'camera' },
                { value: 'manual', label: 'Enter by hand', icon: 'pencil' },
              ]}
            />
          </div>
          <div key={mode} className="fade">
            {mode === 'photo' ? <UploadInvoiceForm /> : <ManualInvoiceForm initialOrderId={initialOrderId} />}
          </div>
        </Card>

        <div className="lg:sticky lg:top-8">
          <InvoiceList />
        </div>
      </div>
    </Page>
  );
}
