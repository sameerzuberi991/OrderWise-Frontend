import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorText } from '../../../api';
import { BUTTON, BUTTON_SM, ErrorState, Field, Icon, inputCls, invalidInputCls } from '../../../components/ui';
import type { InvoiceDetail, ManualInvoiceLineIn, ManualInvoiceRequest } from '../../../types';
import OrderPicker from './OrderPicker';

interface Row {
  key: number;
  description: string;
  quantity: string;
  unit_price: string;
  line_total: string;
}
type RowErrors = Partial<Record<'description' | 'quantity' | 'unit_price' | 'line_total', string>>;

const blankRow = (key: number): Row => ({ key, description: '', quantity: '', unit_price: '', line_total: '' });

/** '' → undefined (left out); otherwise the number, or NaN when it isn't one. */
const num = (s: string): number | undefined => (s.trim() === '' ? undefined : Number(s));

function checkRow(r: Row): RowErrors {
  const errors: RowErrors = {};
  if (!r.description.trim()) errors.description = 'Enter what the line is for.';
  const qty = num(r.quantity);
  if (qty === undefined || !(qty > 0)) errors.quantity = 'Quantity must be more than 0.';
  const price = num(r.unit_price);
  if (price !== undefined && !(price >= 0)) errors.unit_price = 'Enter a price of 0 or more.';
  const total = num(r.line_total);
  if (total !== undefined && !(total >= 0)) errors.line_total = 'Enter a total of 0 or more.';
  return errors;
}

// Type an invoice in line by line. The server reconciles it straight away.
export default function ManualInvoiceForm({ initialOrderId }: { initialOrderId: number | null }) {
  const navigate = useNavigate();
  const nextKey = useRef(1);
  const [rows, setRows] = useState<Row[]>(() => [blankRow(0)]);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');
  const [total, setTotal] = useState('');
  const [orderId, setOrderId] = useState<number | null>(initialOrderId);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rowErrors = rows.map(checkRow);
  const totalNum = num(total);
  const totalError = totalNum !== undefined && !(totalNum >= 0) ? 'Enter a total of 0 or more.' : null;
  const valid = !totalError && rowErrors.every((e) => Object.keys(e).length === 0);

  const setRow = (key: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const addRow = () => setRows((rs) => [...rs, blankRow(nextKey.current++)]);
  const removeRow = (key: number) => setRows((rs) => (rs.length > 1 ? rs.filter((r) => r.key !== key) : rs));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
    if (!valid) return;
    const lines: ManualInvoiceLineIn[] = rows.map((r) => ({
      description: r.description.trim(),
      quantity: Number(r.quantity),
      unit_price: num(r.unit_price) ?? null,
      line_total: num(r.line_total) ?? null,
    }));
    const body: ManualInvoiceRequest = {
      invoice_number: invoiceNumber.trim() || null,
      invoice_date: invoiceDate || null,
      total: totalNum ?? null,
      order_id: orderId,
      lines,
    };
    setBusy(true);
    setError(null);
    try {
      const invoice = await api<InvoiceDetail>('/me/invoices/manual', { method: 'POST', body: JSON.stringify(body) });
      navigate(`/retailer/invoices/${invoice.id}`);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Invoice number (optional)">
          <input value={invoiceNumber} maxLength={60} onChange={(e) => setInvoiceNumber(e.target.value)} placeholder="e.g. INV-1042" className={inputCls} />
        </Field>
        <Field label="Date (optional)">
          <input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Invoice total, Rs (optional)">
          <input
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
            aria-invalid={submitted && !!totalError}
            className={`${submitted && totalError ? invalidInputCls : inputCls} tnum`}
          />
          {submitted && totalError && <span className="text-[12px] text-brick">{totalError}</span>}
        </Field>
      </div>

      <OrderPicker
        label="Which order is this for? (optional)"
        value={orderId}
        onChange={setOrderId}
        noneLabel="Not sure: find the best match"
      />

      <fieldset className="space-y-3">
        <legend className="mb-2 text-[13px] font-medium text-ink-soft">Invoice lines</legend>
        {rows.map((r, i) => (
          <LineRow
            key={r.key}
            row={r}
            index={i}
            errors={submitted ? rowErrors[i] ?? {} : {}}
            canRemove={rows.length > 1}
            onChange={(patch) => setRow(r.key, patch)}
            onRemove={() => removeRow(r.key)}
          />
        ))}
        <button type="button" onClick={addRow} className={BUTTON.secondary}>
          <Icon name="plus" className="h-4 w-4" />
          Add a line
        </button>
      </fieldset>

      {submitted && !valid && <ErrorState message="Fix the highlighted fields first." />}
      {error && <ErrorState message={error} />}

      <button type="submit" disabled={busy} className={`${BUTTON.brand} w-full sm:w-auto`}>
        {busy ? 'Checking…' : 'Check this invoice'}
      </button>
    </form>
  );
}

interface LineRowProps {
  row: Row;
  index: number;
  errors: RowErrors;
  canRemove: boolean;
  onChange: (patch: Partial<Row>) => void;
  onRemove: () => void;
}

function LineRow({ row, index, errors, canRemove, onChange, onRemove }: LineRowProps) {
  const numberInput = (field: 'quantity' | 'unit_price' | 'line_total', label: string) => (
    <Field label={label}>
      <input
        type="number"
        inputMode="decimal"
        min={0}
        step="any"
        value={row[field]}
        onChange={(e) => onChange({ [field]: e.target.value })}
        aria-invalid={!!errors[field]}
        className={`${errors[field] ? invalidInputCls : inputCls} tnum`}
      />
      {errors[field] && <span className="text-[12px] text-brick">{errors[field]}</span>}
    </Field>
  );

  return (
    <div className="rounded-xl border border-line bg-sunken/40 p-3.5">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[12px] font-medium text-muted">Line {index + 1}</span>
        {canRemove && (
          <button type="button" onClick={onRemove} aria-label={`Remove line ${index + 1}`} className={BUTTON_SM.ghost}>
            <Icon name="trash" className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">Remove</span>
          </button>
        )}
      </div>
      {/* Description gets its own row: the card is only half the page wide on desktop. */}
      <div className="grid grid-cols-3 gap-3">
        <Field label="Description" className="col-span-3">
          <input
            value={row.description}
            maxLength={200}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="e.g. National Tomato Ketchup 800g"
            aria-invalid={!!errors.description}
            className={errors.description ? invalidInputCls : inputCls}
          />
          {errors.description && <span className="text-[12px] text-brick">{errors.description}</span>}
        </Field>
        {numberInput('quantity', 'Qty')}
        {numberInput('unit_price', 'Unit price')}
        {numberInput('line_total', 'Line total')}
      </div>
    </div>
  );
}
