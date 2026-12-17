import type { Session } from '@supabase/supabase-js';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { supabase } from './supabase';

type AuthState = {
  session: Session | null;
  loading: boolean;
  /** True after a password-reset e-mail link signed the user in, until a new password is saved. */
  recovery: boolean;
  clearRecovery: () => void;
};

const AuthContext = createContext<AuthState>({
  session: null,
  loading: true,
  recovery: false,
  clearRecovery: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Pick<AuthState, 'session' | 'loading'>>({ session: null, loading: true });
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setState({ session: data.session, loading: false }))
      .catch(() => setState({ session: null, loading: false }));

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_OUT') setRecovery(false);
      setState({ session, loading: false });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext value={{ ...state, recovery, clearRecovery: () => setRecovery(false) }}>{children}</AuthContext>;
}

export function useAuth() {
  return use(AuthContext);
}
