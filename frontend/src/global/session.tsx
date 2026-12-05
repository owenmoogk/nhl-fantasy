import { apiGet } from '@api/client';
import type { Me } from '@api/types';
import type { ReactNode } from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

interface Session {
  /** The signed-in user, or { authenticated: false }. */
  me: Me;
  /** Replace it after login, logout or register (those calls return the new value). */
  setMe: (me: Me) => void;
}

const SessionContext = createContext<Session | null>(null);

/** Loads /api/me once, then renders the app; until then, nothing (like a page still loading). */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMeState] = useState<Me | null>(null);

  useEffect(() => {
    apiGet<Me>('/api/me').then(setMeState, (error: unknown) => {
      console.error(error);
      setMeState({ authenticated: false });
    });
  }, []);

  const setMe = useCallback((value: Me) => setMeState(value), []);

  if (!me) return null;
  return <SessionContext value={{ me, setMe }}>{children}</SessionContext>;
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession outside SessionProvider');
  return session;
}
