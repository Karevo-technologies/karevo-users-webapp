import { useNavigate } from "react-router-dom";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  DropletIcon,
  VaccineIcon,
  PillIcon,
  File01Icon,
} from "@hugeicons/core-free-icons";
import TopBar from "../_components/topbar";
import { useQuery } from "@tanstack/react-query";
import { api, type Page, type RecordView } from "@/lib/api";

type PatientRecord = RecordView;

/* ---------------------------------------------------------------------- */
/* Fonts — matches src/dashboard/consents/page.tsx exactly                */
/* ---------------------------------------------------------------------- */

const fontDisplay = {
  fontFamily: "'Space Grotesk', 'Inter', ui-sans-serif, system-ui, sans-serif",
};
const fontMono = {
  fontFamily: "ui-monospace, SFMono-Regular, 'JetBrains Mono', monospace",
};

/* ---------------------------------------------------------------------- */
/* Record type → icon                                                     */
/* ---------------------------------------------------------------------- */

const TYPE_ICON: Record<string, IconSvgElement> = {
  "Blood Test Result": DropletIcon,
  "Vaccination History": VaccineIcon,
  Prescription: PillIcon,
};

function iconForType(type: string): IconSvgElement {
  return TYPE_ICON[type] || File01Icon;
}

function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* ---------------------------------------------------------------------- */
/* Small building blocks                                                  */
/* ---------------------------------------------------------------------- */

function RecordIcon({ type }: { type: string }) {
  const icon = iconForType(type);
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
      <HugeiconsIcon icon={icon} size={18} strokeWidth={1.75} />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-cloud bg-card py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-300">
        <HugeiconsIcon icon={File01Icon} size={20} strokeWidth={1.5} />
      </div>
      <p className="max-w-[280px] text-13 text-muted-foreground">
        Your records will appear here once a verified lab or hospital sends
        them to your K-ID profile.
      </p>
    </div>
  );
}

function RecordCardSkeleton() {
  return (
    <div className="flex items-center gap-3 rounded-3xl border border-cloud bg-card p-4">
      <div className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-muted" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-1/2 animate-pulse rounded-full bg-muted" />
        <div className="h-3 w-3/4 animate-pulse rounded-full bg-muted" />
      </div>
    </div>
  );
}

function RecordCard({
  record,
  onView,
}: {
  record: PatientRecord;
  onView: (record: PatientRecord) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onView(record)}
      className="flex w-full items-center gap-3 rounded-3xl border border-cloud bg-card p-4 text-left transition-all hover:border-brand-200 hover:bg-brand-50/40 active:scale-[0.99] dark:hover:border-brand-800 dark:hover:bg-brand-950/30"
    >
      <RecordIcon type={record.type} />
      <div className="min-w-0 flex-1">
        <p style={fontDisplay} className="truncate text-15 font-semibold text-foreground">
          {record.type}
        </p>
        <p className="truncate text-13 text-muted-foreground">{record.issuedBy.name}</p>
        <p style={fontMono} className="mt-0.5 text-11 text-muted-foreground">
          {formatDate(record.issuedDate)}
        </p>
      </div>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden>
        <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
      </span>
    </button>
  );
}

/* ---------------------------------------------------------------------- */
/* Page                                                                   */
/* ---------------------------------------------------------------------- */

export default function PatientRecordsPage() {
  const navigate = useNavigate();
  const { data, isLoading: loading, error } = useQuery({
    queryKey: ["records"],
    queryFn: () => api<Page<RecordView>>("/records", { query: { limit: 100 } }),
  });
  const records = data?.data ?? [];

  return (
    <div>
      <TopBar title="Records" subtitle="From verified labs and hospitals" />

      <main className="mx-auto max-w-6xl px-4 pb-6 pt-2 lg:p-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <RecordCardSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <p className="rounded-3xl border border-cloud bg-card p-6 text-13 text-muted-foreground">
            {error.message}
          </p>
        ) : records.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {records.map((record) => (
              <RecordCard
                key={record.id}
                record={record}
                onView={(r) => navigate(`/dashboard/records/${r.id}`)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
