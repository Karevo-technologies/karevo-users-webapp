import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, type LinkedIdView } from "../../../lib/api";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, Link01Icon, SecurityCheckIcon } from "@hugeicons/core-free-icons";
import TopBar from "../../_components/topbar";

const fontDisplay = {
  fontFamily: "'Space Grotesk', 'Inter', ui-sans-serif, system-ui, sans-serif",
};
const fontMono = {
  fontFamily: "ui-monospace, SFMono-Regular, 'JetBrains Mono', monospace",
};

const TYPE_LABEL: Record<string, string> = {
  nin: "National ID (NIN)",
  passport: "Passport",
  drivers_licence: "Driver's Licence",
  voters_card: "Voter's Card",
};
const STATUS_LABEL: Record<string, string> = { verified: "Verified", pending: "Pending check", failed: "Not verified" };

export default function LinkedIdsPage() {
  const navigate = useNavigate();
  const query = useQuery({ queryKey: ["linked-ids"], queryFn: () => api<LinkedIdView[]>("/me/linked-ids") });
  const linkedIds = (query.data ?? []).map((l) => ({
    key: l.id,
    type: TYPE_LABEL[l.type] ?? l.type,
    number: l.numberMasked,
    status: STATUS_LABEL[l.status] ?? l.status,
  }));

  return (
    <div>
      <TopBar title="Linked IDs" />

      <main className="p-4 lg:p-6 space-y-5 max-w-2xl">
        <button
          onClick={() => navigate("/dashboard/settings")}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
          <span className="text-13">Back to Settings</span>
        </button>

        <section className="rounded-2xl border border-border bg-card">
          <div className="border-b border-border px-5 py-4">
            <h2
              style={fontDisplay}
              className="text-15 font-semibold text-foreground"
            >
              Connected Identity Documents
            </h2>
          </div>
          <div className="px-5 divide-y divide-border">
            {query.isLoading && <p className="py-4 text-13 text-muted-foreground">Loading…</p>}
            {query.isError && <p className="py-4 text-13 text-destructive">Couldn't load your linked IDs.</p>}
            {linkedIds.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between py-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                    <HugeiconsIcon icon={Link01Icon} size={18} strokeWidth={1.75} />
                  </div>
                  <div>
                    <p className="text-14 font-medium text-foreground">
                      {item.type}
                    </p>
                    <p
                      style={fontMono}
                      className="text-12 text-muted-foreground"
                    >
                      {item.number}
                    </p>
                  </div>
                </div>
                <span className="flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-11 font-medium text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                  <HugeiconsIcon icon={SecurityCheckIcon} size={12} />
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
