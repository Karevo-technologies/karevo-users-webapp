import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage, type PreferencesView } from "../../../lib/api";
import { useNavigate } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { Switch } from "@/components/ui/switch";
import TopBar from "../../_components/topbar";
import { Toast } from "../../_components/Toast";
import { useToast } from "../../_components/use-toast";

const fontDisplay = {
  fontFamily: "'Space Grotesk', 'Inter', ui-sans-serif, system-ui, sans-serif",
};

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
  const emailNotify = prefs.data?.notifyEmail ?? false;
  const smsNotify = prefs.data?.notifySms ?? false;
  const pushNotify = prefs.data?.notifyPush ?? false;
  const setEmailNotify = (v: boolean) => save.mutate({ notifyEmail: v });
  const setSmsNotify = (v: boolean) => save.mutate({ notifySms: v });
  const setPushNotify = (v: boolean) => save.mutate({ notifyPush: v });

  return (
    <div>
      <TopBar title="Notifications" />

      <main className="p-4 lg:p-6 space-y-5 max-w-2xl">
        <button
          onClick={() => navigate("/dashboard/settings")}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
          <span className="text-13">Back to Settings</span>
        </button>

        <section className="rounded-2xl border border-border bg-card">
          <div className="border-b border-border px-5 py-4">
            <h2
              style={fontDisplay}
              className="text-15 font-semibold text-foreground"
            >
              Notification Preferences
            </h2>
          </div>
          <div className="px-5 divide-y divide-border">
            <div className="flex items-center justify-between py-4">
              <div>
                <p className="text-14 font-medium text-foreground">
                  Email notifications
                </p>
                <p className="text-12 text-muted-foreground">
                  Receive updates via email
                </p>
              </div>
              <Switch
                checked={emailNotify}
                onCheckedChange={(v) => {
                  setEmailNotify(v);
                  fireToast(
                    v
                      ? "Email notifications enabled"
                      : "Email notifications disabled",
                  );
                }}
                aria-label="Email notifications"
              />
            </div>
            <div className="flex items-center justify-between py-4">
              <div>
                <p className="text-14 font-medium text-foreground">
                  SMS notifications
                </p>
                <p className="text-12 text-muted-foreground">
                  Receive updates via SMS
                </p>
              </div>
              <Switch
                checked={smsNotify}
                onCheckedChange={(v) => {
                  setSmsNotify(v);
                  fireToast(
                    v
                      ? "SMS notifications enabled"
                      : "SMS notifications disabled",
                  );
                }}
                aria-label="SMS notifications"
              />
            </div>
            <div className="flex items-center justify-between py-4">
              <div>
                <p className="text-14 font-medium text-foreground">
                  Push notifications
                </p>
                <p className="text-12 text-muted-foreground">
                  Receive in-app alerts
                </p>
              </div>
              <Switch
                checked={pushNotify}
                onCheckedChange={(v) => {
                  setPushNotify(v);
                  fireToast(
                    v
                      ? "Push notifications enabled"
                      : "Push notifications disabled",
                  );
                }}
                aria-label="Push notifications"
              />
            </div>
          </div>
        </section>
      </main>

      <Toast toast={toast} />
    </div>
  );
}
