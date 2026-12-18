import { useNavigate } from "react-router-dom";
import { File01Icon } from "@hugeicons/core-free-icons";
import TopBar from "../_components/topbar";
import { useQuery } from "@tanstack/react-query";
import { api, type Page, type RecordView } from "@/lib/api";
import { SkeletonRow } from "../../components/ui/skeleton";
import { Avatar, EmptyState, ListRow, PageBody, Panel } from "../_components/kit";
import { formatRecordDate, iconForRecordType } from "./record-meta";

export default function PatientRecordsPage() {
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery({
    queryKey: ["records"],
    queryFn: () => api<Page<RecordView>>("/records", { query: { limit: 100 } }),
  });
  const records = data?.data ?? [];

  return (
    <div>
      <TopBar title="Records" subtitle="From verified labs and hospitals" />

      <PageBody>
        <Panel
          title="Your records"
          description={
            records.length > 0
              ? `${records.length} ${records.length === 1 ? "record" : "records"}, newest first`
              : "Sent to your Karevo ID by verified labs and hospitals"
          }
        >
          {isLoading ? (
            Array.from({ length: 4 }, (_, i) => <SkeletonRow key={i} className="py-3.5" />)
          ) : error ? (
            <p className="py-8 text-center text-14 text-ink-soft">
              We couldn't load your records. {error.message}
            </p>
          ) : records.length === 0 ? (
            <EmptyState
              icon={File01Icon}
              title="No records yet"
              body="When a verified lab or hospital sends a result, prescription or report to your Karevo ID, it shows up here."
            />
          ) : (
            records.map((record) => (
              <ListRow
                key={record.id}
                onClick={() => navigate(`/dashboard/records/${record.id}`)}
                avatar={<Avatar icon={iconForRecordType(record.type)} tone="brand" />}
                title={record.type}
                detail={record.issuedBy.name}
                trailing={<span className="text-13 text-ink-soft tabular-nums">{formatRecordDate(record.issuedDate)}</span>}
              />
            ))
          )}
        </Panel>
      </PageBody>
    </div>
  );
}
