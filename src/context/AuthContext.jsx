import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const DEMO_STORAGE_KEY = 'job-tracker-demo-mode';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [isDemo, setIsDemo] = useState(
    () => sessionStorage.getItem(DEMO_STORAGE_KEY) === 'true'
  );
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      if (currentSession) {
        setIsDemo(false);
        sessionStorage.removeItem(DEMO_STORAGE_KEY);
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        setIsDemo(false);
        sessionStorage.removeItem(DEMO_STORAGE_KEY);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (email, password) => {
    if (!supabase) {
      return { error: { message: 'Supabase non configuré (.env manquant).' } };
    }
    return supabase.auth.signInWithPassword({ email, password });
  }, []);

  const signUp = useCallback(async (email, password) => {
    if (!supabase) {
      return { error: { message: 'Supabase non configuré (.env manquant).' } };
    }
    return supabase.auth.signUp({ email, password });
  }, []);

  const enterDemoMode = useCallback(() => {
    sessionStorage.setItem(DEMO_STORAGE_KEY, 'true');
    setIsDemo(true);
  }, []);

  const signOut = useCallback(async () => {
    if (isDemo) {
      sessionStorage.removeItem(DEMO_STORAGE_KEY);
      setIsDemo(false);
      return { error: null };
    }
    if (!supabase) return { error: null };
    return supabase.auth.signOut();
  }, [isDemo]);

  const demoUser = useMemo(
    () => ({ id: 'demo-user', email: 'demo@jobtracker.app' }),
    []
  );

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? (isDemo ? demoUser : null),
      isDemo,
      loading,
      isConfigured: isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
      enterDemoMode,
    }),
    [session, isDemo, demoUser, loading, signIn, signUp, signOut, enterDemoMode]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé à l’intérieur de AuthProvider.');
  }
  return context;
}
