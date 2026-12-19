import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "./api";

/*
 * Google sign-in, browser half. Google Identity Services opens Google's
 * account picker in a popup and hands us a one-time code (the "code model":
 * https://developers.google.com/identity/oauth2/web/guides/use-code-model).
 * karevo-be swaps the code for the person's verified Google identity, so no
 * Google token ever lives in the browser. The same code also confirms it's
 * really them before a sensitive change on an account made with Google.
 *
 * Needs VITE_GOOGLE_CLIENT_ID: the same OAuth client id the API uses. Without
 * it the Google buttons are hidden (GOOGLE_SIGN_IN_ENABLED).
 */

const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || undefined;
const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

export const GOOGLE_SIGN_IN_ENABLED = Boolean(CLIENT_ID);

type CodeResponse = { code?: string; error?: string; error_description?: string };
type CodeClient = { requestCode: () => void };
type CodeClientConfig = {
  client_id: string;
  scope: string;
  ux_mode: "popup";
  callback: (response: CodeResponse) => void;
  error_callback?: (error: { type: string }) => void;
};

declare global {
  interface Window {
    google?: { accounts?: { oauth2?: { initCodeClient: (config: CodeClientConfig) => CodeClient } } };
  }
}

/** The person closed Google's popup: not an error worth showing. */
export class GoogleCancelled extends Error {}

/** Something went wrong on Google's side; the message is written for the person. */
export class GoogleError extends Error {}

/**
 * What to tell the person after a step that used Google's popup: Google's own
 * message, or the API's (errorMessage). Null when they just closed the popup.
 */
export function googleStepError(e: unknown): string | null {
  if (e instanceof GoogleCancelled) return null;
  if (e instanceof GoogleError) return e.message;
  return errorMessage(e);
}

let scriptLoading: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  scriptLoading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoading = null; // let a later visit retry
      reject(new GoogleError("Couldn't reach Google. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });
  return scriptLoading;
}

/**
 * Google's popup, for a one-time code. Loads Google's script when the screen
 * mounts, so `requestCode` can open the popup straight from a click: browsers
 * block popups opened after an await. Call `requestCode` synchronously in the
 * click handler; it rejects with GoogleCancelled if the popup is closed.
 */
export function useGoogleCode() {
  const client = useRef<CodeClient | null>(null);
  const pending = useRef<{ resolve: (code: string) => void; reject: (e: Error) => void } | null>(null);

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        const oauth2 = window.google?.accounts?.oauth2;
        if (cancelled || !oauth2) return;
        client.current = oauth2.initCodeClient({
          client_id: CLIENT_ID,
          scope: "openid email profile",
          ux_mode: "popup",
          callback: (res) => {
            const p = pending.current;
            pending.current = null;
            if (res.code) p?.resolve(res.code);
            else p?.reject(res.error === "access_denied" ? new GoogleCancelled() : new GoogleError("Google sign-in didn't work. Please try again."));
          },
          error_callback: (err) => {
            const p = pending.current;
            pending.current = null;
            p?.reject(
              err.type === "popup_closed"
                ? new GoogleCancelled()
                : new GoogleError(
                    err.type === "popup_failed_to_open"
                      ? "Your browser blocked Google's window. Allow pop-ups for Karevo and try again."
                      : "Google sign-in didn't work. Please try again.",
                  ),
            );
          },
        });
      })
      .catch(() => {
        /* Reported when they tap the button. */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const requestCode = useCallback((): Promise<string> => {
    if (!CLIENT_ID) return Promise.reject(new GoogleError("Google sign-in isn't set up yet."));
    const codeClient = client.current;
    if (!codeClient) return Promise.reject(new GoogleError("Google is still loading. Try again in a moment."));
    pending.current?.reject(new GoogleCancelled()); // an earlier popup that never answered
    const code = new Promise<string>((resolve, reject) => {
      pending.current = { resolve, reject };
    });
    codeClient.requestCode(); // synchronously, inside the click
    return code;
  }, []);

  return { available: GOOGLE_SIGN_IN_ENABLED, requestCode };
}

/** "Continue with Google" for a sign-in or sign-up screen. */
export function useGoogleSignIn() {
  const { loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const { requestCode } = useGoogleCode();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const signIn = useCallback(() => {
    setError("");
    const code = requestCode(); // synchronously, inside the click
    setBusy(true);
    code
      .then((c) => loginWithGoogle(c))
      .then(() => navigate("/dashboard"))
      .catch((e: unknown) => setError(googleStepError(e) ?? ""))
      .finally(() => setBusy(false));
  }, [requestCode, loginWithGoogle, navigate]);

  return { signIn, busy, error };
}
