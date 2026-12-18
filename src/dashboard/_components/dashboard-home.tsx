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
} from "@hugeicons/core-free-icons";
import { useAuth } from "../../context/AuthContext";
import { StatCard } from "./StatCard";
import type { StatTone } from "./stat-tone";
import { QuickActionCard } from "./QuickActionCard";
import { ActivityPanel } from "./ActivityPanel";
import { KarevoIdCard } from "./KarevoIdCard";

const fontDisplay = {
  fontFamily: "'Space Grotesk', 'Inter', ui-sans-serif, system-ui, sans-serif",
};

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

  const { data: summary } = useQuery({
    queryKey: ["summary"],
    queryFn: () => api<SummaryResponse>("/me/summary"),
  });
  const { data: pendingPage } = useQuery({
    queryKey: ["consents", "pending"],
    queryFn: () => api<Page<ConsentView>>("/consents", { query: { status: "pending", limit: 100 } }),
  });
  const { data: activityPage } = useQuery({
    queryKey: ["activity", "recent"],
    queryFn: () => api<Page<ActivityView>>("/me/activity", { query: { limit: 4 } }),
  });

  const stats: { label: string; count: number; icon: IconSvgElement; tone: StatTone }[] = [
    { label: "Total Records", count: summary?.totalRecords ?? 0, icon: MedicalFileIcon, tone: "neutral" },
    { label: "Pending Requests", count: summary?.pendingRequests ?? 0, icon: Clock01Icon, tone: "pending" },
    { label: "Active Consents", count: summary?.activeConsents ?? 0, icon: CheckmarkCircle02Icon, tone: "approved" },
    { label: "Declined", count: summary?.declined ?? 0, icon: Alert01Icon, tone: "declined" },
  ];

  const pendingRequests = (pendingPage?.data ?? []).slice(0, 3).map((c) => ({
    id: c.id,
    org: c.org.name,
    detail: `${c.scope.map((s) => CATEGORY_LABEL[s] ?? s).join(", ")} · Requested ${timeAgo(c.requestedAt)}`,
  }));

  const recentActivity = (activityPage?.data ?? []).map((a) => ({
    id: a.id,
    icon: ACTIVITY_ICON[a.kind] ?? EyeIcon,
    title: a.event,
    detail: [a.device, a.location].filter(Boolean).join(" · "),
    time: timeAgo(a.occurredAt),
  }));

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div
        className="rounded-2xl p-6 text-white sm:p-8"
        style={{ backgroundColor: "var(--kv-brand)" }}
      >
        <h1 style={fontDisplay} className="text-2xl font-bold sm:text-3xl">
          Welcome back, {firstName}
        </h1>
        <p className="mt-1.5 text-14 text-white/80">
          Here's what's happening with your health records today.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      {/* Karevo ID card + quick actions */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <KarevoIdCard />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-2">
          <QuickActionCard
            icon={MedicalFileIcon}
            title="View Records"
            subtitle="See your uploaded health records"
            onClick={() => navigate("/dashboard/records")}
          />
          <QuickActionCard
            icon={FileValidationIcon}
            title="Consent Requests"
            subtitle="Review who has access to your data"
            onClick={() => navigate("/dashboard/consents")}
          />
          <QuickActionCard
            icon={QrCodeIcon}
            title="Show Visit QR"
            subtitle="Check in at a clinic with one scan"
            onClick={() => setQrOpen(true)}
          />
          <QuickActionCard
            icon={Shield01Icon}
            title="Security Center"
            subtitle="Manage your account protection"
            onClick={() => navigate("/dashboard/security")}
          />
        </div>
      </div>

      {/* Activity panels */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ActivityPanel
          title="Pending Requests"
          onViewAll={() => navigate("/dashboard/consents")}
        >
          {pendingRequests.length === 0 && (
            <p className="py-6 text-center text-13 text-muted-foreground">No pending requests.</p>
          )}
          {pendingRequests.map((item) => (
            <div key={item.id} className="flex items-center gap-3 py-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                <HugeiconsIcon icon={FileValidationIcon} size={18} strokeWidth={1.75} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-14 font-medium text-foreground">
                  {item.org}
                </p>
                <p className="truncate text-12 text-muted-foreground">
                  {item.detail}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-400">
                Pending
              </span>
            </div>
          ))}
        </ActivityPanel>

        <ActivityPanel
          title="Recent Activity"
          onViewAll={() => navigate("/dashboard/security")}
        >
          {recentActivity.length === 0 && (
            <p className="py-6 text-center text-13 text-muted-foreground">No activity yet.</p>
          )}
          {recentActivity.map((item) => (
            <div key={item.id} className="flex items-center gap-3 py-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <HugeiconsIcon icon={item.icon} size={18} strokeWidth={1.75} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-14 font-medium text-foreground">
                  {item.title}
                </p>
                <p className="truncate text-12 text-muted-foreground">
                  {item.detail}
                </p>
              </div>
              <span className="shrink-0 text-11 text-muted-foreground">
                {item.time}
              </span>
            </div>
          ))}
        </ActivityPanel>
      </div>

      {qrOpen && <VisitQrModal open onOpenChange={setQrOpen} />}
    </div>
  );
}
