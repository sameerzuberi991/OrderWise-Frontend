import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { api, getToken, setSessionExpiredHandler, setToken } from './api';
import type { LoginResponse, Role, User } from './types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  /** True while a stored token is being checked on app load. */
  loading: boolean;
  /** Rejects with an Error whose message is safe to show to the user. */
  login: (phone: string, password: string) => Promise<User>;
  /** Confirm the emailed sign-up code; creates the account and signs it in. */
  verifySignup: (signupId: string, code: string) => Promise<User>;
  /** TEMPORARY (dev server only): sign in as a seeded demo account. */
  demoLogin: (role: Role) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(getToken);
  // Only "loading" if there is a stored token to validate.
  const [loading, setLoading] = useState<boolean>(() => getToken() !== null);

  // api() clears the token on a 401; mirror that here so the app shows login.
  useEffect(
    () =>
      setSessionExpiredHandler(() => {
        setUser(null);
        setTokenState(null);
      }),
    []
  );

  // On app load, check that the stored token still works.
  useEffect(() => {
    if (getToken() === null) return;
    let cancelled = false;
    api<User>('/auth/me')
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {
        // 401 → api() already cleared the token. Anything else (server down):
        // show login but keep the token, so a reload works once it is back.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const startSession = useCallback((res: LoginResponse): User => {
    setToken(res.access_token);
    setTokenState(res.access_token);
    setUser(res.user);
    return res.user;
  }, []);

  // The API field is still called `pin`: it takes a seeded login's PIN or a password.
  const login = useCallback(
    async (phone: string, password: string): Promise<User> =>
      startSession(
        await api<LoginResponse>('/auth/login', { method: 'POST', body: JSON.stringify({ phone, pin: password }) })
      ),
    [startSession]
  );

  const verifySignup = useCallback(
    async (signupId: string, code: string): Promise<User> =>
      startSession(
        await api<LoginResponse>('/auth/signup/verify', {
          method: 'POST',
          body: JSON.stringify({ signup_id: signupId, code }),
        })
      ),
    [startSession]
  );

  const demoLogin = useCallback(
    async (role: Role): Promise<User> =>
      startSession(
        await api<LoginResponse>('/dev/demo-login', { method: 'POST', body: JSON.stringify({ role }) })
      ),
    [startSession]
  );

  const logout = useCallback(() => {
    setToken(null);
    setTokenState(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, token: user ? token : null, loading, login, verifySignup, demoLogin, logout }),
    [user, token, loading, login, verifySignup, demoLogin, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

/** Where each role lands after login. */
export function roleHome(role: Role): string {
  return role === 'retailer' ? '/retailer' : '/distributor';
}
