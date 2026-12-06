import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api, errorText } from '../api';
import { roleHome, useAuth } from '../auth';
import { Icon, Kicker, SessionLoading } from '../components/ui';
import type { IconName } from '../components/ui';
import type { Role, SignupRequest, SignupStarted } from '../types';
import { AuthField, AuthLayout, FormError, authInputCls, authSubmitCls, invalidAuthInputCls } from './authUi';

// Sign up in two steps: the details (POST /auth/signup emails a 6-digit code), then the
// code (POST /auth/signup/verify creates the account and signs it in).

const MIN_PASSWORD = 8;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const ROLES: { role: Role; title: string; body: string; icon: IconName }[] = [
  { role: 'retailer', title: 'Retailer', body: 'I run a shop and order stock', icon: 'store' },
  { role: 'distributor', title: 'Distributor', body: 'I supply shops', icon: 'truck' },
];

interface Details {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirm: string;
  signupCode: string;
}
type Errors = Partial<Record<keyof Details, string>>;

const EMPTY: Details = { name: '', email: '', phone: '', password: '', confirm: '', signupCode: '' };
// Form order, so the first problem gets the focus.
const FIELD_ORDER: (keyof Details)[] = ['name', 'email', 'phone', 'password', 'confirm', 'signupCode'];

/** The number as the server stores it, '0300-1234567' -> '923001234567' (the backend's rule). */
function normalisePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  return digits;
}

function check(d: Details, role: Role): Errors {
  const e: Errors = {};
  if (!d.name.trim()) e.name = 'Enter your name.';
  if (!d.email.trim()) e.email = 'Enter your email address.';
  else if (!EMAIL.test(d.email.trim())) e.email = 'Enter a valid email address.';
  const phone = normalisePhone(d.phone);
  if (!d.phone.trim()) e.phone = 'Enter your mobile number.';
  else if (phone.length < 11 || phone.length > 15) e.phone = 'Enter the full number, e.g. 0300 1234567.';
  if (d.password.length < MIN_PASSWORD) e.password = `Use at least ${MIN_PASSWORD} characters.`;
  if (!d.confirm) e.confirm = 'Enter the password again.';
  else if (d.confirm !== d.password) e.confirm = 'The passwords do not match.';
  if (role === 'distributor' && !d.signupCode.trim()) e.signupCode = 'Enter the code the OrderWise team gave you.';
  return e;
}

export default function Signup() {
  const { user, loading } = useAuth();
  const [role, setRole] = useState<Role>('retailer');
  const [details, setDetails] = useState<Details>(EMPTY);
  // Field errors show only after the first try, then update as the user types.
  const [showErrors, setShowErrors] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [started, setStarted] = useState<SignupStarted | null>(null);

  if (loading) return <SessionLoading />;
  // Signed in (also right after the code is confirmed): go to the role's home.
  if (user) return <Navigate to={roleHome(user.role)} replace />;

  if (started) {
    return (
      <ConfirmEmail
        started={started}
        onResent={setStarted}
        onBack={() => {
          setStarted(null);
          setError(null);
        }}
      />
    );
  }

  const errors = check(details, role);
  const shown: Errors = showErrors ? errors : {};
  const hints: Errors = {
    name: role === 'retailer' ? 'Your shop’s name works best: your distributor sees it.' : undefined,
    password: `At least ${MIN_PASSWORD} characters.`,
    signupCode: 'Distributor accounts see every shop’s orders and khata, so they need a code from the OrderWise team.',
  };

  /** The props every text input shares. */
  function field(key: keyof Details) {
    const described = shown[key] || hints[key];
    return {
      name: key,
      value: details[key],
      onChange: (e: ChangeEvent<HTMLInputElement>) => setDetails((d) => ({ ...d, [key]: e.target.value })),
      disabled: submitting,
      'aria-invalid': shown[key] ? true : undefined,
      'aria-describedby': described ? `${key}-msg` : undefined,
      className: shown[key] ? invalidAuthInputCls : authInputCls,
    };
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setShowErrors(true);
    const first = FIELD_ORDER.find((k) => errors[k]);
    if (first) {
      (e.currentTarget.elements.namedItem(first) as HTMLInputElement | null)?.focus();
      return;
    }
    setSubmitting(true);
    setError(null);
    const body: SignupRequest = {
      role,
      name: details.name.trim(),
      email: details.email.trim(),
      phone: details.phone.trim(),
      password: details.password,
      ...(role === 'distributor' ? { signup_code: details.signupCode.trim() } : {}),
    };
    try {
      setStarted(await api<SignupStarted>('/auth/signup', { method: 'POST', body: JSON.stringify(body) }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout width="max-w-md">
      <Kicker>Sign up</Kicker>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Create your account</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">
        We’ll email you a code to confirm it’s you.
      </p>

      <form
        onSubmit={submit}
        noValidate
        className="mt-7 space-y-5 rounded-xl border border-line bg-surface p-5 sm:p-6"
      >
        <fieldset disabled={submitting}>
          <legend className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">I am a</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {ROLES.map((r) => {
              const active = role === r.role;
              return (
                <label
                  key={r.role}
                  className={`flex cursor-pointer flex-col gap-1 rounded-lg border px-3.5 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/40 ${
                    active ? 'border-brand bg-brand-tint/50' : 'border-line bg-paper hover:border-line-strong'
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={r.role}
                    checked={active}
                    onChange={() => setRole(r.role)}
                    className="sr-only"
                  />
                  <span className="flex items-center gap-2 text-[15px] font-medium text-ink">
                    <Icon name={r.icon} className={`h-[18px] w-[18px] ${active ? 'text-brand' : 'text-muted'}`} />
                    {r.title}
                  </span>
                  <span className="text-[13px] leading-snug text-muted">{r.body}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <AuthField label="Name" hint={hints.name} error={shown.name} errorId="name-msg">
          <input type="text" autoComplete={role === 'retailer' ? 'organization' : 'name'} autoFocus {...field('name')} />
        </AuthField>

        <AuthField label="Email" error={shown.email} errorId="email-msg">
          <input type="email" inputMode="email" autoComplete="email" {...field('email')} />
        </AuthField>

        <AuthField label="Mobile number" error={shown.phone} errorId="phone-msg">
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0300 1234567"
            {...field('phone')}
            className={`${field('phone').className} tnum`}
          />
        </AuthField>

        <AuthField label="Password" hint={hints.password} error={shown.password} errorId="password-msg">
          <input type="password" autoComplete="new-password" {...field('password')} />
        </AuthField>

        <AuthField label="Confirm password" error={shown.confirm} errorId="confirm-msg">
          <input type="password" autoComplete="new-password" {...field('confirm')} />
        </AuthField>

        {role === 'distributor' && (
          <AuthField label="Distributor sign-up code" hint={hints.signupCode} error={shown.signupCode} errorId="signupCode-msg">
            <input type="text" autoComplete="off" spellCheck={false} {...field('signupCode')} />
          </AuthField>
        )}

        <FormError message={error} />

        <button type="submit" disabled={submitting} className={authSubmitCls}>
          {submitting ? (
            'Sending your code…'
          ) : (
            <>
              Create account
              <Icon name="arrow" className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-brand underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

/** Step 2: the 6-digit code from the email. */
function ConfirmEmail({
  started,
  onResent,
  onBack,
}: {
  started: SignupStarted;
  onResent: (next: SignupStarted) => void;
  onBack: () => void;
}) {
  const { verifySignup } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<'verify' | 'resend' | null>(null);
  const [resendAt, setResendAt] = useState(() => Date.now() + started.resend_after_seconds * 1000);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const wait = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const minutes = Math.round(started.expires_in_seconds / 60);

  async function verify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    if (code.length !== 6) {
      setError('Enter the 6-digit code from the email.');
      return;
    }
    setBusy('verify');
    setError(null);
    setNotice(null);
    try {
      await verifySignup(started.signup_id, code);
      // Signed in: the page re-renders and goes to the role's home.
    } catch (err) {
      setError(errorText(err));
      setCode('');
      setBusy(null);
    }
  }

  async function resend() {
    setBusy('resend');
    setError(null);
    setNotice(null);
    try {
      const next = await api<SignupStarted>('/auth/signup/resend', {
        method: 'POST',
        body: JSON.stringify({ signup_id: started.signup_id }),
      });
      onResent(next);
      setResendAt(Date.now() + next.resend_after_seconds * 1000);
      setCode('');
      setNotice(`We sent a new code to ${next.email}.`);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <AuthLayout>
      <Kicker>Confirm your email</Kicker>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Check your inbox</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">
        We sent a 6-digit code to <span className="break-all font-medium text-ink">{started.email}</span>. It works
        for {minutes} minutes.
      </p>

      <form
        onSubmit={verify}
        noValidate
        className="mt-7 space-y-5 rounded-xl border border-line bg-surface p-5 sm:p-6"
      >
        <AuthField label="Code">
          <input
            type="text"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            value={code}
            // No maxLength: the browser would cut a pasted " 123456" to " 12345" before the
            // space is stripped. Keep the digits, then the first six.
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            disabled={busy !== null}
            className={`${authInputCls} tnum text-center text-xl tracking-[0.4em]`}
          />
        </AuthField>

        {notice && (
          <p role="status" className="text-sm text-pine">
            {notice}
          </p>
        )}
        <FormError message={error} />

        <button type="submit" disabled={busy !== null} className={authSubmitCls}>
          {busy === 'verify' ? (
            'Checking…'
          ) : (
            <>
              Confirm and continue
              <Icon name="arrow" className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
        <button
          type="button"
          onClick={onBack}
          disabled={busy !== null}
          className="text-muted underline-offset-4 transition-colors hover:text-ink hover:underline disabled:opacity-50"
        >
          Change details
        </button>
        <button
          type="button"
          onClick={() => void resend()}
          disabled={wait > 0 || busy !== null}
          className="tnum font-medium text-brand underline-offset-4 hover:underline disabled:text-muted disabled:no-underline"
        >
          {busy === 'resend' ? 'Sending…' : wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
        </button>
      </div>

      {import.meta.env.DEV && (
        <p className="mt-6 text-[13px] leading-relaxed text-muted">
          Development: if the server has no email set up, the code is printed in the API’s terminal.
        </p>
      )}
    </AuthLayout>
  );
}
