import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Role } from '../types';
import { Link, Navigate } from 'react-router-dom';
import { errorText } from '../api';
import { roleHome, useAuth } from '../auth';
import { Icon, Kicker, SessionLoading } from '../components/ui';
import { AuthField, AuthLayout, FormError, authInputCls, authSubmitCls } from './authUi';

// TEMPORARY: the accounts created by the backend seed (python -m app.seed).
const DEMO_ACCOUNTS: { role: Role; label: string; name: string; phone: string }[] = [
  { role: 'retailer', label: 'Log in as retailer', name: 'Bismillah Kiryana Store', phone: '923001111111' },
  { role: 'distributor', label: 'Log in as distributor', name: 'OrderWise Distributor', phone: '923000000000' },
];

export default function Login() {
  const { user, loading, login, demoLogin } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <SessionLoading />;
  // Already signed in (or just signed in): go to the role's home.
  if (user) return <Navigate to={roleHome(user.role)} replace />;

  const canSubmit = phone.trim() !== '' && password !== '' && !submitting;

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
      await login(phone.trim(), password);
      // Success re-renders this page with `user` set, which redirects above.
    } catch (err) {
      setError(errorText(err));
      setPassword('');
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <Kicker>Sign in</Kicker>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Welcome back</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">
        Use the mobile number and password for your OrderWise account.
      </p>

      <form
        onSubmit={submit}
        noValidate
        className="mt-7 space-y-5 rounded-xl border border-line bg-surface p-5 sm:p-6"
      >
        <AuthField label="Mobile number">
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
            className={`${authInputCls} tnum`}
          />
        </AuthField>

        {/* Seeded demo logins have a PIN instead of a password; it goes in the same box. */}
        <AuthField label="Password or PIN">
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
            className={authInputCls}
          />
        </AuthField>

        <FormError message={error} />

        <button type="submit" disabled={!canSubmit} className={authSubmitCls}>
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

      <p className="mt-5 text-center text-sm text-muted">
        New to OrderWise?{' '}
        <Link to="/signup" className="font-medium text-brand underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>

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
    </AuthLayout>
  );
}
