import { HugeiconsIcon } from "@hugeicons/react";

/**
 * Raw Hugeicons icon data — an array of [name, attrs] tuples accepted by the
 * `HugeiconsIcon` renderer from `@hugeicons/react`.
 */
type HugeIconData = readonly (readonly [
  string,
  { readonly [key: string]: string | number },
])[];

/**
 * Consistent settings card wrapper: an icon + title + description header with
 * action content rendered below. Matches the blue/white shell tokens.
 */
export function SettingsCard({
  icon,
  title,
  description,
  children,
}: {
  icon: HugeIconData;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-[28px] border border-cloud bg-card p-5 sm:p-6">
      <div className="flex items-center gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
          <HugeiconsIcon icon={icon} size={20} strokeWidth={1.75} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="kv-display text-18 font-bold tracking-tight text-ink">{title}</h2>
          <p className="mt-0.5 text-14 text-ink-soft">
            {description}
          </p>
        </div>
      </div>
      {children}
    </section>
  );
}

