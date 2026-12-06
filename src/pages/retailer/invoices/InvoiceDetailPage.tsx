import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorText } from '../../../api';
import { BUTTON, ErrorState, Icon, LiveDot, Page, PageHeader, Skeleton } from '../../../components/ui';
import { fmtDay } from '../../../format';
import type { InvoiceDetail } from '../../../types';
import InvoiceResult from './InvoiceResult';
import { InvoiceStatusBadge, invoiceTitle, isProcessing } from './invoiceUi';

const POLL_MS = 1500;
const POLL_LIMIT_MS = 2 * 60 * 1000;

// One invoice. While OCR is reading the photo this polls GET /me/invoices/{id}
// every 1.5 s (for up to 2 minutes), then shows the reconciliation result.
// Keyed by the URL id so moving to another invoice starts from a clean slate.
export default function InvoiceDetailRoute() {
  const { id } = useParams();
  return <InvoiceDetailPage key={id} rawId={id} />;
}

function InvoiceDetailPage({ rawId }: { rawId: string | undefined }) {
  const id = Number(rawId);
  const validId = Number.isInteger(id) && id > 0;

  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  // Bumped to (re)start polling: Retry after an error, "Check again", or a retried photo.
  const [pollRun, setPollRun] = useState(0);

  useEffect(() => {
    if (!validId) return;
    const ctrl = new AbortController();
    const started = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    setTimedOut(false);

    async function tick() {
      try {
        const next = await api<InvoiceDetail>(`/me/invoices/${id}`, { signal: ctrl.signal });
        if (ctrl.signal.aborted) return;
        setInvoice(next);
        setError(null);
        if (!isProcessing(next.status)) return;
        if (Date.now() - started >= POLL_LIMIT_MS) setTimedOut(true);
        else timer = setTimeout(tick, POLL_MS);
      } catch (err) {
        if (!ctrl.signal.aborted) setError(errorText(err));
      }
    }

    tick();
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [id, validId, pollRun]);

  /** After an action returns the invoice: show it, and poll again if it is being read. */
  function replace(next: InvoiceDetail) {
    setInvoice(next);
    if (isProcessing(next.status)) setPollRun((n) => n + 1);
  }

  return (
    <Page width="narrow">
      <Link to="/retailer/invoices" className={`${BUTTON.ghost} -ml-3`}>
        <Icon name="back" className="h-4 w-4" />
        All invoices
      </Link>

      {!validId ? (
        <div className="mt-4 space-y-6">
          <PageHeader title="Invoice not found" />
          <ErrorState message="There's no invoice at this address. Go back to all invoices and pick one." />
        </div>
      ) : invoice === null ? (
        <div className="mt-6 space-y-4">
          <h1 className="sr-only">Invoice</h1>
          {error ? <ErrorState message={error} onRetry={() => setPollRun((n) => n + 1)} /> : <DetailSkeleton />}
        </div>
      ) : (
        <>
          <div className="mt-4">
            <PageHeader
              title={invoiceTitle(invoice)}
              description={
                <span className="flex flex-wrap items-center gap-2">
                  <Icon name={invoice.source === 'ocr' ? 'camera' : 'pencil'} className="h-4 w-4" />
                  {invoice.source === 'ocr' ? 'From a photo' : 'Typed in'}, {fmtDay(invoice.invoice_date ?? invoice.created_at)}
                </span>
              }
              actions={<InvoiceStatusBadge invoice={invoice} />}
            />
          </div>

          {error && (
            <div className="mt-5">
              <ErrorState message={error} onRetry={() => setPollRun((n) => n + 1)} />
            </div>
          )}

          <div className="mt-6">
            {invoice.status === 'failed' ? (
              <Failed invoice={invoice} onRetried={replace} />
            ) : isProcessing(invoice.status) ? (
              <Processing timedOut={timedOut} onCheckAgain={() => setPollRun((n) => n + 1)} />
            ) : (
              <InvoiceResult invoice={invoice} onChange={replace} />
            )}
          </div>
        </>
      )}
    </Page>
  );
}

function Processing({ timedOut, onCheckAgain }: { timedOut: boolean; onCheckAgain: () => void }) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-5 py-10 text-center shadow-card" aria-live="polite">
      {timedOut ? (
        <>
          <p className="text-sm font-medium text-ink">This is taking longer than usual.</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">The invoice is still being read. Check again in a moment.</p>
          <button type="button" onClick={onCheckAgain} className={`${BUTTON.secondary} mt-4`}>
            <Icon name="refresh" className="h-4 w-4" />
            Check again
          </button>
        </>
      ) : (
        <>
          <LiveDot label="Reading your invoice" />
          <p className="mx-auto mt-3 max-w-sm text-sm text-muted">
            We're reading the lines from your photo and matching them to your order. This usually takes a few seconds.
          </p>
        </>
      )}
    </div>
  );
}

function Failed({ invoice, onRetried }: { invoice: InvoiceDetail; onRetried: (next: InvoiceDetail) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const manualLink = `/retailer/invoices?mode=manual${invoice.order_id !== null ? `&order=${invoice.order_id}` : ''}`;

  async function retry() {
    setBusy(true);
    setError(null);
    try {
      onRetried(await api<InvoiceDetail>(`/me/invoices/${invoice.id}/retry`, { method: 'POST' }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-brick/25 bg-brick-tint/40 p-5" aria-live="polite">
      <div className="flex items-start gap-2 text-brick-deep">
        <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="text-sm font-medium">We couldn't read this invoice.</p>
          {invoice.error && <p className="mt-1 text-sm">{invoice.error}</p>}
        </div>
      </div>
      {error && (
        <div className="mt-3">
          <ErrorState message={error} />
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {invoice.source === 'ocr' && (
          <button type="button" onClick={retry} disabled={busy} className={BUTTON.primary}>
            <Icon name="refresh" className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
            {busy ? 'Trying again…' : 'Try again'}
          </button>
        )}
        <Link to={manualLink} className={BUTTON.secondary}>
          <Icon name="pencil" className="h-4 w-4" />
          Enter the lines by hand
        </Link>
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <>
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-40 w-full" />
    </>
  );
}
