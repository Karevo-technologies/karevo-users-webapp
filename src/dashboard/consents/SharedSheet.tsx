import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Calendar03Icon, File01Icon, ShieldMinusIcon } from "@hugeicons/core-free-icons";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ShareArt } from "@/components/illustrations";
import { PillButton } from "../_components/kit";

export interface SharedSummary {
  org: string;
  scope: string[];
  days: number;
  /** When access ends on its own, if the API said. */
  expiresAt: string | null;
}

function Line({ icon, children }: { icon: IconSvgElement; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 text-15 leading-snug text-ink">
      <HugeiconsIcon icon={icon} size={20} className="mt-px shrink-0 text-brand-600 dark:text-brand-300" aria-hidden />
      <span className="min-w-0 break-words">{children}</span>
    </li>
  );
}

/** Confirms that records were shared: a sheet on phones, a card on larger screens. */
export function SharedSheet({ shared, onClose }: { shared: SharedSummary; onClose: () => void }) {
  const until = shared.expiresAt
    ? new Date(shared.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : null;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent
        role="dialog"
        aria-modal="true"
        aria-labelledby="shared-title"
        aria-describedby="shared-text"
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        className="!p-0 duration-300 animate-in fade-in slide-in-from-bottom-8 motion-reduce:animate-none sm:max-w-[440px]"
      >
        <div className="bg-brand-100 px-6 pb-3 pt-6 dark:bg-brand-900">
          <div className="mx-auto h-[clamp(130px,27dvh,220px)]">
            <ShareArt />
          </div>
        </div>
        <div className="px-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-6">
          <DialogTitle id="shared-title" role="heading" aria-level={2} className="text-center text-2xl">
            You&apos;re all set
          </DialogTitle>
          <DialogDescription id="shared-text" className="mt-2 break-words text-center">
            <span className="font-semibold text-ink">{shared.org}</span> can now see the records you chose to share.
          </DialogDescription>

          <ul className="mt-5 space-y-3.5 rounded-[24px] bg-muted p-5">
            <Line icon={File01Icon}>{shared.scope.join(", ")}</Line>
            <Line icon={Calendar03Icon}>{until ? `Until ${until} (${shared.days} days)` : `For ${shared.days} days`}</Line>
            <Line icon={ShieldMinusIcon}>Changed your mind? Open them under Active and tap Revoke access.</Line>
          </ul>

          <PillButton size="lg" block autoFocus onClick={onClose} className="mt-6">
            Got it
          </PillButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}
