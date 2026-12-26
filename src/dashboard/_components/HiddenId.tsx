import { HugeiconsIcon } from "@hugeicons/react";
import { EyeIcon, EyeOffIcon } from "@hugeicons/core-free-icons";
import { cn } from "../../lib/utils";
import { maskKarevoId } from "./hidden-id";

/**
 * The Karevo ID, or its masked form. Both take the same space, so nothing on
 * the page moves when it's revealed. Pair it with useReveal() and RevealButton.
 */
export function KarevoIdText({ id, shown, className }: { id: string; shown: boolean; className?: string }) {
  return (
    <span className={cn("inline-grid", className)}>
      <span className={cn("[grid-area:1/1]", !shown && "invisible")}>{id}</span>
      <span aria-hidden className={cn("[grid-area:1/1]", shown && "invisible")}>
        {maskKarevoId(id)}
      </span>
      {!shown && <span className="sr-only">hidden</span>}
    </span>
  );
}

/** The eye button that shows or hides the Karevo ID. */
export function RevealButton({ shown, onToggle, className }: { shown: boolean; onToggle: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? "Hide Karevo ID" : "Show Karevo ID"}
      title={shown ? "Hide Karevo ID" : "Show Karevo ID"}
      className={cn(
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-soft outline-none transition-[background-color,transform] duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] hover:bg-muted hover:text-ink focus-visible:ring-2 focus-visible:ring-ring active:scale-90",
        className,
      )}
    >
      <HugeiconsIcon icon={shown ? EyeOffIcon : EyeIcon} size={18} strokeWidth={1.75} />
    </button>
  );
}
