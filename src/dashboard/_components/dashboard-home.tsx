import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  api,
  CATEGORY_LABEL,
  timeAgo,
  type ActivityView,
  type ConsentView,
  type Page,
  type SummaryResponse,
} from "@/lib/api";
import { VisitQrModal } from "./VisitQrModal";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  FileValidationIcon,
  MedicalFileIcon,
  Shield01Icon,
  Clock01Icon,
  CheckmarkCircle02Icon,
  Alert01Icon,
  EyeIcon,
  QrCodeIcon,
  ArrowRight01Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "../../context/AuthContext";
import { StatCard } from "./StatCard";
import type { StatTone } from "./stat-tone";
import { QuickActionCard } from "./QuickActionCard";
import { ActivityPanel } from "./ActivityPanel";
import { KarevoIdCard } from "./KarevoIdCard";
import { Skeleton, SkeletonRow } from "../../components/ui/skeleton";

const ACTIVITY_ICON: Record<string, IconSvgElement> = {
  consent: CheckmarkCircle02Icon,
  create: MedicalFileIcon,
  auth: EyeIcon,
};

export default function DashboardHome() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const firstName = user?.name?.split(" ")[0] ?? "there";
  const [qrOpen, setQrOpen] = useState(false);

  const summaryQ = useQuery({
    queryKey: ["summary"],
    queryFn: () => api<SummaryResponse>("/me/summary"),
  });
  const pendingQ = useQuery({
    queryKey: ["consents", "pending"],
    queryFn: () => api<Page<ConsentView>>("/consents", { query: { status: "pending", limit: 100 } }),
  });
  const activityQ = useQuery({
    queryKey: ["activity", "recent"],
    queryFn: () => api<Page<ActivityView>>("/me/activity", { query: { limit: 4 } }),
  });
  const summary = summaryQ.data;

  const stats: { label: string; count: number; icon: IconSvgElement; tone: StatTone }[] = [
    { label: "Records", count: summary?.totalRecords ?? 0, icon: MedicalFileIcon, tone: "neutral" },
    { label: "Pending requests", count: summary?.pendingRequests ?? 0, icon: Clock01Icon, tone: "pending" },
    { label: "Active access", count: summary?.activeConsents ?? 0, icon: CheckmarkCircle02Icon, tone: "approved" },
    { label: "Declined", count: summary?.declined ?? 0, icon: Alert01Icon, tone: "declined" },
  ];

  const pending = pendingQ.data?.data ?? [];

  const recentActivity = (activityQ.data?.data ?? []).map((a) => ({
    id: a.id,
    icon: ACTIVITY_ICON[a.kind] ?? EyeIcon,
    title: a.event,
    detail: [a.device, a.location].filter(Boolean).join(" · "),
    time: timeAgo(a.occurredAt),
  }));

  return (
    <div className="space-y-6">
      {/* Hero: who you are + the one action you need at a clinic */}
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-5 text-white shadow-xl shadow-brand-900/20 sm:p-7">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-20 left-10 h-48 w-48 rounded-full bg-brand-400/30 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-13 font-medium text-white/70">Welcome back, {firstName}</p>
            <p className="kv-display mt-1 text-2xl font-semibold sm:text-3xl">Your health, in your hands.</p>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-12 font-medium backdrop-blur">
              <span className="text-white/70">Karevo ID</span>
              <span className="kv-mono font-semibold tracking-wide">{user?.karevoId ?? "—"}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-brand-700 shadow-lg transition-transform active:scale-[0.97]"
          >
            <HugeiconsIcon icon={QrCodeIcon} size={20} strokeWidth={2} />
            Show visit QR
          </button>
        </div>
      </section>

      {/* Needs your attention */}
      {pendingQ.isLoading ? (
        <Skeleton className="h-24 rounded-3xl" />
      ) : (
        pending.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="kv-display text-16 font-semibold text-ink">Needs your attention</h2>
              <button type="button" onClick={() => navigate("/dashboard/consents")} className="text-13 font-semibold text-brand-600 dark:text-brand-300">
                See all
              </button>
            </div>
            {pending.slice(0, 2).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate("/dashboard/consents")}
                className="flex w-full items-center gap-3 rounded-3xl border border-warning/30 bg-warning-soft p-4 text-left transition-transform active:scale-[0.99]"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card text-warning">
                  <HugeiconsIcon icon={FileValidationIcon} size={20} strokeWidth={1.75} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-14 font-semibold text-ink">{c.org.name} wants access</p>
                  <p className="truncate text-12 text-ink-soft">
                    {c.scope.map((sc) => CATEGORY_LABEL[sc] ?? sc).join(", ")} · {timeAgo(c.requestedAt)}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-card px-3 py-1.5 text-12 font-semibold text-ink">
                  Review
                  <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
                </span>
              </button>
            ))}
          </section>
        )
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {summaryQ.isLoading
          ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[118px] rounded-3xl" />)
          : stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
      </div>

      {/* Karevo ID card + quick actions */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <KarevoIdCard />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:col-span-2 lg:content-start">
          <QuickActionCard
            icon={MedicalFileIcon}
            title="My records"
            subtitle="Results, prescriptions and reports"
            onClick={() => navigate("/dashboard/records")}
          />
          <QuickActionCard
            icon={FileValidationIcon}
            title="Who can see my data"
            subtitle="Approve or revoke access"
            onClick={() => navigate("/dashboard/consents")}
          />
          <QuickActionCard
            icon={QrCodeIcon}
            title="Check in at a clinic"
            subtitle="Show your visit QR"
            onClick={() => setQrOpen(true)}
          />
          <QuickActionCard
            icon={Shield01Icon}
            title="Security centre"
            subtitle="Sign-ins, PIN and protection"
            onClick={() => navigate("/dashboard/security")}
          />
        </div>
      </div>

      {/* Recent activity */}
      <ActivityPanel title="Recent activity" onViewAll={() => navigate("/dashboard/security")}>
        {activityQ.isLoading && (
          <>
            <SkeletonRow />
            <SkeletonRow />
          </>
        )}
        {!activityQ.isLoading && recentActivity.length === 0 && (
          <p className="py-8 text-center text-13 text-muted-foreground">No activity yet.</p>
        )}
        {recentActivity.map((item) => (
          <div key={item.id} className="flex items-center gap-3 py-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <HugeiconsIcon icon={item.icon} size={18} strokeWidth={1.75} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-14 font-medium text-foreground">{item.title}</p>
              {item.detail && <p className="truncate text-12 text-muted-foreground">{item.detail}</p>}
            </div>
            <span className="shrink-0 text-11 text-muted-foreground">{item.time}</span>
          </div>
        ))}
      </ActivityPanel>

      {qrOpen && <VisitQrModal open onOpenChange={setQrOpen} />}
    </div>
  );
}
