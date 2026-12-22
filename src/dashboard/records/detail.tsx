import { useNavigate, useParams } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { File01Icon, LockIcon } from "@hugeicons/core-free-icons";
import { useQuery } from "@tanstack/react-query";
import { api, CATEGORY_LABEL, type RecordDetailView } from "@/lib/api";
import TopBar from "../_components/topbar";
import { Skeleton } from "../../components/ui/skeleton";
import { BackButton, EmptyState, PageBody, Panel, PillButton, StatusBadge } from "../_components/kit";
import { formatRecordDateTime } from "./record-meta";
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
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <StatusBadge tone="brand">{CATEGORY_LABEL[record.category] ?? record.category}</StatusBadge>
              <p className="text-13 text-ink-soft tabular-nums">Received {formatRecordDateTime(record.receivedAt)}</p>
            </div>
            {record.fields?.length ? <p className="px-1 text-15 text-ink-soft">{record.summary}</p> : null}

            {/* The record, as the paper form it replaces */}
            <RecordDocument record={record} />

            <RecordFile record={record} />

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
