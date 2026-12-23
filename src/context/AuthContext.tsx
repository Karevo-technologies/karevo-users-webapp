import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  api,
  ApiError,
  refreshSession,
  setAccessToken,
  setSessionLostHandler,
  type AuthResponse,
  type EmailChallenge,
  type TwoFactorChallenge,
  type UserView,
} from "../lib/api";
import { stopPushHere } from "../lib/push";

type User = UserView & {
  onboardingCompleted: boolean;
};

/** What a password sign-in led to: a session, or an emailed code to enter first. */
export type LoginOutcome = { kind: "signedIn" } | { kind: "confirmEmail"; challengeToken: string };

export type RegisterDetails = {
  name: string;
  email: string;
  password: string;
  /** From POST /auth/register/verify: proves the email address. */
  signupToken: string;
};

type AuthContextValue = {
  user: User | null;
  isAuthenticated: boolean;
  /** True while the saved session is being restored on page load. */
  initializing: boolean;
  login: (email: string, password: string) => Promise<LoginOutcome>;
  /** The emailed code, after a login that answered `confirmEmail`. */
  confirmEmail: (challengeToken: string, code: string) => Promise<void>;
  register: (details: RegisterDetails) => Promise<void>;
  /** Sign in or sign up with the one-time code from Google's popup (see lib/google.ts). */
  loginWithGoogle: (code: string) => Promise<void>;
  loginWithApple: (idToken: string, name?: { firstName?: string; lastName?: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setOnboardingCompleted: (completed: boolean) => void;
  completeOnboarding: (data: unknown) => Promise<void>;
  /** Save a preset avatar id, or null to go back to initials. */
  setAvatar: (avatar: string | null) => Promise<void>;
  /** After an account made with Google sets its first password. Only `hasPassword` changes, so nothing is refetched. */
  markPasswordSet: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const toUser = (u: UserView): User => ({ ...u, onboardingCompleted: true });

const twoFactorUnavailable = () =>
  new ApiError(
    403,
    "TWO_FACTOR_REQUIRED",
    "This account has two-factor authentication on. Two-factor sign-in isn't available in this beta yet.",
  );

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

  /** Any sign-in answer: a session starts, or 2FA (not in this beta) is refused. */
  const startSession = (res: AuthResponse | TwoFactorChallenge | EmailChallenge) => {
    if ("twoFactorRequired" in res) throw twoFactorUnavailable();
    if ("emailVerificationRequired" in res) throw new ApiError(403, "EMAIL_NOT_VERIFIED", "Confirm your email to sign in.");
    setAccessToken(res.accessToken);
    setUser(toUser(res.user));
  };

  const login = useCallback(async (email: string, password: string): Promise<LoginOutcome> => {
    const res = await api<AuthResponse | TwoFactorChallenge | EmailChallenge>("/auth/login", {
      method: "POST",
      body: { email, password },
      noRetry: true,
    });
    if ("emailVerificationRequired" in res) return { kind: "confirmEmail", challengeToken: res.challengeToken };
    startSession(res);
    return { kind: "signedIn" };
  }, []);

  const confirmEmail = useCallback(async (challengeToken: string, code: string) => {
    const res = await api<AuthResponse | TwoFactorChallenge | EmailChallenge>("/auth/email/verify", {
      method: "POST",
      body: { challengeToken, code },
      noRetry: true,
    });
    startSession(res);
  }, []);

  const loginWithGoogle = useCallback(async (code: string) => {
    const res = await api<AuthResponse | TwoFactorChallenge>("/auth/google", {
      method: "POST",
      body: { code },
      noRetry: true,
    });
    startSession(res);
  }, []);

  /** Apple only sends the name the first time someone signs in with Apple. */
  const loginWithApple = useCallback(async (idToken: string, name?: { firstName?: string; lastName?: string }) => {
    const firstName = name?.firstName?.trim().slice(0, 60);
    const lastName = name?.lastName?.trim().slice(0, 60);
    const res = await api<AuthResponse | TwoFactorChallenge>("/auth/apple", {
      method: "POST",
      body: { idToken, ...(firstName || lastName ? { name: { firstName, lastName } } : {}) },
      noRetry: true,
    });
    startSession(res);
  }, []);

  const register = useCallback(async ({ name, email, password, signupToken }: RegisterDetails) => {
    const res = await api<AuthResponse>("/auth/register", {
      method: "POST",
      body: { name, email, password, signupToken },
      noRetry: true,
    });
    startSession(res);
  }, []);

  const logout = useCallback(async () => {
    // Signing out on purpose stops push alerts on this browser, while still
    // signed in to tell the server. Sign-outs for inactivity don't come here.
    await stopPushHere();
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

  const setAvatar = useCallback(async (avatar: string | null) => {
    const me = await api<UserView>("/me", { method: "PATCH", body: { avatar } });
    setUser((prev) => (prev ? { ...toUser(me), onboardingCompleted: prev.onboardingCompleted } : toUser(me)));
  }, []);

  const markPasswordSet = useCallback(() => {
    setUser((prev) => (prev ? { ...prev, hasPassword: true } : prev));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: !!user,
      initializing,
      login,
      confirmEmail,
      register,
      loginWithGoogle,
      loginWithApple,
      logout,
      refreshUser,
      setOnboardingCompleted,
      completeOnboarding,
      setAvatar,
      markPasswordSet,
    }),
    [user, initializing, login, confirmEmail, register, loginWithGoogle, loginWithApple, logout, refreshUser, setOnboardingCompleted, completeOnboarding, setAvatar, markPasswordSet],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
