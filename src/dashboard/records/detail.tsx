import { useNavigate, useParams } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { File01Icon, LockIcon } from "@hugeicons/core-free-icons";
import { useQuery } from "@tanstack/react-query";
import { api, CATEGORY_LABEL, type RecordDetailView } from "@/lib/api";
import TopBar from "../_components/topbar";
import { Skeleton } from "../../components/ui/skeleton";
import { BackButton, EmptyState, InfoRow, PageBody, Panel, PillButton, StatusBadge } from "../_components/kit";
import { formatRecordDate, formatRecordDateTime, iconForRecordType } from "./record-meta";
import { RecordDocument, RecordFile } from "./record-document";
import { useRecordProtection } from "./protection";

export default function RecordDetailPage() {
  const navigate = useNavigate();
  const { recordId } = useParams<{ recordId: string }>();
  const { data: record, isLoading } = useQuery({
    queryKey: ["record", recordId],
    queryFn: () => api<RecordDetailView>(`/records/${recordId}`),
    enabled: !!recordId,
    retry: false,
  });
  const back = () => navigate("/dashboard/records");
  useRecordProtection();

  return (
    <div>
      <TopBar title="Record" subtitle="View only" />

      <PageBody className="max-w-3xl">
        <BackButton onClick={back} label="Back to records" />

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="mx-auto h-20 w-20 rounded-full" />
            <Skeleton className="mx-auto h-7 w-56 rounded-full" />
            <Skeleton className="h-48 rounded-[28px]" />
          </div>
        ) : !record ? (
          <Panel>
            <EmptyState
              icon={File01Icon}
              title="Record not found"
              body="This record doesn't exist, or it's no longer shared with your Karevo ID."
              action={
                <PillButton variant="secondary" onClick={back}>
                  Back to records
                </PillButton>
              }
            />
          </Panel>
        ) : (
          <>
            {/* Hero: what this is and who sent it */}
            <section className="flex flex-col items-center text-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                <HugeiconsIcon icon={iconForRecordType(record.type)} size={34} strokeWidth={1.6} />
              </span>
              <p className="mt-4 text-15 text-ink-soft">{record.issuedBy.name}</p>
              <h1 className="kv-display mt-1 text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-32">
                {record.title ?? record.type}
              </h1>
              <p className="mt-2 text-14 text-ink-soft tabular-nums">Issued {formatRecordDate(record.issuedDate)}</p>
            </section>

            <Panel title="Details">
              <InfoRow label="Issued by" value={record.issuedBy.name} />
              <InfoRow label="Category" value={<StatusBadge tone="brand">{CATEGORY_LABEL[record.category] ?? record.category}</StatusBadge>} />
              <InfoRow label="Date issued" value={<span className="tabular-nums">{formatRecordDate(record.issuedDate)}</span>} />
              <InfoRow label="Received" value={<span className="tabular-nums">{formatRecordDateTime(record.receivedAt)}</span>} />
              <InfoRow label="Reference" value={<span className="kv-mono text-13">{record.id.toUpperCase()}</span>} />
            </Panel>

            {record.fields?.length ? (
              <>
                <p className="px-1 text-15 text-ink-soft">{record.summary}</p>
                <RecordDocument record={record} />
              </>
            ) : (
              <Panel title="Summary" bodyClassName="pb-4 pt-2">
                <p className="text-15 leading-relaxed text-ink">{record.summary}</p>
              </Panel>
            )}

            <RecordFile record={record} />

            {!record.fields?.length && record.details && (
              <Panel title="Full details" bodyClassName="pb-4 pt-2">
                <p className="kv-protected-area whitespace-pre-line text-15 leading-relaxed text-ink" onCopy={(e) => e.preventDefault()} onContextMenu={(e) => e.preventDefault()}>{record.details}</p>
              </Panel>
            )}

            {/* Info row: one quiet fact, not a warning */}
            <div className="flex items-center gap-4 px-1">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted text-ink-soft">
                <HugeiconsIcon icon={LockIcon} size={18} strokeWidth={1.75} />
              </span>
              <div>
                <p className="text-13 text-ink-soft">View only</p>
                <p className="text-15 text-ink">Only the sender can change this record. It can't be downloaded or printed.</p>
              </div>
            </div>
          </>
        )}
      </PageBody>
    </div>
  );
}
