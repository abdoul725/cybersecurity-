import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import type { DashboardStats, PhishingAttemptRecord, Profile } from '../types';

interface AuthContextValue {
  profile: Profile | null;
  stats: DashboardStats | null;
  attempts: PhishingAttemptRecord[];
  loading: boolean;
  authModalOpen: boolean;
  openAuthModal: (defaultTab?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  authModalTab: 'login' | 'register';
  setAuthModalTab: (tab: 'login' | 'register') => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (fullName: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginDemo: (role: 'user' | 'admin') => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  updateProfileLocally: (nextProfile: Profile) => void;
  apiFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Token kept strictly in JS/React memory (never localStorage or sessionStorage)
  const tokenRef = useRef<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [attempts, setAttempts] = useState<PhishingAttemptRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');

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
      setStats(null);
      setAttempts([]);
      return;
    }
    try {
      const res = await apiFetch('/api/auth/me');
      if (!res.ok) {
        tokenRef.current = null;
        setProfile(null);
        setStats(null);
        setAttempts([]);
        return;
      }
      const data = await res.json();
      setProfile(data.profile);
      setStats(data.stats);
      setAttempts(data.attempts ?? []);
    } catch {
      // Keep current state on transient network glitch
    }
  }, [apiFetch]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser && !tokenRef.current?.startsWith('cg.')) {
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

  const openAuthModal = useCallback((defaultTab: 'login' | 'register' = 'login') => {
    setAuthModalTab(defaultTab);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Sign in failed.');
      }
      tokenRef.current = data.token;
      setProfile(data.profile);
      await refreshMe();
      setAuthModalOpen(false);
    },
    [refreshMe]
  );

  const registerWithEmail = useCallback(
    async (fullName: string, email: string, password: string) => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Account creation failed.');
      }
      tokenRef.current = data.token;
      setProfile(data.profile);
      await refreshMe();
      setAuthModalOpen(false);
    },
    [refreshMe]
  );

  const loginWithGoogle = useCallback(async () => {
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
    if (!syncRes.ok) {
      throw new Error('Failed to sync Google profile.');
    }
    await refreshMe();
    setAuthModalOpen(false);
  }, [refreshMe]);

  const loginDemo = useCallback(
    async (role: 'user' | 'admin') => {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to start demo session.');
      }
      tokenRef.current = data.token;
      setProfile(data.profile);
      await refreshMe();
      setAuthModalOpen(false);
    },
    [refreshMe]
  );

  const logout = useCallback(async () => {
    tokenRef.current = null;
    setProfile(null);
    setStats(null);
    setAttempts([]);
    try {
      await firebaseSignOut(auth);
    } catch {
      // Ignore if user wasn't signed in via Firebase
    }
  }, []);

  const updateProfileLocally = useCallback((nextProfile: Profile) => {
    setProfile(nextProfile);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        profile,
        stats,
        attempts,
        loading,
        authModalOpen,
        openAuthModal,
        closeAuthModal,
        authModalTab,
        setAuthModalTab,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        loginDemo,
        logout,
        refreshMe,
        updateProfileLocally,
        apiFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
