import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import type { Profile } from '../types';

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  affiliation: string;
  departmentOrFaculty: string;
  staffOrRegNo?: string;
}

interface AuthContextValue {
  profile: Profile | null;
  summary: { myTotalReports: number; myOpenReports: number } | null;
  loading: boolean;
  loginWithEmail: (email: string, password: string) => Promise<Profile>;
  registerWithEmail: (payload: RegisterPayload) => Promise<Profile>;
  loginWithGoogle: () => Promise<Profile>;
  loginDemo: (role: 'reporter' | 'analyst' | 'admin') => Promise<Profile>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  apiFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const tokenRef = useRef<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [summary, setSummary] = useState<{ myTotalReports: number; myOpenReports: number } | null>(
    null
  );
  const [loading, setLoading] = useState<boolean>(true);

  const apiFetch = useCallback(async (input: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    if (!headers.has('Content-Type') && init.body) {
      headers.set('Content-Type', 'application/json');
    }
    if (tokenRef.current) {
      headers.set('Authorization', `Bearer ${tokenRef.current}`);
    }
    return fetch(input, { ...init, headers });
  }, []);

  const refreshMe = useCallback(async () => {
    if (!tokenRef.current) {
      setProfile(null);
      setSummary(null);
      return;
    }
    try {
      const res = await apiFetch('/api/auth/me');
      if (!res.ok) {
        tokenRef.current = null;
        setProfile(null);
        setSummary(null);
        return;
      }
      const data = await res.json();
      setProfile(data.profile);
      setSummary(data.summary ?? null);
    } catch {
      // Retain state on transient error
    }
  }, [apiFetch]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser && !tokenRef.current?.startsWith('fud.')) {
        try {
          const idToken = await firebaseUser.getIdToken();
          tokenRef.current = idToken;
          await refreshMe();
        } catch {
          tokenRef.current = null;
          setProfile(null);
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [refreshMe]);

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<Profile> => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sign in failed.');
      tokenRef.current = data.token;
      setProfile(data.profile);
      await refreshMe();
      return data.profile;
    },
    [refreshMe]
  );

  const registerWithEmail = useCallback(
    async (payload: RegisterPayload): Promise<Profile> => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed.');
      tokenRef.current = data.token;
      setProfile(data.profile);
      await refreshMe();
      return data.profile;
    },
    [refreshMe]
  );

  const loginWithGoogle = useCallback(async (): Promise<Profile> => {
    const credential = await signInWithPopup(auth, googleAuthProvider);
    const idToken = await credential.user.getIdToken();
    tokenRef.current = idToken;
    const syncRes = await fetch('/api/auth/firebase-sync', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
    });
    const data = await syncRes.json();
    if (!syncRes.ok) throw new Error(data.error || 'Google sign-in sync failed.');
    setProfile(data.profile);
    await refreshMe();
    return data.profile;
  }, [refreshMe]);

  const loginDemo = useCallback(
    async (role: 'reporter' | 'analyst' | 'admin'): Promise<Profile> => {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Demo login failed.');
      tokenRef.current = data.token;
      setProfile(data.profile);
      await refreshMe();
      return data.profile;
    },
    [refreshMe]
  );

  const logout = useCallback(async () => {
    tokenRef.current = null;
    setProfile(null);
    setSummary(null);
    try {
      await firebaseSignOut(auth);
    } catch {
      // Ignore if signed in via password/demo
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        profile,
        summary,
        loading,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        loginDemo,
        logout,
        refreshMe,
        apiFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
