import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";

export function QuickActionCard({
  icon,
  title,
  subtitle,
  onClick,
}: {
  icon: IconSvgElement;
  title: string;
  subtitle: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-3 rounded-3xl border border-cloud bg-card p-4 text-left transition-all hover:border-brand-200 hover:bg-brand-50/40 active:scale-[0.99] dark:hover:border-brand-800 dark:hover:bg-brand-950/30"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
        <HugeiconsIcon icon={icon} size={18} strokeWidth={1.75} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-14 font-semibold text-foreground">{title}</p>
        <p className="truncate text-12 text-muted-foreground">{subtitle}</p>
      </div>
      <HugeiconsIcon
        icon={ArrowRight01Icon}
        size={16}
        className="shrink-0 text-muted-foreground"
      />
    </button>
  );
}
