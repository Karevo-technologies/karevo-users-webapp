import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, type LinkedIdView } from "../../../lib/api";
import { Link01Icon } from "@hugeicons/core-free-icons";
import TopBar from "../../_components/topbar";
import { SkeletonRow } from "../../../components/ui/skeleton";
import { Avatar, BackButton, EmptyState, ListRow, PageBody, PageIntro, Panel, StatusBadge, type Tone } from "../../_components/kit";

const TYPE_LABEL: Record<string, string> = {
  nin: "National ID (NIN)",
  passport: "Passport",
  drivers_licence: "Driver's licence",
  voters_card: "Voter's card",
};
const STATUS: Record<string, { label: string; tone: Tone }> = {
  verified: { label: "Verified", tone: "success" },
  pending: { label: "Checking", tone: "warning" },
  failed: { label: "Not verified", tone: "danger" },
};

export default function LinkedIdsPage() {
  const navigate = useNavigate();
  const query = useQuery({ queryKey: ["linked-ids"], queryFn: () => api<LinkedIdView[]>("/me/linked-ids") });
  const linkedIds = query.data ?? [];

  return (
    <div>
      <TopBar title="Linked IDs" />

      <PageBody className="max-w-2xl">
        <BackButton onClick={() => navigate("/dashboard/settings")} label="Back to settings" />
        <PageIntro
          title="Linked IDs"
          description="Government IDs connected to your Karevo ID. We only ever show the last few digits."
        />

        <Panel>
          {query.isLoading ? (
            Array.from({ length: 2 }, (_, i) => <SkeletonRow key={i} className="py-3.5" />)
          ) : query.isError ? (
            <p className="py-8 text-center text-14 text-ink-soft">We couldn't load your linked IDs. Try again in a moment.</p>
          ) : linkedIds.length === 0 ? (
            <EmptyState
              icon={Link01Icon}
              title="No IDs linked yet"
              body="You can link a government ID later. It's optional while identity checks are being rolled out."
            />
          ) : (
            linkedIds.map((l) => {
              const status = STATUS[l.status] ?? { label: l.status, tone: "neutral" as Tone };
              return (
                <ListRow
                  key={l.id}
                  avatar={<Avatar icon={Link01Icon} tone="brand" />}
                  title={TYPE_LABEL[l.type] ?? l.type}
                  detail={<span className="kv-mono">{l.numberMasked}</span>}
                  trailing={<StatusBadge tone={status.tone}>{status.label}</StatusBadge>}
                />
              );
            })
          )}
        </Panel>
      </PageBody>
    </div>
  );
}
