// Shared formatters for money, quantities and dates.

// Whole rupees, or paisa when there are any (an offer can make Rs 522.50), as the chat shows them.
export const PKR = (n: number): string => {
  const paisa = Math.round(n * 100) % 100 !== 0;
  return `Rs ${n.toLocaleString('en-PK', { minimumFractionDigits: paisa ? 2 : 0, maximumFractionDigits: paisa ? 2 : 0 })}`;
};

// "18 Jul 2026" from a YYYY-MM-DD string; em-dash when absent.
export function fmtDate(s: string | null | undefined): string {
  if (!s) return '—';
  return new Date(`${s}T00:00:00`).toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// A YYYY-MM-DD string is a calendar day (local midnight); anything else is a full timestamp.
function parseDay(s: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00`) : new Date(s);
}

// Short day for lists: "12 Nov", with the year only when it isn't this year.
export function fmtDay(s: string | null | undefined): string {
  if (!s) return '—';
  const d = parseDay(s);
  if (Number.isNaN(d.getTime())) return '—';
  const thisYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString('en-PK', { day: 'numeric', month: 'short', ...(thisYear ? {} : { year: 'numeric' }) });
}

// Quantities can be fractional on invoices (e.g. 2.5 kg); no trailing zeros.
export const fmtQty = (n: number): string => n.toLocaleString('en-PK', { maximumFractionDigits: 3 });

export type ExpiryTone = 'muted' | 'brick' | 'ochre' | 'pine';
export interface ExpiryStatus {
  key: 'none' | 'expired' | 'soon' | 'ok';
  label: string;
  tone: ExpiryTone;
}

// Classify a due date into a status the UI can badge.
export function expiryStatus(s: string | null | undefined): ExpiryStatus {
  if (!s) return { key: 'none', label: 'No date', tone: 'muted' };
  const DAY = 86400000;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${s}T00:00:00`);
  const days = Math.round((due.getTime() - today.getTime()) / DAY);
  if (days < 0) return { key: 'expired', label: 'Expired', tone: 'brick' };
  if (days === 0) return { key: 'soon', label: 'Due today', tone: 'ochre' };
  if (days <= 30) return { key: 'soon', label: `${days}d left`, tone: 'ochre' };
  return { key: 'ok', label: 'In date', tone: 'pine' };
}
