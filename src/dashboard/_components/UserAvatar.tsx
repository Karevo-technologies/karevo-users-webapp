import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { useAuth } from "../../context/AuthContext";
import { AVATAR_IDS, avatarSrc, initialsOf } from "../../lib/avatars";
import { cn } from "../../lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { PillButton } from "./kit";

/**
 * The signed-in person's picture: their chosen preset avatar, or their
 * initials on brand purple. Size it with className (h-/w-/text-).
 */
export function UserAvatar({ className, avatar }: { className?: string; /** Preview a different choice */ avatar?: string | null }) {
  const { user } = useAuth();
  const src = avatarSrc(avatar === undefined ? user?.avatar : avatar);
  return (
    <span
      className={cn(
        "kv-display flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-brand-600 font-bold text-white dark:bg-brand-500",
        className,
      )}
      aria-hidden
    >
      {src ? <img src={src} alt="" draggable={false} className="h-full w-full object-cover" /> : initialsOf(user?.name)}
    </span>
  );
}

/** Pick one of the preset avatars, or go back to initials. */
export function AvatarPicker({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}) {
  const { user, setAvatar } = useAuth();
  const [choice, setChoice] = useState<string | null>(user?.avatar ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const changed = choice !== (user?.avatar ?? null);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await setAvatar(choice);
      onOpenChange(false);
      onSaved?.();
    } catch {
      setError("Couldn't save your picture. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const option = (id: string | null, label: string) => {
    const selected = choice === id;
    return (
      <button
        key={id ?? "initials"}
        type="button"
        role="radio"
        aria-checked={selected}
        aria-label={label}
        onClick={() => setChoice(id)}
        className={cn(
          "relative aspect-square rounded-full outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-95",
          selected ? "ring-[3px] ring-brand-600 ring-offset-2 ring-offset-card dark:ring-brand-400" : "hover:scale-105",
        )}
      >
        <UserAvatar avatar={id} className="h-full w-full text-15" />
        {selected && (
          <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-card bg-brand-600 text-white dark:bg-brand-500">
            <HugeiconsIcon icon={Tick02Icon} size={13} strokeWidth={2.5} />
          </span>
        )}
      </button>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Choose your picture</DialogTitle>
          <DialogDescription>It shows on your profile and your Karevo ID card.</DialogDescription>
        </DialogHeader>

        <div className="flex justify-center py-2">
          <UserAvatar avatar={choice} className="h-24 w-24 text-[32px]" />
        </div>

        <div role="radiogroup" aria-label="Avatars" className="-mx-1 grid max-h-[42dvh] grid-cols-5 gap-3 overflow-y-auto p-2 sm:grid-cols-6">
          {option(null, "Use my initials")}
          {AVATAR_IDS.map((id, i) => option(id, `Avatar ${i + 1}`))}
        </div>

        {error && <p className="text-14 text-danger">{error}</p>}

        <DialogFooter>
          <PillButton variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </PillButton>
          <PillButton onClick={save} disabled={!changed || saving}>
            {saving ? "Saving…" : "Save picture"}
          </PillButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
