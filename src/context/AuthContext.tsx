import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  api,
  ApiError,
  refreshSession,
  setAccessToken,
  setSessionLostHandler,
  type AuthResponse,
  type TwoFactorChallenge,
  type UserView,
} from "../lib/api";

type User = UserView & {
  onboardingCompleted: boolean;
};

type AuthContextValue = {
  user: User | null;
  isAuthenticated: boolean;
  /** True while the saved session is being restored on page load. */
  initializing: boolean;
  login: (email: string, password: string, nin: string) => Promise<void>;
  register: (email: string, password: string, name: string, nin: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setOnboardingCompleted: (completed: boolean) => void;
  completeOnboarding: (data: unknown) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const toUser = (u: UserView): User => ({ ...u, onboardingCompleted: true });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);

  // Restore the session from the refresh cookie on first load.
  useEffect(() => {
    let cancelled = false;
    setSessionLostHandler(() => setUser(null));
    (async () => {
      try {
        if (await refreshSession()) {
          const me = await api<UserView>("/me");
          if (!cancelled) setUser(toUser(me));
        }
      } catch {
        /* stay logged out */
      } finally {
        if (!cancelled) setInitializing(false);
      }
    })();
    return () => {
      cancelled = true;
      setSessionLostHandler(null);
    };
  }, []);

  const startSession = (res: AuthResponse) => {
    setAccessToken(res.accessToken);
    setUser(toUser(res.user));
  };

  const login = useCallback(async (email: string, password: string, nin: string) => {
    const res = await api<AuthResponse | TwoFactorChallenge>("/auth/login", {
      method: "POST",
      body: { email, password, nin },
      noRetry: true,
    });
    if ("twoFactorRequired" in res) {
      throw new ApiError(
        403,
        "TWO_FACTOR_REQUIRED",
        "This account has two-factor authentication on. Two-factor sign-in isn't available in this beta yet.",
      );
    }
    startSession(res);
  }, []);

  const register = useCallback(async (email: string, password: string, name: string, nin: string) => {
    const res = await api<AuthResponse>("/auth/register", {
      method: "POST",
      body: { email, password, name, nin },
      noRetry: true,
    });
    startSession(res);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api<void>("/auth/logout", { method: "POST", noRetry: true });
    } catch {
      /* clear locally regardless */
    }
    setAccessToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const me = await api<UserView>("/me");
    setUser(toUser(me));
  }, []);

  const setOnboardingCompleted = useCallback((completed: boolean) => {
    setUser((prev) => (prev ? { ...prev, onboardingCompleted: completed } : prev));
  }, []);

  const completeOnboarding = useCallback(
    async (_data: unknown) => {
      void _data;
      setOnboardingCompleted(true);
    },
    [setOnboardingCompleted],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: !!user,
      initializing,
      login,
      register,
      logout,
      refreshUser,
      setOnboardingCompleted,
      completeOnboarding,
    }),
    [user, initializing, login, register, logout, refreshUser, setOnboardingCompleted, completeOnboarding],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
