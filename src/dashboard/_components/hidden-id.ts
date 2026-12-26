import { useCallback, useEffect, useState } from "react";

/**
 * "KV-6146-3662-5022" → "KV-••••-••••-5022". The prefix and the last group stay,
 * so people still recognise their own ID while someone looking over their
 * shoulder can't read it.
 */
export function maskKarevoId(id: string): string {
  const parts = id.split("-");
  if (parts.length < 3) return "•".repeat(Math.max(0, id.length - 4)) + id.slice(-4);
  return parts.map((p, i) => (i === 0 || i === parts.length - 1 ? p : "•".repeat(p.length))).join("-");
}

/**
 * Hidden until the person taps the eye, and hidden again when they leave the
 * app (another app, the lock screen or the app switcher).
 */
export function useReveal() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!shown) return;
    const onLeave = () => {
      if (document.visibilityState === "hidden") setShown(false);
    };
    document.addEventListener("visibilitychange", onLeave);
    return () => document.removeEventListener("visibilitychange", onLeave);
  }, [shown]);
  const toggle = useCallback(() => setShown((s) => !s), []);
  return { shown, toggle };
}
