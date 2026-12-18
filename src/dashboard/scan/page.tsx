import { useNavigate } from "react-router-dom";
import { QrCodeIcon } from "@hugeicons/core-free-icons";
import TopBar from "../_components/topbar";
import { EmptyState, PageBody, Panel, PillButton } from "../_components/kit";

export default function QrScanPage() {
  const navigate = useNavigate();

  return (
    <div>
      <TopBar title="Scan" />
      <PageBody className="max-w-2xl">
        <Panel>
          <EmptyState
            icon={QrCodeIcon}
            title="Scanning is coming soon"
            body="For now, show your visit QR at the clinic and they'll scan it for you."
            action={
              <PillButton variant="secondary" onClick={() => navigate("/dashboard/home")}>
                Back to home
              </PillButton>
            }
          />
        </Panel>
      </PageBody>
    </div>
  );
}
