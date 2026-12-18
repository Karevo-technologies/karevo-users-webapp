import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { LockIcon } from "@hugeicons/core-free-icons";
import TopBar from "../../_components/topbar";
import { Toast } from "../../_components/Toast";
import { useToast } from "../../_components/use-toast";
import { BackButton, PageBody, PageIntro, Panel, SwitchRow } from "../../_components/kit";

export default function OfflineSharingPage() {
  const navigate = useNavigate();
  const [enableOffline, setEnableOffline] = useState(true);
  const [shareCardOnly, setShareCardOnly] = useState(true);
  const { toast, fireToast } = useToast();

  return (
    <div>
      <TopBar title="Offline sharing" />

      <PageBody className="max-w-2xl">
        <BackButton onClick={() => navigate("/dashboard/settings")} label="Back to settings" />
        <PageIntro
          title="Share without internet"
          description="Useful at clinics with poor signal. Your details are kept on this device and only open with your PIN."
        />

        <Panel className="pt-1">
          <SwitchRow
            title="Offline access"
            description="Let a clinic read your details when there's no connection"
            checked={enableOffline}
            onCheckedChange={(v) => {
              setEnableOffline(v);
              fireToast(v ? "Offline access on" : "Offline access off");
            }}
          />
          {enableOffline && (
            <SwitchRow
              title="Card details only"
              description="Share just your Karevo ID card and share code, not your records"
              checked={shareCardOnly}
              onCheckedChange={(v) => {
                setShareCardOnly(v);
                fireToast(v ? "Sharing card details only" : "Sharing card details and records");
              }}
            />
          )}
        </Panel>

        <div className="flex items-center gap-4 px-1">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted text-ink-soft">
            <HugeiconsIcon icon={LockIcon} size={18} strokeWidth={1.75} />
          </span>
          <p className="text-14 text-ink-soft">Offline data is encrypted on this device and only opens with your PIN.</p>
        </div>
      </PageBody>

      <Toast toast={toast} />
    </div>
  );
}
