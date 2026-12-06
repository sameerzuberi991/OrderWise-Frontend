import type { ReactNode } from 'react';
import { BUTTON, CardHeader, ErrorState, Skeleton } from '../../components/ui';
import type { IconName } from '../../components/ui';
import type { ApiResource } from '../../useApi';

interface PanelProps {
  icon: IconName;
  title: string;
  /** One line under the title. */
  note?: string;
  /** True while the panel's data is being (re)fetched. */
  busy?: boolean;
  children: ReactNode;
}

/** Card frame shared by the retailer dashboard panels. */
export function Panel({ icon, title, note, busy = false, children }: PanelProps) {
  return (
    <section aria-label={title} aria-busy={busy} className="min-w-0 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
      <CardHeader icon={icon} title={title} note={note} className="mb-5" />
      {children}
    </section>
  );
}

/** Empty state sized for a panel. */
export function PanelEmpty({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="fade rounded-xl border border-dashed border-line-strong bg-sunken/30 px-4 py-8 text-center">
      <p className="font-display text-[16px] font-semibold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{hint}</p>
    </div>
  );
}

export function PanelSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

/**
 * The loading / error / empty / data switch every panel needs. Data already
 * loaded stays on screen when a refresh fails, with the error above it.
 */
export function PanelBody<T>({
  resource,
  isEmpty,
  empty,
  children,
}: {
  resource: ApiResource<T>;
  isEmpty: (data: T) => boolean;
  empty: ReactNode;
  children: (data: T) => ReactNode;
}) {
  const { data, error, reload } = resource;
  if (data === null) return error ? <ErrorState message={error} onRetry={reload} /> : <PanelSkeleton />;
  return (
    <>
      {error && (
        <div className="mb-4">
          <ErrorState message={error} onRetry={reload} />
        </div>
      )}
      {isEmpty(data) ? empty : children(data)}
    </>
  );
}

/** "Show all (12)" / "Show less" under a list that is cut short. */
export function ShowAllToggle({ total, limit, open, onToggle }: { total: number; limit: number; open: boolean; onToggle: () => void }) {
  if (total <= limit) return null;
  return (
    <button type="button" onClick={onToggle} aria-expanded={open} className={`${BUTTON.ghost} mt-3 w-full`}>
      {open ? 'Show less' : `Show all (${total})`}
    </button>
  );
}
