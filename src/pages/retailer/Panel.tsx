import type { ReactNode } from 'react';
import { Icon, Kicker } from '../../components/ui';
import type { IconName } from '../../components/ui';

interface PanelProps {
  icon: IconName;
  title: string;
  children: ReactNode;
}

/** Card frame shared by the retailer dashboard panels. */
export function Panel({ icon, title, children }: PanelProps) {
  return (
    <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <Icon name={icon} className="h-4 w-4 text-brand" />
        <Kicker>{title}</Kicker>
      </div>
      {children}
    </section>
  );
}

/** Placeholder body until a panel is wired to its endpoint. */
export function PanelEmpty({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="rounded-lg border border-dashed border-line-strong px-4 py-8 text-center">
      <p className="text-sm font-medium text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{hint}</p>
    </div>
  );
}
