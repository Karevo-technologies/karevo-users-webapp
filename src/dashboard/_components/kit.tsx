/*
 * Shared building blocks for dashboard pages, following the design guidelines
 * doc ("Design guidelines from reference fintech screens"):
 * - brand purple only on things you can press;
 * - colour elsewhere only carries meaning (success = active/verified/done,
 *   warning = waiting on you, danger = declined/revoked/destructive);
 * - calm panels (28px radius, hairline border) holding divided rows;
 * - pill buttons in a fixed hierarchy: primary, secondary (sunken), quiet, outline.
 */
import { useId, type ButtonHTMLAttributes, type ReactNode } from "react";
import { m } from "motion/react";
import { spring } from "../../lib/animation";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { cn } from "../../lib/utils";
import { Switch } from "../../components/ui/switch";

/* ------------------------------------------------------------------ */
/* Page shell                                                          */
/* ------------------------------------------------------------------ */

/** Standard content column under the TopBar. */
export function PageBody({ children, className }: { children: ReactNode; className?: string }) {
  // kv-cascade (index.css): the sections rise in one after another.
  return <main className={cn("kv-cascade mx-auto max-w-6xl space-y-6 px-4 pb-6 pt-2 lg:p-8", className)}>{children}</main>;
}

/** Large left-aligned page title with a one-line reason under it. */
export function PageIntro({
  title,
  description,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="kv-display text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-32">{title}</h1>
        {description && <p className="mt-1.5 max-w-xl text-15 text-ink-soft">{description}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** 44px elevated circle; the one way back on a sub-page. */
export function BackButton({ onClick, label = "Back" }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-card text-ink shadow-[0_4px_16px_-6px_rgba(21,18,43,0.18)] transition-colors hover:bg-muted"
    >
      <HugeiconsIcon icon={ArrowLeft01Icon} size={20} strokeWidth={1.75} />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Panels and rows                                                     */
/* ------------------------------------------------------------------ */

export function Panel({
  title,
  description,
  onSeeAll,
  seeAllLabel = "See all",
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  description?: ReactNode;
  onSeeAll?: () => void;
  seeAllLabel?: string;
  /** Custom header control; replaces the "See all" pill. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Defaults to divided rows; pass e.g. "space-y-4 py-4" for free content. */
  bodyClassName?: string;
}) {
  const hasHeader = title || action || onSeeAll;
  return (
    <section className={cn("rounded-[28px] border border-cloud bg-card px-5 pb-2 pt-5 sm:px-6", className)}>
      {hasHeader && (
        <div className="mb-1 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="kv-display text-18 font-bold tracking-tight text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-13 text-ink-soft">{description}</p>}
          </div>
          {action ??
            (onSeeAll && (
              <PillButton variant="secondary" size="sm" onClick={onSeeAll}>
                {seeAllLabel}
              </PillButton>
            ))}
        </div>
      )}
      <div className={bodyClassName ?? "divide-y divide-cloud"}>{children}</div>
    </section>
  );
}

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger";

const avatarTone: Record<Tone, string> = {
  neutral: "bg-muted text-ink-soft",
  brand: "bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
};

/** 44px circle holding an icon or an initial. */
export function Avatar({
  icon,
  initial,
  tone = "neutral",
  className,
}: {
  icon?: IconSvgElement;
  initial?: string;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full", avatarTone[tone], className)}>
      {icon ? (
        <HugeiconsIcon icon={icon} size={20} strokeWidth={1.75} />
      ) : (
        <span className="kv-display text-16 font-bold">{initial?.charAt(0).toUpperCase()}</span>
      )}
    </span>
  );
}

/** One divided row: avatar, title over detail, trailing slot on the right. */
export function ListRow({
  avatar,
  title,
  detail,
  meta,
  trailing,
  onClick,
  wrap,
  className,
}: {
  avatar?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  /** Third line, e.g. a date. */
  meta?: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
  /** Long titles wrap onto a second line instead of being cut off (activity, where the whole event matters). */
  wrap?: boolean;
  className?: string;
}) {
  const body = (
    <>
      {avatar}
      <span className="min-w-0 flex-1">
        {/* No "block" with line-clamp: Tailwind emits display after line-clamp, so it would undo the clamp. */}
        <span className={cn("text-15 font-medium text-ink", wrap ? "line-clamp-2 [overflow-wrap:anywhere]" : "block truncate")}>{title}</span>
        {detail && <span className="block truncate text-13 text-ink-soft">{detail}</span>}
        {meta && <span className="mt-0.5 block truncate text-12 text-ink-soft tabular-nums">{meta}</span>}
      </span>
      {trailing && <span className="flex shrink-0 items-center gap-2">{trailing}</span>}
    </>
  );
  const base = cn("flex w-full items-center gap-4 py-3.5 text-left", className);
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(base, "rounded-xl transition-opacity hover:opacity-80")}>
      {body}
    </button>
  ) : (
    <div className={base}>{body}</div>
  );
}

/** Label on the left, value on the right; for detail and summary lists. */
export function InfoRow({ label, value, className }: { label: ReactNode; value: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-4 py-3.5", className)}>
      <span className="text-15 text-ink-soft">{label}</span>
      <span className="min-w-0 text-right text-15 font-medium text-ink">{value}</span>
    </div>
  );
}

/** Setting with a switch on the right; the whole row is the label. */
export function SwitchRow({
  title,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  title: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="min-w-0">
        <p className="text-15 font-medium text-ink">{title}</p>
        {description && <p className="mt-0.5 text-13 text-ink-soft">{description}</p>}
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} aria-label={title} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Badges                                                              */
/* ------------------------------------------------------------------ */

const badgeTone: Record<Tone, string> = {
  neutral: "bg-muted text-ink-soft",
  brand: "bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
};

/** Lifecycle state: short uppercase caption in a soft pill. */
export function StatusBadge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-11 font-semibold uppercase tracking-wide",
        badgeTone[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

const pillVariant = {
  primary:
    "bg-brand-600 text-white shadow-[0_6px_16px_-6px_rgba(59,0,197,0.45)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400",
  secondary: "bg-muted text-brand-700 hover:bg-cloud dark:text-brand-300",
  quiet: "bg-card text-ink shadow-[0_4px_14px_-6px_rgba(21,18,43,0.18)] hover:bg-muted",
  outline: "border-[1.5px] border-brand-600 text-brand-700 hover:bg-brand-50 dark:border-brand-400 dark:text-brand-300 dark:hover:bg-brand-950",
  danger: "bg-danger-soft text-danger hover:bg-danger/15",
} as const;

const pillSize = {
  sm: "h-9 px-4 text-13",
  md: "h-11 px-5 text-14",
  lg: "h-14 px-6 text-16",
} as const;

export function PillButton({
  variant = "primary",
  size = "md",
  icon,
  block,
  className,
  children,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof pillVariant;
  size?: keyof typeof pillSize;
  icon?: IconSvgElement;
  /** Full width. */
  block?: boolean;
}) {
  return (
    <button
      type={type}
      className={cn(
        // Presses in quickly and springs back past full size, like iOS buttons.
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold transition-[background-color,transform] duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] active:scale-[0.96] active:duration-100 disabled:pointer-events-none disabled:opacity-50",
        pillVariant[variant],
        pillSize[size],
        block && "w-full",
        className,
      )}
      {...props}
    >
      {icon && <HugeiconsIcon icon={icon} size={size === "sm" ? 16 : 18} strokeWidth={1.9} />}
      {children}
    </button>
  );
}

/** 48px brand circle with a one-word label under it. */
export function ActionCircle({ label, icon, onClick }: { label: string; icon: IconSvgElement; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col items-center gap-3 rounded-2xl py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-white transition-[background-color,transform] duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] group-hover:bg-brand-700 group-active:scale-90 group-active:duration-100 dark:bg-brand-500 dark:group-hover:bg-brand-400">
        <HugeiconsIcon icon={icon} size={22} strokeWidth={1.75} />
      </span>
      <span className="text-14 font-semibold text-brand-700 dark:text-brand-300">{label}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Segmented control                                                   */
/* ------------------------------------------------------------------ */

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: ReactNode }[];
  className?: string;
}) {
  const id = useId();
  return (
    <div role="tablist" className={cn("inline-flex rounded-full bg-muted p-1", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-13 font-semibold transition-colors",
              active ? "text-ink" : "text-ink-soft hover:text-ink",
            )}
          >
            {/* The white pill slides to the picked option. */}
            {active && <m.span layoutId={`segmented-${id}`} transition={spring.pop} className="absolute inset-0 rounded-full bg-card shadow-sm" />}
            <span className="relative inline-flex items-center gap-1.5">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Empty state                                                         */
/* ------------------------------------------------------------------ */

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon: IconSvgElement;
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-3 px-6 py-12 text-center", className)}>
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-muted text-brand-700 dark:text-brand-300">
        <HugeiconsIcon icon={icon} size={28} strokeWidth={1.6} />
      </span>
      <p className="kv-display text-18 font-bold text-ink">{title}</p>
      {body && <p className="max-w-sm text-14 text-ink-soft">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
