import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage, type PreferencesView } from "../../lib/api";
import { PushError, usePushAlerts, type PushStatus } from "../../lib/push";
import { SkeletonRow } from "../../components/ui/skeleton";
import { SwitchRow } from "./kit";

const PUSH_TEXT: Record<PushStatus, string> = {
  loading: "Checking this device…",
  on: "Alerts pop up on this device, even when Karevo is closed",
  off: "Get alerts on this device, even when Karevo is closed",
  "needs-install": "On iPhone and iPad, add Karevo to your Home Screen first (Share, then Add to Home Screen), and turn this on from there",
  unsupported: "This browser can't show notifications. Chrome, Edge, Firefox and Safari can",
  unavailable: "Not available yet",
  blocked: "Notifications are blocked for Karevo. Allow them in your browser's site settings, then come back here",
};

/**
 * Where alerts go (record requests, new sign-ins): email and push on this
 * device. Shared by the profile and notifications screens. SMS is hidden until
 * texts can be sent.
 */
export function NotificationChannels({ onToast }: { onToast: (message: string, tone?: string) => void }) {
  const queryClient = useQueryClient();
  const prefs = useQuery({
    queryKey: ["preferences"],
    queryFn: () => api<PreferencesView>("/me/preferences"),
  });
  const save = useMutation({
    mutationFn: (patch: Partial<PreferencesView>) => api<PreferencesView>("/me/preferences", { method: "PATCH", body: patch }),
    onSuccess: (data) => queryClient.setQueryData(["preferences"], data),
  });
  const push = usePushAlerts({
    accountOn: prefs.data?.notifyPush,
    enableAccount: () => save.mutateAsync({ notifyPush: true }),
  });

  if (prefs.isLoading) {
    return (
      <>
        <SkeletonRow className="py-4" />
        <SkeletonRow className="py-4" />
      </>
    );
  }

  async function setPush(on: boolean) {
    try {
      if (!on) {
        await push.turnOff();
        onToast("Push notifications off on this device");
        return;
      }
      const result = await push.turnOn();
      if (result === "on") onToast("Push notifications on");
      else if (result === "blocked") onToast("Notifications are blocked. Allow them in your browser's site settings.", "negative");
    } catch (e) {
      onToast(e instanceof PushError ? e.message : errorMessage(e), "negative");
    }
  }

  const pushReady = push.status === "on" || push.status === "off";

  return (
    <>
      <SwitchRow
        title="Email"
        description="Record requests and new sign-ins, sent to your inbox"
        checked={prefs.data?.notifyEmail ?? false}
        disabled={!prefs.data || save.isPending}
        onCheckedChange={(v) => {
          save.mutate(
            { notifyEmail: v },
            {
              onSuccess: () => onToast(`Email notifications ${v ? "on" : "off"}`),
              onError: (e) => onToast(errorMessage(e), "negative"),
            },
          );
        }}
      />
      <SwitchRow
        title="Push notifications"
        description={PUSH_TEXT[push.status]}
        checked={push.status === "on"}
        disabled={!pushReady || push.busy || save.isPending}
        onCheckedChange={setPush}
      />
    </>
  );
}
