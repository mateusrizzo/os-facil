import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { supabase } from '../../lib/supabase';

type AuthState = {
  session: Session | null;
  // true até a sessão guardada no aparelho ser lida pela primeira vez.
  loading: boolean;
};

const AuthContext = createContext<AuthState | null>(null);

// A sessão vem do aparelho (getSession), então funciona offline. Depois,
// onAuthStateChange avisa de login, logout e renovação do token.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setLoading(false));

    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={{ session, loading }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (value === null) {
    throw new Error('useAuth precisa estar dentro do AuthProvider.');
  }
  return value;
}
