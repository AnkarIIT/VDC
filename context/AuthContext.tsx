'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { ApiError, api, getStoredToken, setStoredToken } from '@/lib/api';
import type { Profile } from '@/lib/types';

const GREETING_STORE_KEY = 'vdc_member_greetings';

function rememberMemberName(profile: Profile | null): void {
  if (!profile?.email || !profile.full_name?.trim()) return;
  try {
    const raw = window.localStorage.getItem(GREETING_STORE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[profile.email.trim().toLowerCase()] = profile.full_name.trim();
    window.localStorage.setItem(GREETING_STORE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

export function getRememberedName(email: string): string {
  const key = email.trim().toLowerCase();
  if (!key) return '';
  try {
    const raw = window.localStorage.getItem(GREETING_STORE_KEY);
    if (!raw) return '';
    const map = JSON.parse(raw) as Record<string, string>;
    return typeof map[key] === 'string' ? map[key] : '';
  } catch {
    return '';
  }
}

interface AuthContextValue {
  profile: Profile | null;
  loading: boolean;
  isAuthenticated: boolean;
  refreshProfile: () => Promise<Profile | null>;
  signup: (email: string, password: string) => Promise<Profile>;
  login: (email: string, password: string) => Promise<Profile>;
  loginWithGoogleDemo: (email?: string) => Promise<Profile>;
  setProfileState: (profile: Profile) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async (): Promise<Profile | null> => {
    const token = getStoredToken();
    if (!token) {
      setProfile(null);
      return null;
    }
    try {
      const me = await api.getMe();
      setProfile(me);
      rememberMemberName(me);
      return me;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setStoredToken(null);
        setProfile(null);
      }
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshProfile();
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshProfile]);

  const signup = useCallback(async (email: string, password: string): Promise<Profile> => {
    const res = await api.signup(email, password);
    setStoredToken(res.token);
    setProfile(res.profile);
    rememberMemberName(res.profile);
    return res.profile;
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<Profile> => {
    const res = await api.login(email, password);
    setStoredToken(res.token);
    setProfile(res.profile);
    rememberMemberName(res.profile);
    return res.profile;
  }, []);

  const loginWithGoogleDemo = useCallback(async (email?: string): Promise<Profile> => {
    const res = await api.googleDemo(email);
    setStoredToken(res.token);
    setProfile(res.profile);
    rememberMemberName(res.profile);
    return res.profile;
  }, []);

  const setProfileState = useCallback((next: Profile) => {
    setProfile(next);
    rememberMemberName(next);
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setProfile(null);
  }, []);

  // Mid-session 401s (token expired after boot) clear the session here so
  // route guards send the member to /login. lib/api.ts dispatches the event.
  useEffect(() => {
    const handler = () => {
      setStoredToken(null);
      setProfile(null);
    };
    window.addEventListener('vdc:unauthorized', handler);
    return () => window.removeEventListener('vdc:unauthorized', handler);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        profile,
        loading,
        isAuthenticated: Boolean(profile),
        refreshProfile,
        signup,
        login,
        loginWithGoogleDemo,
        setProfileState,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
