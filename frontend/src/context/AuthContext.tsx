import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_CITY_ID } from '@/constants/cities';
import { api, getStoredToken, setStoredToken } from '@/services/api';
import type { NotificationPreferences, UserProfile } from '@/types/models';

const GUEST_KEY = 'janaza_guest_mode';

const DEFAULT_PREFS: NotificationPreferences = {
  enabled: true,
  cityIds: [DEFAULT_CITY_ID],
  radiusKm: 5,
};

interface AuthContextValue {
  user: UserProfile | null;
  isGuest: boolean;
  isAuthenticated: boolean;
  isAuthReady: boolean;
  notificationPrefs: NotificationPreferences;
  loginWithEmail: (email: string, password: string) => Promise<UserProfile>;
  registerWithEmail: (
    displayName: string,
    email: string,
    password: string
  ) => Promise<UserProfile>;
  loginWithGoogleToken: (idToken: string) => Promise<UserProfile>;
  continueAsGuest: () => void;
  signOut: () => void;
  deleteAccount: () => Promise<void>;
  updateNotificationPrefs: (prefs: NotificationPreferences) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(() => {
    try {
      return localStorage.getItem(GUEST_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setIsAuthReady(true);
      return;
    }
    api
      .getMe()
      .then(({ user: me }) => {
        setUser(me);
        setIsGuest(false);
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => {
        setIsAuthReady(true);
      });
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const { token, user: loggedIn } = await api.login(email, password);
    setStoredToken(token);
    localStorage.removeItem(GUEST_KEY);
    setUser(loggedIn);
    setIsGuest(false);
    return loggedIn;
  }, []);

  const registerWithEmail = useCallback(
    async (displayName: string, email: string, password: string) => {
      const { token, user: created } = await api.register(displayName, email, password);
      setStoredToken(token);
      localStorage.removeItem(GUEST_KEY);
      setUser(created);
      setIsGuest(false);
      return created;
    },
    []
  );

  const loginWithGoogleToken = useCallback(async (idToken: string) => {
    const { token, user: googleUser } = await api.googleLogin(idToken);
    setStoredToken(token);
    localStorage.removeItem(GUEST_KEY);
    setUser(googleUser);
    setIsGuest(false);
    return googleUser;
  }, []);

  const continueAsGuest = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setIsGuest(true);
    try {
      localStorage.setItem(GUEST_KEY, '1');
    } catch {
      // Ignore
    }
  }, []);

  const signOut = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setIsGuest(false);
    try {
      localStorage.removeItem(GUEST_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const deleteAccount = useCallback(async () => {
    await api.deleteAccount();
    setStoredToken(null);
    setUser(null);
    setIsGuest(false);
    try {
      localStorage.removeItem(GUEST_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const updateNotificationPrefs = useCallback(
    async (prefs: NotificationPreferences) => {
      const { user: updated } = await api.updatePreferences(prefs);
      setUser(updated);
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isGuest,
        isAuthenticated: user !== null,
        isAuthReady,
        notificationPrefs: user?.notificationPrefs ?? DEFAULT_PREFS,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogleToken,
        continueAsGuest,
        signOut,
        deleteAccount,
        updateNotificationPrefs,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
