import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { statToneClasses, type StatTone } from "./stat-tone";
import { CountUp } from "../../lib/motion";

export function StatCard({
  icon,
  count,
  label,
  tone = "neutral",
}: {
  icon: IconSvgElement;
  count: number;
  label: string;
  tone?: StatTone;
}) {
  return (
    <div className="rounded-3xl border border-cloud bg-card p-4 sm:p-5">
      <div
        className={`mb-3 flex h-10 w-10 items-center justify-center rounded-full ${statToneClasses[tone]}`}
      >
        <HugeiconsIcon icon={icon} size={20} strokeWidth={1.75} />
      </div>
      <p className="text-13 text-muted-foreground">{label}</p>
      <p className="kv-display mt-0.5 text-2xl font-bold tabular-nums text-foreground">
        <CountUp value={count} />
      </p>
    </div>
  );
}
