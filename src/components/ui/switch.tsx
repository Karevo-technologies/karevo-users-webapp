import * as React from "react";
import { m } from "motion/react";
import { spring } from "../../lib/animation";

export type SwitchProps = {
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  "aria-label"?: string;
};

export function Switch({
  checked,
  defaultChecked,
  disabled,
  onCheckedChange,
  "aria-label": ariaLabel,
}: SwitchProps) {
  const [internal, setInternal] = React.useState(!!defaultChecked);
  const isChecked = typeof checked === "boolean" ? checked : internal;

  return (
    <button
      type="button"
      role="switch"
      aria-label={ariaLabel}
      aria-checked={isChecked}
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        const next = !isChecked;
        if (typeof checked !== "boolean") setInternal(next);
        onCheckedChange?.(next);
      }}
      className={
        "relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 " +
        (isChecked
          ? "bg-brand-600 dark:bg-brand-500"
          : "bg-cloud") +
        (disabled ? " opacity-50 cursor-not-allowed" : "")
      }
    >
      {/* The thumb springs across, with a little overshoot. */}
      <m.span
        className="inline-block h-6 w-6 rounded-full bg-white shadow-[0_2px_6px_rgba(21,18,43,0.2)]"
        initial={false}
        animate={{ x: isChecked ? 22 : 2 }}
        transition={spring.pop}
      />
    </button>
  );
}
