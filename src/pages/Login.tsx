import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Role } from '../types';
import { Navigate } from 'react-router-dom';
import { errorText } from '../api';
import { roleHome, useAuth } from '../auth';
import { BrandMark, Icon, Kicker, SessionLoading } from '../components/ui';

const inputCls =
  'w-full rounded-lg border border-line bg-paper px-3.5 py-3 text-base text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-brand disabled:opacity-60';

// TEMPORARY: the accounts created by the backend seed (python -m app.seed).
const DEMO_ACCOUNTS: { role: Role; label: string; name: string; phone: string }[] = [
  { role: 'retailer', label: 'Log in as retailer', name: 'Bismillah Kiryana Store', phone: '923001111111' },
  { role: 'distributor', label: 'Log in as distributor', name: 'OrderWise Distributor', phone: '923000000000' },
];

export default function Login() {
  const { user, loading, login, demoLogin } = useAuth();
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <SessionLoading />;
  // Already signed in (or just signed in): go to the role's home.
  if (user) return <Navigate to={roleHome(user.role)} replace />;

  const canSubmit = phone.trim() !== '' && pin !== '' && !submitting;

  async function signInAsDemo(role: Role) {
    setSubmitting(true);
    setError(null);
    try {
      await demoLogin(role);
    } catch (err) {
      setError(errorText(err));
      setSubmitting(false);
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      await login(phone.trim(), pin);
      // Success re-renders this page with `user` set, which redirects above.
    } catch (err) {
      setError(errorText(err));
      setPin('');
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-paper text-ink">
      <header className="mx-auto flex w-full max-w-7xl items-center px-5 py-5 sm:px-8">
        <BrandMark />
      </header>

      <main className="flex flex-1 items-start justify-center px-5 pb-16 pt-6 sm:items-center sm:pt-0">
        <div className="rise w-full max-w-sm">
          <Kicker>Sign in</Kicker>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Welcome back
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">
            Use the phone number and PIN for your OrderWise account.
          </p>

          <form
            onSubmit={submit}
            noValidate
            className="mt-7 space-y-5 rounded-xl border border-line bg-surface p-5 sm:p-6"
          >
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                Phone number
              </span>
              <input
                type="tel"
                name="phone"
                inputMode="tel"
                autoComplete="username"
                autoFocus
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={submitting}
                className={`${inputCls} tnum`}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                PIN
              </span>
              <input
                type="password"
                name="pin"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="current-password"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                disabled={submitting}
                className={`${inputCls} tnum tracking-[0.3em]`}
              />
            </label>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-brick/25 bg-brick-tint/60 px-3 py-2.5 text-sm text-brick-deep"
              >
                <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!canSubmit}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-ink px-5 text-[15px] font-medium text-paper transition-all hover:bg-ink-soft active:translate-y-px disabled:opacity-50"
            >
              {submitting ? (
                'Signing in…'
              ) : (
                <>
                  Sign in
                  <Icon name="arrow" className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* TEMPORARY: one-click demo accounts from the seed. Dev server only; remove before release. */}
          {import.meta.env.DEV && (
            <section aria-label="Demo accounts" className="mt-5 rounded-xl border border-dashed border-line-strong p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Demo accounts (development)</p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DEMO_ACCOUNTS.map((a) => (
                  <button
                    key={a.role}
                    type="button"
                    onClick={() => void signInAsDemo(a.role)}
                    disabled={submitting}
                    className="flex flex-col items-start rounded-lg border border-line bg-surface px-3.5 py-2.5 text-left transition-colors hover:border-brand disabled:opacity-50"
                  >
                    <span className="text-sm font-medium text-ink">{a.label}</span>
                    <span className="tnum text-xs text-muted">
                      {a.name} · {a.phone}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
