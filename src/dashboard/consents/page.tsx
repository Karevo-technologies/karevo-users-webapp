import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, CATEGORY_LABEL, timeAgo, type ConsentView, type Page } from "@/lib/api";
import { type IconSvgElement } from "@hugeicons/react";
import { m } from "motion/react";
import { useLastValue } from "../../lib/animation";
import {
  Building02Icon,
  LandmarkIcon,
  PillIcon,
  SecurityCheckIcon,
  HourglassIcon,
  HistoryIcon,
  ShieldMinusIcon,
} from "@hugeicons/core-free-icons";
import { Toast } from "../_components/Toast";
import { useToast } from "../_components/use-toast";
import { SharedSheet, type SharedSummary } from "./SharedSheet";
import TopBar from "../_components/topbar";
import { SkeletonRow } from "../../components/ui/skeleton";
import {
  Avatar,
  EmptyState,
  InfoRow,
  ListRow,
  PageBody,
  Panel,
  PillButton,
  Segmented,
  StatusBadge,
  type Tone,
} from "../_components/kit";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

/* ---------------------------------------------------------------------- */
/* Types + mapping                                                         */
/* ---------------------------------------------------------------------- */

type OrgKind = "hospital" | "insurer" | "pharmacy";

interface PendingConsent {
  id: string;
  org: string;
  kind: OrgKind;
  scope: string[];
  requestedAt: string;
  requestedDays: number;
  purpose: string;
}

interface ActiveConsent {
  id: string;
  org: string;
  kind: OrgKind;
  scope: string[];
  grantedAt: string;
  totalDays: number;
  daysLeft: number;
  purpose: string;
}

type HistoryStatus = "expired" | "revoked" | "declined";

interface HistoryConsent {
  id: string;
  org: string;
  kind: OrgKind;
  scope: string[];
  status: HistoryStatus;
  resolvedAt: string;
  note: string;
}

const ORG_ICON: Record<OrgKind, IconSvgElement> = {
  hospital: Building02Icon,
  insurer: LandmarkIcon,
  pharmacy: PillIcon,
};

const DAY_MS = 24 * 60 * 60 * 1000;

function uiKind(kind: ConsentView["org"]["kind"]): OrgKind {
  return kind === "insurer" ? "insurer" : kind === "pharmacy" ? "pharmacy" : "hospital";
}

function base(c: ConsentView) {
  return {
    id: c.id,
    org: c.org.name,
    kind: uiKind(c.org.kind),
    scope: c.scope.map((s) => CATEGORY_LABEL[s] ?? s),
    purpose: c.purpose,
  };
}

function toPending(c: ConsentView): PendingConsent {
  return { ...base(c), requestedAt: timeAgo(c.requestedAt), requestedDays: c.requestedDays };
}

function toActive(c: ConsentView): ActiveConsent {
  const left = c.expiresAt ? Math.max(0, Math.ceil((new Date(c.expiresAt).getTime() - Date.now()) / DAY_MS)) : 0;
  return {
    ...base(c),
    grantedAt: timeAgo(c.grantedAt),
    totalDays: c.grantedDays ?? c.requestedDays,
    daysLeft: left,
  };
}

const HISTORY_NOTE: Record<HistoryStatus, string> = {
  declined: "You declined this request.",
  revoked: "You revoked this access early.",
  expired: "Access ended automatically when the time ran out.",
};

function toHistory(c: ConsentView): HistoryConsent {
  const status = (c.status === "active" ? "expired" : c.status) as HistoryStatus;
  return {
    ...base(c),
    status,
    resolvedAt: timeAgo(c.resolvedAt ?? c.expiresAt),
    note: c.note || HISTORY_NOTE[status],
  };
}

function useConsentTab<T>(status: "pending" | "active" | "history", map: (c: ConsentView) => T) {
  const q = useQuery({
    queryKey: ["consents", status],
    queryFn: () => api<Page<ConsentView>>("/consents", { query: { status, limit: 100 } }),
  });
  return { items: (q.data?.data ?? []).map(map), isLoading: q.isLoading };
}

const DURATION_OPTIONS = ["7", "30", "90"] as const;

const HISTORY_LABEL: Record<HistoryStatus, string> = {
  expired: "Expired",
  revoked: "Revoked",
  declined: "Declined",
};
const HISTORY_TONE: Record<HistoryStatus, Tone> = {
  expired: "neutral",
  revoked: "neutral",
  declined: "danger",
};

/* ---------------------------------------------------------------------- */
/* Small building blocks                                                  */
/* ---------------------------------------------------------------------- */

/** Read-only chips: outlined pills. */
function ScopeChips({ scope }: { scope: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {scope.map((s) => (
        <span key={s} className="rounded-full border border-cloud px-3 py-1 text-13 text-ink">
          {s}
        </span>
      ))}
    </div>
  );
}

function isCritical(daysLeft: number, totalDays: number) {
  return daysLeft <= Math.max(3, totalDays * 0.15);
}

/* Access decays on its own clock; the ring shows how much is left.
   Brand colour normally, warning colour when it is about to run out. */
function CountdownRing({ daysLeft, totalDays, size = 44 }: { daysLeft: number; totalDays: number; size?: number }) {
  const pct = Math.max(0, Math.min(1, daysLeft / Math.max(1, totalDays)));
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const tone = isCritical(daysLeft, totalDays) ? "text-warning" : "text-brand-600 dark:text-brand-300";

  return (
    <div
      className={`relative shrink-0 ${tone}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${daysLeft} of ${totalDays} days remaining`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" className="stroke-cloud" strokeWidth="3" />
        <m.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={{ type: "spring", visualDuration: 0.9, bounce: 0.1 }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-11 font-semibold tabular-nums">{daysLeft}d</div>
    </div>
  );
}

function PendingRow({
  item,
  onOpenApprove,
  onOpenDecline,
}: {
  item: PendingConsent;
  onOpenApprove: (item: PendingConsent) => void;
  onOpenDecline: (item: PendingConsent) => void;
}) {
  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <Avatar icon={ORG_ICON[item.kind]} tone="brand" />
        <div className="min-w-0">
          <p className="line-clamp-2 text-15 font-medium text-ink [overflow-wrap:anywhere]">{item.org}</p>
          <p className="truncate text-13 text-ink-soft">{item.scope.join(", ")}</p>
          <p className="mt-0.5 text-12 text-ink-soft tabular-nums">
            Asked {item.requestedAt} · for {item.requestedDays} days
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
        <PillButton variant="secondary" size="sm" onClick={() => onOpenDecline(item)}>
          Decline
        </PillButton>
        <PillButton size="sm" onClick={() => onOpenApprove(item)}>
          Review
        </PillButton>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Dialogs                                                                 */
/* ---------------------------------------------------------------------- */

function ApproveModal({
  item,
  open,
  onOpenChange,
  onConfirm,
}: {
  item: PendingConsent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (item: PendingConsent, days: number) => void;
}) {
  // Remounted per request (see `key` where it's rendered), so this starts at what they asked for.
  const [days, setDays] = useState(item?.requestedDays ?? 30);

  if (!item) return null;

  const options = DURATION_OPTIONS.map((d) => ({ value: d, label: `${d} days` }));
  const asked = String(item.requestedDays);
  if (!options.some((o) => o.value === asked)) {
    options.push({ value: asked as (typeof DURATION_OPTIONS)[number], label: `${asked} days` });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <Avatar icon={ORG_ICON[item.kind]} tone="brand" className="h-12 w-12" />
          <DialogTitle>{item.org} wants to see your records</DialogTitle>
          <DialogDescription>{item.purpose}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-4">
          <div>
            <p className="mb-2 text-13 text-ink-soft">They're asking for</p>
            <ScopeChips scope={item.scope} />
          </div>

          <div>
            <p className="mb-2 text-13 text-ink-soft">Share for</p>
            <Segmented
              value={String(days) as (typeof DURATION_OPTIONS)[number]}
              onChange={(v) => setDays(Number(v))}
              options={options}
              className="w-full [&>button]:flex-1 [&>button]:justify-center"
            />
            <p className="mt-2 text-13 text-ink-soft">
              {days === item.requestedDays
                ? `That's what they asked for. Access ends on its own after ${days} days.`
                : `They asked for ${item.requestedDays} days. You're giving ${days}.`}
            </p>
          </div>

          <p className="text-13 text-ink-soft">You can revoke access at any time. They'll be told once you approve.</p>
        </div>

        <DialogFooter>
          <PillButton variant="secondary" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </PillButton>
          <PillButton size="lg" onClick={() => onConfirm(item, days)}>
            Share for {days} days
          </PillButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} tone="danger">
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

type DetailsItem = ActiveConsent | HistoryConsent;

function DetailsModal({
  item,
  open,
  onOpenChange,
  onOpenRevoke,
}: {
  item: DetailsItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenRevoke: (item: ActiveConsent) => void;
}) {
  if (!item) return null;
  const isActive = !("status" in item);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <Avatar icon={ORG_ICON[item.kind]} tone={isActive ? "brand" : "neutral"} className="h-12 w-12" />
          <DialogTitle>{item.org}</DialogTitle>
          <DialogDescription>{isActive ? item.purpose : item.note}</DialogDescription>
        </DialogHeader>

        <div className="py-3">
          <div className="py-3">
            <p className="mb-2 text-13 text-ink-soft">Data shared</p>
            <ScopeChips scope={item.scope} />
          </div>
          <div className="divide-y divide-cloud border-t border-cloud">
            {isActive ? (
              <>
                <InfoRow
                  label="Time left"
                  value={
                    <span className="flex items-center justify-end gap-3">
                      <span className="tabular-nums">
                        {item.daysLeft} of {item.totalDays} days
                      </span>
                      <CountdownRing daysLeft={item.daysLeft} totalDays={item.totalDays} size={36} />
                    </span>
                  }
                />
                <InfoRow label="Granted" value={item.grantedAt} />
              </>
            ) : (
              <InfoRow
                label="Status"
                value={
                  <span className="flex items-center justify-end gap-2">
                    <StatusBadge tone={HISTORY_TONE[item.status]}>{HISTORY_LABEL[item.status]}</StatusBadge>
                    <span className="text-13 text-ink-soft">{item.resolvedAt}</span>
                  </span>
                }
              />
            )}
          </div>
        </div>

        <DialogFooter>
          <PillButton variant="secondary" size="lg" onClick={() => onOpenChange(false)}>
            Close
          </PillButton>
          {isActive && (
            <PillButton
              variant="danger"
              size="lg"
              icon={ShieldMinusIcon}
              onClick={() => {
                onOpenChange(false);
                onOpenRevoke(item);
              }}
            >
              Revoke access
            </PillButton>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------------------------------------------------------------- */
/* Page                                                                    */
/* ---------------------------------------------------------------------- */

type TabKey = "pending" | "active" | "history";

export default function ConsentsPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("pending");
  const pendingQ = useConsentTab("pending", toPending);
  const activeQ = useConsentTab("active", toActive);
  const historyQ = useConsentTab("history", toHistory);
  const pending = pendingQ.items;
  const active = activeQ.items;
  const history = historyQ.items;
  const queryClient = useQueryClient();

  const [approveTarget, setApproveTarget] = useState<PendingConsent | null>(null);
  const [declineTarget, setDeclineTarget] = useState<PendingConsent | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<ActiveConsent | null>(null);
  const [detailsTarget, setDetailsTarget] = useState<DetailsItem | null>(null);

  const [shared, setShared] = useState<SharedSummary | null>(null);
  // What each dialog shows while it animates closed after its subject is cleared.
  const approveShown = useLastValue(approveTarget);
  const declineShown = useLastValue(declineTarget);
  const revokeShown = useLastValue(revokeTarget);
  const detailsShown = useLastValue(detailsTarget);
  const sharedShown = useLastValue(shared);

  const { toast, fireToast } = useToast();

  const action = useMutation({
    mutationFn: (v: { id: string; verb: "approve" | "decline" | "revoke"; days?: number }) =>
      api<ConsentView>(`/consents/${v.id}/${v.verb}`, {
        method: "POST",
        body: v.verb === "approve" ? { days: v.days } : {},
      }),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["consents"] });
      queryClient.invalidateQueries({ queryKey: ["summary"] });
    },
    onError: (err: Error) => fireToast(err.message, "negative"),
  });

  function handleApprove(item: PendingConsent, days: number) {
    setApproveTarget(null);
    action.mutate(
      { id: item.id, verb: "approve", days },
      {
        onSuccess: (consent) => {
          setActiveTab("active");
          setShared({ org: item.org, scope: item.scope, days: consent.grantedDays ?? days, expiresAt: consent.expiresAt });
        },
      },
    );
  }

  function handleDecline(item: PendingConsent) {
    setDeclineTarget(null);
    action.mutate(
      { id: item.id, verb: "decline" },
      {
        onSuccess: () => {
          setActiveTab("history");
          fireToast(`Declined ${item.org}'s request`, "positive");
        },
      },
    );
  }

  function handleRevoke(item: ActiveConsent) {
    setRevokeTarget(null);
    setDetailsTarget(null);
    action.mutate(
      { id: item.id, verb: "revoke" },
      {
        onSuccess: () => {
          setActiveTab("history");
          fireToast(`${item.org} can no longer see your records`, "positive");
        },
      },
    );
  }

  const tabs: { value: TabKey; label: string }[] = [
    { value: "pending", label: `Pending · ${pending.length}` },
    { value: "active", label: `Active · ${active.length}` },
    { value: "history", label: `History · ${history.length}` },
  ];

  const loadingRows = Array.from({ length: 3 }, (_, i) => <SkeletonRow key={i} className="py-3.5" />);

  return (
    <div>
      <TopBar title="Consents" subtitle="Who can see your health records, and for how long" />

      <PageBody className="max-w-4xl">
        <Segmented value={activeTab} onChange={setActiveTab} options={tabs} className="max-w-full overflow-x-auto" />

        {activeTab === "pending" && (
          <Panel title="Waiting for you" description="Approve only what you're comfortable sharing. You can change your mind later.">
            {pendingQ.isLoading
              ? loadingRows
              : pending.length === 0
                ? (
                  <EmptyState
                    icon={HourglassIcon}
                    title="Nothing to review"
                    body="When a hospital, lab or insurer asks to see your records, the request shows up here."
                  />
                )
                : pending.map((item) => (
                  <PendingRow key={item.id} item={item} onOpenApprove={setApproveTarget} onOpenDecline={setDeclineTarget} />
                ))}
          </Panel>
        )}

        {activeTab === "active" && (
          <Panel title="Can see your records" description="Access ends on its own when the time runs out.">
            {activeQ.isLoading
              ? loadingRows
              : active.length === 0
                ? (
                  <EmptyState
                    icon={SecurityCheckIcon}
                    title="No one has access"
                    body="Organisations you approve appear here until their access ends."
                  />
                )
                : active.map((item) => (
                  <ListRow
                    key={item.id}
                    wrap
                    onClick={() => setDetailsTarget(item)}
                    avatar={<Avatar icon={ORG_ICON[item.kind]} tone="brand" />}
                    title={item.org}
                    detail={item.scope.join(", ")}
                    meta={`Granted ${item.grantedAt}`}
                    trailing={
                      <>
                        {isCritical(item.daysLeft, item.totalDays) && (
                          <StatusBadge tone="warning" className="hidden sm:inline-flex">
                            Ends soon
                          </StatusBadge>
                        )}
                        <CountdownRing daysLeft={item.daysLeft} totalDays={item.totalDays} />
                      </>
                    }
                  />
                ))}
          </Panel>
        )}

        {activeTab === "history" && (
          <Panel title="Past requests">
            {historyQ.isLoading
              ? loadingRows
              : history.length === 0
                ? (
                  <EmptyState
                    icon={HistoryIcon}
                    title="No history yet"
                    body="Requests you decline, access you revoke and access that runs out all end up here."
                  />
                )
                : history.map((item) => (
                  <ListRow
                    key={item.id}
                    wrap
                    onClick={() => setDetailsTarget(item)}
                    avatar={<Avatar icon={ORG_ICON[item.kind]} />}
                    title={item.org}
                    detail={item.scope.join(", ")}
                    meta={`${HISTORY_LABEL[item.status]} ${item.resolvedAt}`}
                    trailing={<StatusBadge tone={HISTORY_TONE[item.status]}>{HISTORY_LABEL[item.status]}</StatusBadge>}
                  />
                ))}
          </Panel>
        )}
      </PageBody>

      <ApproveModal
        key={approveTarget?.id ?? "none"}
        item={approveShown}
        open={!!approveTarget}
        onOpenChange={(o) => !o && setApproveTarget(null)}
        onConfirm={handleApprove}
      />
      {declineShown && (
        <ConfirmDialog
          open={!!declineTarget}
          onOpenChange={(o) => !o && setDeclineTarget(null)}
          title={`Decline ${declineShown.org}?`}
          description={`They won't see your ${declineShown.scope.join(", ").toLowerCase()}. They can send a new request later.`}
          confirmLabel="Decline request"
          onConfirm={() => handleDecline(declineShown)}
        />
      )}
      {revokeShown && (
        <ConfirmDialog
          open={!!revokeTarget}
          onOpenChange={(o) => !o && setRevokeTarget(null)}
          title={`Revoke access for ${revokeShown.org}?`}
          description={`They lose access to your ${revokeShown.scope.join(", ").toLowerCase()} right away. To see them again, they'd have to send a new request.`}
          confirmLabel="Revoke access"
          onConfirm={() => handleRevoke(revokeShown)}
        />
      )}
      <DetailsModal
        item={detailsShown}
        open={!!detailsTarget}
        onOpenChange={(o) => !o && setDetailsTarget(null)}
        onOpenRevoke={setRevokeTarget}
      />

      {sharedShown && <SharedSheet shared={sharedShown} open={!!shared} onClose={() => setShared(null)} />}

      <Toast toast={toast} />
    </div>
  );
}
