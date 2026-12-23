import { AnimatePresence, m } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon, Alert02Icon } from "@hugeicons/core-free-icons";
import type { ToastState } from "./use-toast";
import { spring } from "../../lib/animation";

/**
 * Floating pill at the top of the screen; it springs down and lifts away.
 * "negative" is for failures only. Above dialogs (z-60), so a toast fired from
 * one still shows. The live region stays mounted so screen readers hear each one.
 */
export function Toast({ toast }: { toast: ToastState }) {
  const isPositive = toast?.tone !== "negative";
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4" role="status" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <m.div
            key={`${toast.tone}:${toast.message}`}
            initial={{ opacity: 0, y: -28, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.96, transition: { duration: 0.18, ease: "easeIn" } }}
            transition={spring.pop}
            className="pointer-events-auto flex max-w-md items-center gap-3 rounded-full bg-ink py-3 pl-4 pr-5 text-paper shadow-[0_12px_32px_-12px_rgba(21,18,43,0.5)]"
          >
            <HugeiconsIcon
              icon={isPositive ? CheckmarkCircle02Icon : Alert02Icon}
              size={18}
              strokeWidth={1.9}
              className={`shrink-0 ${isPositive ? "text-success" : "text-danger"}`}
            />
            <span className="text-14 font-medium">{toast.message}</span>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
