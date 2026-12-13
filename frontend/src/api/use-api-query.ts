import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/auth-context';
import { apiRequest, errorMessage } from './client';

type QueryState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T };

/**
 * GETs `path` with the signed-in user's token, refetching when the path changes (e.g. new search
 * filters). A response for a path that is no longer current is dropped, so a slow old request
 * can never overwrite newer results.
 *
 * reload() starts over from the loading state (a retry after an error); refresh() refetches
 * while keeping the current data on screen (after the user changed something).
 */
export function useApiQuery<T>(path: string) {
  const { token } = useAuth();
  const [state, setState] = useState<QueryState<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const quietly = useRef(false);

  useEffect(() => {
    let current = true;
    if (!quietly.current) setState({ status: 'loading' });
    quietly.current = false;
    apiRequest<T>(path, { token }).then(
      (data) => current && setState({ status: 'success', data }),
      (caught: unknown) => current && setState({ status: 'error', message: errorMessage(caught) }),
    );
    return () => {
      current = false;
    };
  }, [path, token, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const refresh = useCallback(() => {
    quietly.current = true;
    setAttempt((n) => n + 1);
  }, []);
  return { ...state, reload, refresh };
}
