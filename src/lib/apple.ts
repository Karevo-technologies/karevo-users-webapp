import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api, errorMessage } from "./api";

/*
 * Sign in with Apple, browser half (backend D-45). Apple's script opens Apple's
 * sign-in in a popup and hands back an ID token; karevo-be checks it against
 * Apple's keys. A one-time nonce from the API (GET /auth/apple/nonce, also kept
 * in a 10-minute cookie) goes into the token, so a token can't be replayed from
 * another browser. The same popup confirms it's really them before a sensitive
 * change on an account made with Apple.
 *
 * Needs VITE_APPLE_CLIENT_ID: the Services ID that the API's APPLE_CLIENT_ID
 * names. Without it the Apple buttons are hidden. Apple only opens for return
 * URLs registered on that Services ID: this site's /login.
 *
 * The nonce cookie holds one nonce at a time, so the next one is only fetched
 * after the request that used a token has finished (refreshNonce).
 */

const CLIENT_ID = (import.meta.env.VITE_APPLE_CLIENT_ID as string | undefined)?.trim() || undefined;
const SCRIPT_SRC = "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";
/** The API's nonce cookie lasts 10 minutes; keep a fresh one while the screen is open. */
const NONCE_REFRESH_MS = 8 * 60 * 1000;

export const APPLE_SIGN_IN_ENABLED = Boolean(CLIENT_ID);

export type AppleName = { firstName?: string; lastName?: string };
type AppleConfig = { clientId: string; scope: string; redirectURI: string; nonce?: string; usePopup: boolean };
type AppleResponse = { authorization: { id_token: string; code?: string }; user?: { email?: string; name?: AppleName } };

declare global {
  interface Window {
    AppleID?: { auth: { init: (config: AppleConfig) => void; signIn: () => Promise<AppleResponse> } };
  }
}

/** The person closed Apple's popup: not an error worth showing. */
export class AppleCancelled extends Error {}

/** Something went wrong on Apple's side; the message is written for the person. */
export class AppleError extends Error {}

/** What to tell the person after a step that used Apple's popup; null when they just closed it. */
export function appleStepError(e: unknown): string | null {
  if (e instanceof AppleCancelled) return null;
  if (e instanceof AppleError) return e.message;
  return errorMessage(e);
}

let scriptLoading: Promise<void> | null = null;

function loadAppleScript(): Promise<void> {
  if (window.AppleID?.auth) return Promise.resolve();
  scriptLoading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoading = null; // let a later visit retry
      reject(new AppleError("Couldn't reach Apple. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });
  return scriptLoading;
}

function toAppleError(err: unknown): Error {
  const code = (err as { error?: string } | null)?.error;
  if (code === "popup_closed_by_user" || code === "user_cancelled_authorize") return new AppleCancelled();
  if (code === "popup_blocked_by_browser") return new AppleError("Your browser blocked Apple's window. Allow pop-ups for Karevo and try again.");
  return new AppleError("Apple sign-in didn't work. Please try again.");
}

/**
 * Apple's popup, for an ID token. Loads Apple's script and a nonce when the
 * screen mounts, so `requestToken` can open the popup straight from a click:
 * browsers block popups opened after an await. Call `requestToken`
 * synchronously in the click handler, then `refreshNonce` once the request
 * that used the token has finished. `enabled` false loads nothing.
 */
export function useAppleIdToken(enabled = true) {
  const active = enabled && APPLE_SIGN_IN_ENABLED;
  const nonce = useRef<string | null>(null);
  const ready = useRef(false);

  const refreshNonce = useCallback(() => {
    if (!active) return;
    api<{ nonce: string }>("/auth/apple/nonce", { noRetry: true })
      .then((r) => {
        nonce.current = r.nonce;
      })
      .catch(() => {
        nonce.current = null;
      });
  }, [active]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    loadAppleScript()
      .then(() => {
        if (!cancelled && window.AppleID) ready.current = true;
      })
      .catch(() => {
        /* Reported when they tap the button. */
      });
    refreshNonce();
    const timer = window.setInterval(refreshNonce, NONCE_REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [active, refreshNonce]);

  const requestToken = useCallback((): Promise<{ idToken: string; name?: AppleName }> => {
    if (!CLIENT_ID) return Promise.reject(new AppleError("Apple sign-in isn't set up yet."));
    const appleId = window.AppleID;
    if (!ready.current || !appleId) return Promise.reject(new AppleError("Apple is still loading. Try again in a moment."));
    const n = nonce.current;
    if (!n) {
      refreshNonce();
      return Promise.reject(new AppleError("Couldn't reach Karevo. Check your connection and try again."));
    }
    nonce.current = null; // it works once
    appleId.auth.init({ clientId: CLIENT_ID, scope: "name email", redirectURI: `${window.location.origin}/login`, nonce: n, usePopup: true });
    return appleId.auth.signIn().then(
      // synchronously, inside the click
      (res) => ({ idToken: res.authorization.id_token, name: res.user?.name }),
      (err: unknown) => {
        throw toAppleError(err);
      },
    );
  }, [refreshNonce]);

  return { available: active, requestToken, refreshNonce };
}

/** "Continue with Apple" for a sign-in or sign-up screen. */
export function useAppleSignIn() {
  const { loginWithApple } = useAuth();
  const navigate = useNavigate();
  const { requestToken, refreshNonce } = useAppleIdToken();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const signIn = useCallback(() => {
    setError("");
    const token = requestToken(); // synchronously, inside the click
    setBusy(true);
    token
      .then(({ idToken, name }) => loginWithApple(idToken, name))
      .then(() => navigate("/dashboard"))
      .catch((e: unknown) => {
        setError(appleStepError(e) ?? "");
        refreshNonce();
      })
      .finally(() => setBusy(false));
  }, [requestToken, refreshNonce, loginWithApple, navigate]);

  return { signIn, busy, error };
}
