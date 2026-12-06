// Shared pieces of the signed-out pages (sign in, sign up).
import type { ReactNode } from 'react';
import { BrandMark, Icon } from '../components/ui';

const AUTH_INPUT_BASE =
  'w-full rounded-lg border bg-paper px-3.5 py-3 text-base text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-brand disabled:opacity-60';
export const authInputCls = `${AUTH_INPUT_BASE} border-line`;
/** The same input, outlined as invalid. */
export const invalidAuthInputCls = `${AUTH_INPUT_BASE} border-brick`;

export const authSubmitCls =
  'flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-ink px-5 text-[15px] font-medium text-paper transition-all hover:bg-ink-soft active:translate-y-px disabled:opacity-50';

/** Logo header and a centred column. */
export function AuthLayout({ children, width = 'max-w-sm' }: { children: ReactNode; width?: string }) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-paper text-ink">
      <header className="mx-auto flex w-full max-w-7xl items-center px-5 py-5 sm:px-8">
        <BrandMark />
      </header>
      <main className="flex flex-1 items-start justify-center px-5 pb-16 pt-6 sm:items-center sm:pt-0">
        <div className={`rise w-full ${width}`}>{children}</div>
      </main>
    </div>
  );
}

/** A labelled input with an optional hint, replaced by the error when there is one. */
export function AuthField({
  label,
  hint,
  error,
  errorId,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  /** id for the message, so the input can point at it with aria-describedby. */
  errorId?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</span>
      {children}
      {error ? (
        <span id={errorId} className="text-[13px] text-brick-deep">
          {error}
        </span>
      ) : (
        hint && (
          <span id={errorId} className="text-[13px] text-muted">
            {hint}
          </span>
        )
      )}
    </label>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-brick/25 bg-brick-tint/60 px-3 py-2.5 text-sm text-brick-deep"
    >
      <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
