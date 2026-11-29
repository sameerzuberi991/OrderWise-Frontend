import { useCallback, useEffect, useState } from 'react';
import { api, errorText } from './api';

export interface ApiResource<T> {
  /** The last successful response; kept while a refresh is in flight or fails. */
  data: T | null;
  error: string | null;
  loading: boolean;
  /** Fetch again (e.g. a Retry button). */
  reload: () => void;
}

/**
 * GET `path` from the FastAPI backend on mount, whenever `path` or `refreshKey`
 * changes, and on reload(). The request is aborted on unmount or when superseded.
 */
export function useApi<T>(path: string, refreshKey: unknown = 0): ApiResource<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    api<T>(path, { signal: ctrl.signal }).then(
      (next) => {
        if (ctrl.signal.aborted) return;
        setData(next);
        setError(null);
        setLoading(false);
      },
      (err: unknown) => {
        if (ctrl.signal.aborted) return;
        setError(errorText(err));
        setLoading(false);
      }
    );
    return () => ctrl.abort();
  }, [path, refreshKey, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { data, error, loading, reload };
}
