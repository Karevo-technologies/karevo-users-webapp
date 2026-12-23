/*
 * Shared motion settings and hooks for the patient app (components using them
 * are in ./motion.tsx). Springs, not timed curves, so things move the way iOS
 * does: they settle quickly, with a touch of overshoot, and pick up from
 * wherever a finger leaves them.
 */
import { useState, useSyncExternalStore } from "react";
import type { Transition } from "motion/react";

export const spring = {
  /** Sheets, dialogs, toasts. */
  snappy: { type: "spring", visualDuration: 0.38, bounce: 0.16 },
  /** Larger things arriving. */
  gentle: { type: "spring", visualDuration: 0.5, bounce: 0.1 },
  /** Small things that pop: badges, switch thumbs, tab pills. */
  pop: { type: "spring", visualDuration: 0.3, bounce: 0.3 },
} satisfies Record<string, Transition>;

const SMALL = "(max-width: 639px)";

function subscribeSmall(onChange: () => void) {
  const mq = window.matchMedia(SMALL);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** Phone-sized (under Tailwind's `sm`): dialogs become bottom sheets. */
export function useIsSmallScreen(): boolean {
  return useSyncExternalStore(subscribeSmall, () => window.matchMedia(SMALL).matches, () => false);
}

/**
 * The value, or while it's null the last value it had. A dialog whose subject
 * is cleared on close keeps showing it while it animates away.
 */
export function useLastValue<T>(value: T | null): T | null {
  const [last, setLast] = useState<T | null>(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}
