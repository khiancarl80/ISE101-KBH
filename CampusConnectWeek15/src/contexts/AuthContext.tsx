import { createContext, useContext, useEffect, useState } from 'react';
import type { PropsWithChildren } from 'react';
import type { Session } from '@supabase/supabase-js';

import { getSupabaseClient } from '@/lib/supabase';

interface AuthContextValue {
  session: Session | null;
  loading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  loading: true,
  error: null,
});

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};

    void Promise.resolve()
      .then(() => {
        if (!active) {
          return;
        }

        const supabase = getSupabaseClient();
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          if (!active) {
            return;
          }
          setSession(nextSession);
          setError(null);
          setLoading(false);
        });
        unsubscribe = () => subscription.unsubscribe();

        return supabase.auth.getSession().then(({ data, error: sessionError }) => {
          if (sessionError) {
            throw sessionError;
          }
          if (active) {
            setSession(data.session);
            setLoading(false);
          }
        });
      })
      .catch(() => {
        if (active) {
          console.warn('Unable to initialize or restore authentication session.');
          setSession(null);
          setError('Unable to restore your sign-in session. Check the app configuration and try again.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ session, loading, error }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
