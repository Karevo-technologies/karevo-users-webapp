import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage, type PreferencesView } from "../../../lib/api";
import { useNavigate } from "react-router-dom";
import TopBar from "../../_components/topbar";
import { Toast } from "../../_components/Toast";
import { useToast } from "../../_components/use-toast";
import { SkeletonRow } from "../../../components/ui/skeleton";
import { BackButton, PageBody, PageIntro, Panel, SwitchRow } from "../../_components/kit";

type Channel = "notifyEmail" | "notifySms" | "notifyPush";

const CHANNELS: { key: Channel; title: string; description: string; name: string }[] = [
  { key: "notifyEmail", title: "Email", description: "Access requests and sign-in alerts, sent to your inbox", name: "Email" },
  { key: "notifySms", title: "SMS", description: "Short texts for urgent things, like a new sign-in", name: "SMS" },
  { key: "notifyPush", title: "Push", description: "Alerts on this device while Karevo is installed", name: "Push" },
];

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { toast, fireToast } = useToast();
  const queryClient = useQueryClient();
  const prefs = useQuery({
    queryKey: ["preferences"],
    queryFn: () => api<PreferencesView>("/me/preferences"),
  });
  const save = useMutation({
    mutationFn: (patch: Partial<PreferencesView>) =>
      api<PreferencesView>("/me/preferences", { method: "PATCH", body: patch }),
    onSuccess: (data) => queryClient.setQueryData(["preferences"], data),
    onError: (e) => fireToast(errorMessage(e), "negative"),
  });

  return (
    <div>
      <TopBar title="Notifications" />

      <PageBody className="max-w-2xl">
        <BackButton onClick={() => navigate("/dashboard/settings")} label="Back to settings" />
        <PageIntro
          title="How should we reach you?"
          description="We'll always tell you when someone asks to see your records. Pick where those alerts go."
        />

        <Panel bodyClassName="divide-y divide-cloud" className="pt-1">
          {prefs.isLoading
            ? CHANNELS.map((c) => <SkeletonRow key={c.key} className="py-4" />)
            : CHANNELS.map((c) => (
              <SwitchRow
                key={c.key}
                title={c.title}
                description={c.description}
                checked={prefs.data?.[c.key] ?? false}
                disabled={save.isPending}
                onCheckedChange={(v) => {
                  save.mutate({ [c.key]: v });
                  fireToast(`${c.name} notifications ${v ? "on" : "off"}`);
                }}
              />
            ))}
        </Panel>
      </PageBody>

      <Toast toast={toast} />
    </div>
  );
}
