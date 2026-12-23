import { useNavigate } from "react-router-dom";
import TopBar from "../../_components/topbar";
import { Toast } from "../../_components/Toast";
import { useToast } from "../../_components/use-toast";
import { BackButton, PageBody, PageIntro, Panel } from "../../_components/kit";
import { NotificationChannels } from "../../_components/NotificationChannels";

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { toast, fireToast } = useToast();

  return (
    <div>
      <TopBar title="Notifications" />

      <PageBody className="max-w-2xl">
        <BackButton onClick={() => navigate("/dashboard/settings")} label="Back to settings" />
        <PageIntro
          title="How should we reach you?"
          description="We'll always tell you when someone asks to see your records or a new device signs in. Pick where those alerts go."
        />

        <Panel bodyClassName="divide-y divide-cloud" className="pt-1">
          <NotificationChannels onToast={fireToast} />
        </Panel>
      </PageBody>

      <Toast toast={toast} />
    </div>
  );
}
