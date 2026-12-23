import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, timeAgo, type ActivityView, type IntegrityView, type Page } from "../../lib/api";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { m } from "motion/react";
import { CountUp } from "../../lib/motion";
import {
  Shield01Icon,
  Key01Icon,
  QrCodeIcon,
  ViewIcon,
  CheckmarkCircle02Icon,
  MedicalFileIcon,
  EyeIcon,
  Tick02Icon,
  Alert02Icon,
  Activity01Icon,
} from "@hugeicons/core-free-icons";
import TopBar from "../_components/topbar";
import { SkeletonRow, Skeleton } from "../../components/ui/skeleton";
import { Avatar, EmptyState, ListRow, PageBody, Panel, PillButton, StatusBadge } from "../_components/kit";

const ACTIVITY_ICON: Record<string, IconSvgElement> = {
  consent: CheckmarkCircle02Icon,
  create: MedicalFileIcon,
  auth: EyeIcon,
};

const HABITS: { icon: IconSvgElement; title: string; desc: string }[] = [
  {
    icon: QrCodeIcon,
    title: "Show your visit QR only at the clinic",
    desc: "Each code works once, for a few minutes. Open it when you're at the front desk.",
  },
  {
    icon: ViewIcon,
    title: "Check who has access",
    desc: "Look over your consents now and then, and revoke anything you no longer need.",
  },
  {
    icon: Key01Icon,
    title: "Keep your PIN to yourself",
    desc: "Karevo staff will never ask for it, by phone, SMS or email.",
  },
  {
    icon: Shield01Icon,
    title: "Lock your phone",
    desc: "A screen lock stops someone who picks up your phone from opening your records.",
  },
];

function ScoreRing({ score }: { score: number }) {
  const size = 132;
  const r = 56;
  const c = 2 * Math.PI * r;
  const tone = score >= 80 ? "text-success" : score >= 50 ? "text-brand-600 dark:text-brand-300" : "text-warning";
  return (
    <div className={`relative ${tone}`} style={{ width: size, height: size }} role="img" aria-label={`Protection score ${score} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" className="stroke-cloud" strokeWidth="8" />
        {/* Draws itself in on a spring while the number counts up. */}
        <m.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(100, score)) / 100) }}
          transition={{ type: "spring", visualDuration: 1.1, bounce: 0.12 }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <CountUp value={score} className="kv-display text-38 font-bold leading-none text-ink tabular-nums" />
      </div>
    </div>
  );
}

export default function SecurityPage() {
  const navigate = useNavigate();
  const activityQ = useQuery({
    queryKey: ["activity", "security"],
    queryFn: () => api<Page<ActivityView>>("/me/activity", { query: { limit: 8 } }),
  });
  const integrity = useQuery({
    queryKey: ["integrity"],
    queryFn: () => api<IntegrityView>("/me/integrity"),
  });

  const score = integrity.data?.score ?? 0;
  // Two-factor sign-in isn't available to patients in the beta, so don't suggest it.
  const factors = (integrity.data?.factors ?? []).filter((f) => f.key !== "two_factor");
  const todo = factors.filter((f) => !f.ok).length;
  const activity = activityQ.data?.data ?? [];

  return (
    <div>
      <TopBar title="Security" subtitle="How well your Karevo ID is protected" />

      <PageBody className="max-w-4xl">
        {/* Hero: one number, then what it means */}
        <section className="flex flex-col items-center text-center">
          {integrity.isLoading ? (
            <Skeleton className="h-[132px] w-[132px] rounded-full" />
          ) : (
            <ScoreRing score={score} />
          )}
          <p className="mt-4 text-15 text-ink-soft">Protection score</p>
          <p className="kv-display mt-1 text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-32">
            {integrity.isLoading
              ? "Checking…"
              : todo === 0
                ? "You're well protected"
                : `${todo} ${todo === 1 ? "thing" : "things"} to improve`}
          </p>
          <p className="mt-2 max-w-md text-15 text-ink-soft">
            Your records hold your medical history and personal details. These steps keep them readable only to you and the people you approve.
          </p>
        </section>

        <div className="grid gap-4 lg:grid-cols-5">
          {/* min-w-0: a long organisation name or record title can't stretch the page past the screen. */}
          <div className="min-w-0 space-y-4 lg:col-span-3">
            {factors.length > 0 && (
              <Panel title="Your protection">
                {factors.map((f) => (
                  <ListRow
                    key={f.key}
                    wrap
                    avatar={<Avatar icon={f.ok ? Tick02Icon : Alert02Icon} tone={f.ok ? "success" : "warning"} />}
                    title={f.label}
                    trailing={<StatusBadge tone={f.ok ? "success" : "warning"}>{f.ok ? "Done" : "To do"}</StatusBadge>}
                  />
                ))}
              </Panel>
            )}

            <Panel title="Good habits">
              {HABITS.map((h) => (
                <div key={h.title} className="flex items-start gap-4 py-4">
                  <Avatar icon={h.icon} />
                  <div className="min-w-0">
                    <p className="text-15 font-medium text-ink">{h.title}</p>
                    <p className="mt-0.5 text-14 text-ink-soft">{h.desc}</p>
                  </div>
                </div>
              ))}
            </Panel>
          </div>

          <div className="min-w-0 space-y-4 lg:col-span-2">
            <Panel title="Recent activity" description="Sign-ins and changes on your account">
              {activityQ.isLoading ? (
                Array.from({ length: 3 }, (_, i) => <SkeletonRow key={i} className="py-3.5" />)
              ) : activity.length === 0 ? (
                <EmptyState icon={Activity01Icon} title="Nothing yet" body="Sign-ins and changes to your account will show up here." className="py-8" />
              ) : (
                activity.map((a) => (
                  <ListRow
                    key={a.id}
                    wrap
                    avatar={<Avatar icon={ACTIVITY_ICON[a.kind] ?? EyeIcon} />}
                    title={a.event}
                    detail={[a.device, a.location].filter(Boolean).join(" · ") || "Karevo"}
                    meta={timeAgo(a.occurredAt)}
                  />
                ))
              )}
            </Panel>

            <div className="rounded-[28px] border border-cloud bg-card p-5 sm:p-6">
              <div className="flex items-center gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted text-brand-700 dark:text-brand-300">
                  <HugeiconsIcon icon={ViewIcon} size={20} strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <p className="text-15 font-medium text-ink">Who can see your records?</p>
                  <p className="text-13 text-ink-soft">Review and revoke access in Consents.</p>
                </div>
              </div>
              <PillButton variant="secondary" block className="mt-4" onClick={() => navigate("/dashboard/consents")}>
                Review access
              </PillButton>
            </div>
          </div>
        </div>
      </PageBody>
    </div>
  );
}
