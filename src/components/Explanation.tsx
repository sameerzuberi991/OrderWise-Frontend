// The engine's "Why?": a short reveal beside a suggestion, offer or price. It shows the
// explanation (worded from the decision's logged trace only), the key facts behind it,
// and the decision's reference, so a demo or an evaluator can find the full trace in the
// distributor's Trace explorer.
import { useId, useState } from 'react';

export interface ExplanationProps {
  text: string;
  /** The trace facts behind it, e.g. ["Usually orders", "every 7 days"]. */
  facts?: [string, string][];
  traceId?: string | null;
  className?: string;
}

export default function Explanation({ text, facts = [], traceId, className = '' }: ExplanationProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!text) return null;
  return (
    <div className={className}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls={id}
        className="text-[12px] font-medium text-brand hover:text-brand-deep">
        Why?
      </button>
      {open && (
        <div id={id} className="fade mt-1 space-y-1.5">
          <p dir="auto" className="text-start text-[13px] text-ink-soft">{text}</p>
          {facts.length > 0 && (
            <dl className="flex flex-wrap gap-x-4 gap-y-0.5 text-[12px]">
              {facts.map(([k, v]) => (
                <div key={k} className="flex gap-1"><dt className="text-muted">{k}</dt><dd className="tnum text-ink">{v}</dd></div>
              ))}
            </dl>
          )}
          {traceId && (
            <p className="text-[11px] text-muted">
              Decision <span className="tnum font-mono" title={traceId}>{traceId.slice(0, 8)}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
