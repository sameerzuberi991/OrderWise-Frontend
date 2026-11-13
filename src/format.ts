// Shared formatters for money and expiry dates.

export const PKR = (n: number): string => `Rs ${Math.round(n).toLocaleString('en-PK')}`;

// "18 Jul 2026" from a YYYY-MM-DD string; em-dash when absent.
export function fmtDate(s: string | null | undefined): string {
  if (!s) return '—';
  return new Date(`${s}T00:00:00`).toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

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
