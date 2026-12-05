import { ApiError, apiGet } from '@api/client';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { loginPath } from './paths';
import { useSession } from './session';

interface ApiData<T> {
  data: T | null;
  /** The server's `error` message (e.g. "Player does not exist"), if the call failed. */
  error: string | null;
  /** Fetch again, e.g. after starring something. */
  reload: () => void;
  /**
   * Goes up by one on every load. Sortable tables use it as their React key, so new data
   * gives a fresh table, in the order the server sent, as a page reload did.
   */
  version: number;
}

/**
 * GET a login-required endpoint. Not signed in (or the session expired) sends you to
 * the login page with ?next=, as Django's @login_required did.
 */
export function useApiData<T>(path: string): ApiData<T> {
  const { me, setMe } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [state, setState] = useState<Omit<ApiData<T>, 'reload'>>({
    data: null,
    error: null,
    version: 0,
  });
  const [reloads, setReloads] = useState(0);
  const here = location.pathname + location.search;

  useEffect(() => {
    if (!me.authenticated) {
      void navigate(loginPath(here), { replace: true });
      return;
    }
    let cancelled = false;
    apiGet<T>(path).then(
      (data) => {
        if (!cancelled) {
          setState((s) => ({ data, error: null, version: s.version + 1 }));
        }
      },
      (error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          setMe({ authenticated: false });
          return;
        }
        console.error(error);
        setState((s) => ({
          data: null,
          error: error instanceof Error ? error.message : String(error),
          version: s.version + 1,
        }));
      }
    );
    return () => {
      cancelled = true;
    };
  }, [path, reloads, me.authenticated, navigate, here, setMe]);

  const reload = useCallback(() => setReloads((n) => n + 1), []);
  return { ...state, reload };
}
