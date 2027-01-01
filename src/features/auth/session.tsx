import { isAuthRetryableFetchError, type Session, type User } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { clearTaskStatusChanges } from '@/features/tasks/useTaskStatus';
import { resetTaskViewPrefs } from '@/features/tasks/viewPrefs';
import { queryClient } from '@/lib/queryClient';
import { supabase } from '@/lib/supabase';

export type SessionState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; session: Session }
  // A session is stored but could not be refreshed for lack of connection.
  // The user has not signed out, so they must not be sent to /login.
  | { status: 'unreachable' };

type SessionContextValue = SessionState & { retry: () => void };

const SessionContext = createContext<SessionContextValue | null>(null);

// getSession reports network errors; the INITIAL_SESSION event reports them
// as a null session, which would look like a sign-out.
async function readStoredSession(): Promise<SessionState> {
  const { data, error } = await supabase.auth.getSession();
  if (data.session) return { status: 'signedIn', session: data.session };
  if (isAuthRetryableFetchError(error)) return { status: 'unreachable' };
  return { status: 'signedOut' };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ status: 'loading' });

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    readStoredSession().then(setState);
  }, []);

  useEffect(() => {
    readStoredSession().then(setState);

    // Only local work here: calling Supabase inside this callback can deadlock the client.
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return;
      if (event === 'SIGNED_OUT') {
        queryClient.clear();
        clearTaskStatusChanges();
        resetTaskViewPrefs();
        setState({ status: 'signedOut' });
      } else if (session) {
        setState({ status: 'signedIn', session });
      }
    });

    return () => data.subscription.unsubscribe();
  }, []);

  return <SessionContext.Provider value={{ ...state, retry }}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}

// Null for a moment after signing out, before the route guard removes the screen.
export function useCurrentUser(): User | null {
  const value = useSession();
  return value.status === 'signedIn' ? value.session.user : null;
}
