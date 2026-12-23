import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, m } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Megaphone01Icon } from "@hugeicons/core-free-icons";
import { api, type ActiveBroadcast } from "../../lib/api";

const HIDDEN_KEY = "karevo-hidden-announcements";

function hiddenIds(): string[] {
  try {
    return JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? "[]");
  } catch {
    return [];
  }
}

/**
 * Announcements from Karevo, as a bar across the top. Each one stays hidden on
 * this device once dismissed. They open and fold away smoothly, so the page
 * under them glides instead of jumping.
 */
export function Announcements() {
  const list = useQuery({ queryKey: ["broadcasts"], queryFn: () => api<ActiveBroadcast[]>("/broadcasts"), staleTime: 5 * 60_000 });
  const [hidden, setHidden] = useState<string[]>(hiddenIds);

  const shown = (list.data ?? []).filter((b) => !hidden.includes(b.id));

  const hide = (id: string) => {
    // Keep only ids still showing, so the list doesn't grow forever.
    const next = [...hidden.filter((h) => list.data?.some((b) => b.id === h)), id];
    localStorage.setItem(HIDDEN_KEY, JSON.stringify(next));
    setHidden(next);
  };

  return (
    <div className="px-4 lg:px-8">
      <AnimatePresence>
        {shown.map((b) => (
          <m.div
            key={b.id}
            role="status"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: "spring", visualDuration: 0.35, bounce: 0 }}
            className="overflow-hidden"
          >
            <div className="pt-3">
              <div className="mx-auto flex max-w-6xl items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 text-brand-950 dark:border-brand-800 dark:bg-brand-950 dark:text-brand-50">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-brand-700 dark:bg-brand-900 dark:text-brand-200">
                  <HugeiconsIcon icon={Megaphone01Icon} size={20} />
                </span>
                <div className="min-w-0 flex-1 text-14">
                  <p className="font-semibold">{b.title}</p>
                  <p className="mt-0.5 whitespace-pre-wrap break-words">{b.body}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Hide "${b.title}"`}
                  className="-mr-1 -mt-1 grid size-9 shrink-0 place-items-center rounded-full text-brand-700 hover:bg-brand-100 dark:text-brand-200 dark:hover:bg-brand-900"
                  onClick={() => hide(b.id)}
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={16} />
                </button>
              </div>
            </div>
          </m.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
