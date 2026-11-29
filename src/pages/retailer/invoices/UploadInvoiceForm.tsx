import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorText } from '../../../api';
import { BUTTON, ErrorState, Icon } from '../../../components/ui';
import type { InvoiceDetail } from '../../../types';
import OrderPicker from './OrderPicker';

const MAX_MB = 10;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function checkFile(file: File): string | null {
  if (!TYPES.includes(file.type)) return 'Choose a photo in JPG, PNG or WebP format.';
  if (file.size > MAX_MB * 1024 * 1024) return `That photo is too large. The limit is ${MAX_MB} MB.`;
  return null;
}

// Photo of a paper invoice. OCR runs on the server; the detail page polls for the result.
export default function UploadInvoiceForm() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function choose(e: ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    const problem = picked && checkFile(picked);
    setError(problem);
    setFile(problem ? null : picked);
    if (problem) e.target.value = '';
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) return setError('Choose a photo of the invoice first.');
    const body = new FormData();
    body.append('file', file);
    if (orderId !== null) body.append('order_id', String(orderId));
    setBusy(true);
    setError(null);
    try {
      const invoice = await api<InvoiceDetail>('/me/invoices', { method: 'POST', body });
      navigate(`/retailer/invoices/${invoice.id}`);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong bg-paper px-4 py-6 text-center transition-colors hover:border-brand focus-within:border-brand">
        {preview ? (
          <img src={preview} alt="The invoice photo you chose" className="max-h-72 w-auto max-w-full rounded-lg object-contain" />
        ) : (
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-tint text-brand">
            <Icon name="camera" className="h-6 w-6" />
          </span>
        )}
        <span className="text-sm font-medium text-ink">{file ? 'Choose a different photo' : 'Take or choose a photo'}</span>
        <span className="text-[13px] text-muted">
          {file ? file.name : `A clear, straight-on photo in good light. JPG, PNG or WebP, up to ${MAX_MB} MB.`}
        </span>
        <input type="file" accept="image/*" capture="environment" onChange={choose} className="sr-only" />
      </label>

      <OrderPicker
        label="Which order is this for? (optional)"
        value={orderId}
        onChange={setOrderId}
        noneLabel="Not sure: find the best match"
      />

      {error && <ErrorState message={error} />}

      <button type="submit" disabled={busy || !file} className={`${BUTTON.primary} w-full sm:w-auto`}>
        {busy ? 'Uploading…' : 'Check this invoice'}
      </button>
    </form>
  );
}
