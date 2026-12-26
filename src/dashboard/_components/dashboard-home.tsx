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
import { type IconSvgElement } from "@hugeicons/react";
import {
  MedicalFileIcon,
  Shield01Icon,
  CheckmarkCircle02Icon,
  EyeIcon,
  EyeOffIcon,
  QrCodeIcon,
  FileValidationIcon,
  Copy01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "../../context/AuthContext";
import { Skeleton, SkeletonRow } from "../../components/ui/skeleton";
import { ActionCircle, Avatar, ListRow, Panel, PillButton, StatusBadge } from "./kit";
import FeedPreview from "../feed/FeedPreview";
import { KarevoIdText } from "./HiddenId";
import { useReveal } from "./hidden-id";

/*
 * Home follows the design guidelines doc ("Design guidelines from reference
 * fintech screens"): one hero figure (the Karevo ID), a row of one-word action
 * circles, then calm content panels that show at most three rows plus "See all".
 * On desktop the figures in "Your data" sit beside the hero.
 * Brand purple is reserved for things you can press; colour elsewhere only
 * carries meaning (success = active/verified, warning = waiting on you).
 */

const ACTIVITY_ICON: Record<string, IconSvgElement> = {
  consent: CheckmarkCircle02Icon,
  create: MedicalFileIcon,
  auth: EyeIcon,
};

const PREVIEW_ROWS = 3;

export default function DashboardHome() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const firstName = user?.name?.split(" ")[0] ?? "there";
  const karevoId = user?.karevoId;
  const [qrOpen, setQrOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const id = useReveal();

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
    queryFn: () => api<Page<ActivityView>>("/me/activity", { query: { limit: PREVIEW_ROWS } }),
  });
  const summary = summaryQ.data;
  const pending = pendingQ.data?.data ?? [];
  const activity = activityQ.data?.data ?? [];

  async function copyId() {
    if (!karevoId) return;
    try {
      await navigator.clipboard.writeText(karevoId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the ID stays visible to copy by hand */
    }
  }

  const actions: { label: string; icon: IconSvgElement; onClick: () => void }[] = [
    { label: "Check in", icon: QrCodeIcon, onClick: () => setQrOpen(true) },
    { label: "Records", icon: MedicalFileIcon, onClick: () => navigate("/dashboard/records") },
    { label: "Access", icon: FileValidationIcon, onClick: () => navigate("/dashboard/consents") },
    { label: "Security", icon: Shield01Icon, onClick: () => navigate("/dashboard/security") },
  ];

  const status =
    user?.ninStatus === "verified"
      ? { label: "Verified", tone: "success" as const }
      : user?.ninStatus === "pending"
        ? { label: "Pending", tone: "warning" as const }
        : null;

  return (
    <div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          {/* Hero: the Karevo ID is the one figure on this page, then the verbs */}
          <section className="flex flex-col items-center pb-4 text-center lg:items-start lg:text-left">
            <p className="text-15 text-ink-soft">Welcome back, {firstName}</p>

            <div className="mt-3 flex items-center gap-2">
              <span className="text-15 text-ink-soft">Karevo ID</span>
              {status && <StatusBadge tone={status.tone}>{status.label}</StatusBadge>}
            </div>
            <p className="kv-display mt-1 whitespace-nowrap text-[28px] font-bold leading-tight tracking-tight text-ink tabular-nums min-[360px]:text-32 sm:text-38">
              {karevoId ? <KarevoIdText id={karevoId} shown={id.shown} /> : "—"}
            </p>

            {/* Hidden by default, for people looking over a shoulder. Copying works either way. */}
            <div className="mt-4 flex items-center gap-2">
              <PillButton variant="secondary" size="sm" icon={id.shown ? EyeOffIcon : EyeIcon} onClick={id.toggle} disabled={!karevoId}>
                {id.shown ? "Hide ID" : "Show ID"}
              </PillButton>
              <PillButton variant="secondary" size="sm" icon={copied ? Tick02Icon : Copy01Icon} onClick={copyId} disabled={!karevoId}>
                {copied ? "Copied" : "Copy ID"}
              </PillButton>
            </div>

            <div className="mt-8 grid w-full max-w-md grid-cols-4 gap-2">
              {actions.map((a) => (
                <ActionCircle key={a.label} {...a} />
              ))}
            </div>
          </section>

          {/* Needs your attention: only rendered when something is waiting */}
          {pendingQ.isLoading ? (
            <Skeleton className="h-40 rounded-[28px]" />
          ) : (
            pending.length > 0 && (
              <Panel title="Needs your attention" onSeeAll={() => navigate("/dashboard/consents")}>
                {pending.slice(0, PREVIEW_ROWS).map((c) => (
                  <ListRow
                    key={c.id}
                    wrap
                    onClick={() => navigate("/dashboard/consents")}
                    avatar={<Avatar initial={c.org.name} tone="brand" />}
                    title={`${c.org.name} wants access`}
                    detail={`${c.scope.map((sc) => CATEGORY_LABEL[sc] ?? sc).join(", ")} · ${timeAgo(c.requestedAt)}`}
                    trailing={
                      <span className="rounded-full bg-muted px-3.5 py-1.5 text-13 font-semibold text-brand-700 dark:text-brand-300">
                        Review
                      </span>
                    }
                  />
                ))}
              </Panel>
            )
          )}

          <Panel title="Recent activity" onSeeAll={() => navigate("/dashboard/security")}>
            {activityQ.isLoading && (
              <>
                <SkeletonRow />
                <SkeletonRow />
              </>
            )}
            {!activityQ.isLoading && activity.length === 0 && (
              <p className="py-8 text-center text-14 text-ink-soft">
                Sign-ins and changes to your records will show up here.
              </p>
            )}
            {activity.slice(0, PREVIEW_ROWS).map((a) => (
              <ListRow
                key={a.id}
                wrap
                avatar={<Avatar icon={ACTIVITY_ICON[a.kind] ?? EyeIcon} />}
                title={a.event}
                detail={[a.device, a.location].filter(Boolean).join(" · ")}
                trailing={<span className="text-13 text-ink-soft tabular-nums">{timeAgo(a.occurredAt)}</span>}
              />
            ))}
          </Panel>

          <FeedPreview />
        </div>

        {/* Summary: plain figures, colour only where the state means something */}
        <Panel title="Your data">
          {summaryQ.isLoading ? (
            Array.from({ length: 4 }, (_, i) => <SkeletonRow key={i} />)
          ) : (
            <>
              <SummaryRow label="Records" value={summary?.totalRecords ?? 0} />
              <SummaryRow
                label="Waiting for you"
                value={summary?.pendingRequests ?? 0}
                badgeClassName={summary?.pendingRequests ? "bg-warning-soft text-warning" : undefined}
              />
              <SummaryRow
                label="Active access"
                value={summary?.activeConsents ?? 0}
                badgeClassName={summary?.activeConsents ? "bg-success-soft text-success" : undefined}
              />
              <SummaryRow label="Declined" value={summary?.declined ?? 0} />
            </>
          )}
        </Panel>
      </div>

      <VisitQrModal open={qrOpen} onOpenChange={setQrOpen} />
    </div>
  );
}

function SummaryRow({ label, value, badgeClassName }: { label: string; value: number; badgeClassName?: string }) {
  return (
    <div className="flex items-center justify-between py-3.5">
      <span className="text-15 text-ink-soft">{label}</span>
      <span
        className={`kv-display text-18 font-bold tabular-nums ${
          badgeClassName ? `rounded-full px-2.5 py-0.5 ${badgeClassName}` : "text-ink"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
