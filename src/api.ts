// Single place the dashboards talk to the servers from.
//
// Two backends exist during the transition:
//   api()       → the FastAPI backend (auth + everything new)
//   legacyApi() → the old Node prototype: only the WhatsApp simulator's webhook

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
export const LEGACY_API_URL = import.meta.env.VITE_LEGACY_API_URL || 'http://localhost:3001';

/** An error response from a server, or `status: 0` when it could not be reached. */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// Session token. Lives here (not in React state) so api() can attach it and
// drop it on a 401; AuthProvider subscribes to hear about that.
// ---------------------------------------------------------------------------

const TOKEN_KEY = 'orderwise.token';

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null; // storage blocked (private mode etc.) — session lasts until reload
  }
}

let token: string | null = readStoredToken();
let onSessionExpired: (() => void) | null = null;

export function getToken(): string | null {
  return token;
}

export function setToken(next: string | null): void {
  token = next;
  try {
    if (next) localStorage.setItem(TOKEN_KEY, next);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage blocked — keep the in-memory token only */
  }
}

/** Called when the server rejects our token. Returns an unsubscribe function. */
export function setSessionExpiredHandler(handler: () => void): () => void {
  onSessionExpired = handler;
  return () => {
    if (onSessionExpired === handler) onSessionExpired = null;
  };
}

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

async function parseBody<T>(res: Response): Promise<T> {
  // 204 has no body; callers type those requests as api<void>(...).
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** FastAPI sends `{ detail: "..." }`, or a list of `{ msg }` for validation errors. */
function fastApiMessage(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || !('detail' in body)) return null;
  const { detail } = body;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    const msgs = detail
      .map((d: unknown) =>
        typeof d === 'object' && d !== null && 'msg' in d && typeof d.msg === 'string' ? d.msg : null
      )
      .filter((m): m is string => m !== null);
    if (msgs.length > 0) return msgs.join('; ');
  }
  return null;
}

function legacyMessage(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || !('error' in body)) return null;
  return typeof body.error === 'string' && body.error ? body.error : null;
}

async function errorMessage(
  res: Response,
  fallback: string,
  pick: (body: unknown) => string | null
): Promise<string> {
  try {
    return pick(await res.json()) ?? fallback;
  } catch {
    return fallback; // non-JSON error body — keep the generic message
  }
}

/** The FastAPI backend. Sends the bearer token when logged in. */
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const sentToken = token;
  const headers = new Headers(options.headers);
  // FormData: leave Content-Type unset so the browser adds the multipart boundary.
  if (options.body != null && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (sentToken) headers.set('Authorization', `Bearer ${sentToken}`);

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new ApiError("Can't reach the OrderWise server. Check your connection and try again.", 0);
  }

  if (!res.ok) {
    const msg = await errorMessage(res, `${options.method || 'GET'} ${path} → ${res.status}`, fastApiMessage);
    // Our token was rejected: end the session so the app returns to login.
    // (A 401 on an unauthenticated request, e.g. a wrong PIN, is just an error.)
    if (res.status === 401 && sentToken && sentToken === token) {
      setToken(null);
      onSessionExpired?.();
    }
    throw new ApiError(msg, res.status);
  }
  return parseBody<T>(res);
}

/** The old Node prototype. No auth; errors arrive as `{ error: "..." }`. */
export async function legacyApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${LEGACY_API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    // Prefer the server's own error message when it sends one.
    const msg = await errorMessage(res, `${options.method || 'GET'} ${path} → ${res.status}`, legacyMessage);
    throw new ApiError(msg, res.status);
  }
  return parseBody<T>(res);
}

/** Message to show for anything caught from a request. */
export function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
