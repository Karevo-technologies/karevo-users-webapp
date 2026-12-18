import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon, Alert02Icon } from "@hugeicons/core-free-icons";
import type { ToastState } from "./use-toast";

/** Floating pill at the top of the screen. "negative" is for failures only. */
export function Toast({ toast }: { toast: ToastState }) {
  if (!toast) return null;
  const isPositive = toast.tone !== "negative";
  return (
    <div className="fixed inset-x-0 top-4 z-50 flex justify-center px-4" role="status" aria-live="polite">
      <div className="flex max-w-md items-center gap-3 rounded-full bg-ink py-3 pl-4 pr-5 text-paper shadow-[0_12px_32px_-12px_rgba(21,18,43,0.5)] animate-in fade-in slide-in-from-top-2">
        <HugeiconsIcon
          icon={isPositive ? CheckmarkCircle02Icon : Alert02Icon}
          size={18}
          strokeWidth={1.9}
          className={`shrink-0 ${isPositive ? "text-success" : "text-danger"}`}
        />
        <span className="text-14 font-medium">{toast.message}</span>
      </div>
    </div>
  );
}
