import { useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { AppleCancelled, AppleError, useAppleIdToken } from "./apple";
import { googleStepError, useGoogleCode } from "./google";

export type ProviderProof = { googleCode: string } | { appleIdToken: string };

/**
 * Confirming it's really them on an account with no password: a fresh Google
 * code or a fresh Apple ID token, by how the account was made. The API takes
 * either in place of the password (changing the password, a first PIN,
 * deactivating).
 */
export function useAccountProof() {
  const { user } = useAuth();
  const provider: "google" | "apple" = user?.provider === "apple" ? "apple" : "google";
  const { requestCode } = useGoogleCode();
  const { requestToken, refreshNonce } = useAppleIdToken(provider === "apple");

  /** Call synchronously in the click: the popup only opens from a fresh tap. */
  const request = useCallback(
    (): Promise<ProviderProof> =>
      provider === "apple"
        ? requestToken().then(({ idToken }) => ({ appleIdToken: idToken }))
        : requestCode().then((googleCode) => ({ googleCode })),
    [provider, requestToken, requestCode],
  );

  /** Once the request that used the proof has finished: Apple's nonce works once. */
  const done = useCallback(() => {
    if (provider === "apple") refreshNonce();
  }, [provider, refreshNonce]);

  return { name: provider === "apple" ? "Apple" : "Google", request, done };
}

export type AccountProof = ReturnType<typeof useAccountProof>;

/** What to tell the person after a step that used Google's or Apple's popup; null when they closed it. */
export function proofStepError(e: unknown): string | null {
  if (e instanceof AppleCancelled) return null;
  if (e instanceof AppleError) return e.message;
  return googleStepError(e);
}
