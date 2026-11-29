import { useSearchParams } from 'react-router-dom';
import { Icon, Kicker } from '../../../components/ui';
import type { IconName } from '../../../components/ui';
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
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-9">
      <header>
        <Kicker>Reconciliation</Kicker>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Invoices</h1>
        <p className="mt-1.5 text-[15px] text-muted">
          Check a distributor's invoice against what you ordered and what your khata was charged.
        </p>
      </header>

      <section aria-label="Check an invoice" className="mt-7 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div role="group" aria-label="How to add the invoice" className="mb-5 grid grid-cols-2 gap-2">
          <ModeButton icon="camera" label="Upload a photo" active={mode === 'photo'} onClick={() => choose('photo')} />
          <ModeButton icon="pencil" label="Enter by hand" active={mode === 'manual'} onClick={() => choose('manual')} />
        </div>
        {mode === 'photo' ? <UploadInvoiceForm /> : <ManualInvoiceForm initialOrderId={initialOrderId} />}
      </section>

      <div className="mt-6">
        <InvoiceList />
      </div>
    </div>
  );
}

function ModeButton({ icon, label, active, onClick }: { icon: IconName; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex items-center justify-center gap-2 rounded-lg border px-2 py-3 text-[13px] font-medium transition-colors sm:px-3 sm:text-sm ${
        active ? 'border-brand bg-brand-tint text-brand-deep' : 'border-line bg-paper text-ink-soft hover:border-line-strong'
      }`}
    >
      <Icon name={icon} className="h-[18px] w-[18px] shrink-0" />
      {label}
    </button>
  );
}
