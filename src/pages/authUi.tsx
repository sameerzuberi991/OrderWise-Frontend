// Shared pieces of the signed-out pages (sign in, sign up).
import type { ReactNode } from 'react';
import { BrandMark, Icon } from '../components/ui';

const AUTH_INPUT_BASE =
  'w-full rounded-xl border bg-surface px-3.5 py-3 text-base text-ink outline-none transition-[border-color,box-shadow] placeholder:text-muted/70 hover:border-ink/25 focus:border-brand focus:ring-4 focus:ring-brand/12 disabled:opacity-60';
export const authInputCls = `${AUTH_INPUT_BASE} border-line-strong`;
/** The same input, outlined as invalid. */
export const invalidAuthInputCls = `${AUTH_INPUT_BASE} border-brick focus:border-brick focus:ring-brick/12`;

export const authSubmitCls =
  'press flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 text-[15px] font-medium text-white shadow-[0_2px_8px_rgba(8,126,77,0.28)] hover:bg-brand-deep disabled:opacity-50 disabled:shadow-none';

/**
 * Signed-out pages: the form on the right; on wide screens, the ledger-teal panel on the
 * left shows what OrderWise does — an order typed the way a shopkeeper says it, answered
 * with a priced quote.
 */
export function AuthLayout({ children, width = 'max-w-sm' }: { children: ReactNode; width?: string }) {
  return (
    <div className="flex min-h-[100dvh] bg-paper text-ink">
      <aside className="relative hidden w-[44%] max-w-[640px] shrink-0 flex-col justify-between overflow-hidden bg-rail p-10 text-white lg:flex xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '22px 22px' }}
        />
        <div className="relative">
          <BrandMark onDark />
        </div>

        <div className="relative">
          <p className="font-display max-w-md text-[40px] font-semibold leading-[1.05] xl:text-[46px]">
            Stock ordered the way your shop already talks.
          </p>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-rail-text">
            Type an order in English, Urdu or Roman Urdu. OrderWise prices it, applies your offers and keeps the khata straight.
          </p>

          <div aria-hidden="true" className="mt-10 max-w-sm space-y-2.5">
            <div className="auth-bubble ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand px-3.5 py-2.5 text-[14px] shadow-lg" style={{ animationDelay: '300ms' }}>
              bhai 2 carton surf aur 1 dalda bhej do
            </div>
            <div className="auth-bubble w-fit max-w-[90%] rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 text-[14px] text-ink shadow-lg" style={{ animationDelay: '1100ms' }}>
              <div className="font-medium">Surf Excel ×2 cartons, Dalda ×1</div>
              <div className="mt-1 flex items-baseline justify-between gap-6 text-[13px] text-muted">
                <span>Priced with your offers</span>
                <span className="tnum font-semibold text-ink">Rs 26,160</span>
              </div>
              <div className="mt-1.5 text-[13px] text-ink-soft">Confirm karein? Reply haan.</div>
            </div>
            <div className="auth-bubble ml-auto w-fit rounded-2xl rounded-br-md bg-brand px-3.5 py-2.5 text-[14px] shadow-lg" style={{ animationDelay: '1900ms' }}>
              haan
            </div>
          </div>
        </div>

        <p className="relative text-[13px] text-rail-text/80">For kiryana shops and the distributors who supply them.</p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex w-full items-center px-5 py-5 sm:px-8 lg:hidden">
          <BrandMark />
        </header>
        <main className="flex flex-1 items-start justify-center px-5 pb-16 pt-6 sm:items-center sm:pt-0 lg:py-12">
          <div className={`page-enter w-full ${width}`}>{children}</div>
        </main>
      </div>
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
      <span className="text-[13px] font-medium text-ink-soft">{label}</span>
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
      className="drop flex items-start gap-2 rounded-xl border border-brick/25 bg-brick-tint/70 px-3 py-2.5 text-sm text-brick-deep"
    >
      <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
