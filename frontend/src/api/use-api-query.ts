import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/auth-context';
import { apiRequest, errorMessage } from './client';

type QueryState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T };

/**
 * GETs `path` with the signed-in user's token, refetching when the path changes (e.g. new search
 * filters) or when reload() is called. A response for a path that is no longer current is
 * dropped, so a slow old request can never overwrite newer results.
 */
export function useApiQuery<T>(path: string) {
  const { token } = useAuth();
  const [state, setState] = useState<QueryState<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState({ status: 'loading' });
    apiRequest<T>(path, { token }).then(
      (data) => current && setState({ status: 'success', data }),
      (caught: unknown) => current && setState({ status: 'error', message: errorMessage(caught) }),
    );
    return () => {
      current = false;
    };
  }, [path, token, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, reload };
}
