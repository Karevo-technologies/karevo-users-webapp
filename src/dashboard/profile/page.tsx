import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage, timeAgo, type PreferencesView, type SessionView } from "../../lib/api";
import { useNavigate } from "react-router-dom";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  BellIcon,
  Sun01Icon,
  MoonIcon,
  ComputerIcon,
  SparklesIcon,
  Key01Icon,
  LaptopIcon,
  UserRemove01Icon,
  EyeIcon,
  EyeOffIcon,
  ArrowLeft01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import TopBar from "../_components/topbar";
import { useAuth } from "../../context/AuthContext";
import { getThemeMode, setThemeMode, type ThemeMode } from "../../lib/theme";
import { useTour } from "../_components/DashboardTour";
import { Toast } from "../_components/Toast";
import { useToast } from "../_components/use-toast";

const fontDisplay = {
  fontFamily: "'Space Grotesk', 'Inter', ui-sans-serif, system-ui, sans-serif",
};
const fontMono = {
  fontFamily: "ui-monospace, SFMono-Regular, 'JetBrains Mono', monospace",
};

function RowIcon({ icon, tone }: { icon: IconSvgElement; tone: string }) {
  const tones: Record<string, string> = {
    primary: "bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-300",
    destructive: "bg-muted text-muted-foreground",
  };
  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}
    >
      <HugeiconsIcon icon={icon} size={18} strokeWidth={1.75} />
    </div>
  );
}

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="border-b border-border px-5 py-4">
        <h2
          style={fontDisplay}
          className="text-15 font-semibold text-foreground"
        >
          {title}
        </h2>
      </div>
      <div className="divide-y divide-border px-5">{children}</div>
    </section>
  );
}

const appearanceOptions: {
  value: ThemeMode;
  label: string;
  icon: IconSvgElement;
}[] = [
  { value: "light", label: "Light", icon: Sun01Icon },
  { value: "dark", label: "Dark", icon: MoonIcon },
  { value: "system", label: "System", icon: ComputerIcon },
];

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { start } = useTour();
  const queryClient = useQueryClient();

  // Notification settings (saved to the account)
  const prefs = useQuery({
    queryKey: ["preferences"],
    queryFn: () => api<PreferencesView>("/me/preferences"),
  });
  const savePrefs = useMutation({
    mutationFn: (patch: Partial<PreferencesView>) =>
      api<PreferencesView>("/me/preferences", { method: "PATCH", body: patch }),
    onSuccess: (data) => queryClient.setQueryData(["preferences"], data),
    onError: (e) => fireToast(errorMessage(e), "negative"),
  });
  const emailNotify = prefs.data?.notifyEmail ?? false;
  const smsNotify = prefs.data?.notifySms ?? false;
  const pushNotify = prefs.data?.notifyPush ?? false;
  const setEmailNotify = (v: boolean) => savePrefs.mutate({ notifyEmail: v });
  const setSmsNotify = (v: boolean) => savePrefs.mutate({ notifySms: v });
  const setPushNotify = (v: boolean) => savePrefs.mutate({ notifyPush: v });

  // Appearance
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() =>
    getThemeMode(),
  );

  // Security
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivatePassword, setDeactivatePassword] = useState("");
  const [deactivateError, setDeactivateError] = useState("");
  const [deactivating, setDeactivating] = useState(false);

  const { toast, fireToast } = useToast();

  function handleAppearanceChange(value: ThemeMode) {
    setThemeModeState(value);
    setThemeMode(value);
    fireToast(`Appearance set to ${value}`);
  }

  async function handleDeactivate(e: { preventDefault: () => void }) {
    e.preventDefault(); // keep the dialog open until the request finishes
    if (!deactivatePassword) return setDeactivateError("Enter your password to confirm.");
    setDeactivating(true);
    setDeactivateError("");
    try {
      await api("/me/deactivate", { method: "POST", body: { password: deactivatePassword } });
      setDeactivateOpen(false);
      queryClient.clear();
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setDeactivateError(errorMessage(err));
    } finally {
      setDeactivating(false);
    }
  }

  const initial = user?.name?.charAt(0).toUpperCase() ?? "U";

  return (
    <div className="min-h-screen bg-background">
      <TopBar title="Profile" subtitle="Manage your account and preferences" />

      <main className="mx-auto max-w-3xl space-y-5 px-5 py-6">
        <button
          onClick={() => navigate("/dashboard/home")}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
          <span className="text-13">Back to Home</span>
        </button>

        {/* Header */}
        <section className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-600 text-lg font-semibold text-white">
            {initial}
          </div>
          <div className="min-w-0">
            <h2
              style={fontDisplay}
              className="truncate text-17 font-semibold text-foreground"
            >
              {user?.name ?? "User"}
            </h2>
            <p className="truncate text-13 text-muted-foreground">
              {user?.email ?? ""}
            </p>
          </div>
        </section>

        {/* Notification settings */}
        <SectionCard title="Notifications">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <RowIcon icon={BellIcon} tone="primary" />
              <div>
                <p className="text-14 font-medium text-foreground">
                  Email notifications
                </p>
                <p className="text-12 text-muted-foreground">
                  Receive updates via email
                </p>
              </div>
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
            <div className="flex items-center gap-3">
              <RowIcon icon={BellIcon} tone="primary" />
              <div>
                <p className="text-14 font-medium text-foreground">
                  SMS notifications
                </p>
                <p className="text-12 text-muted-foreground">
                  Receive updates via SMS
                </p>
              </div>
            </div>
            <Switch
              checked={smsNotify}
              onCheckedChange={(v) => {
                setSmsNotify(v);
                fireToast(
                  v ? "SMS notifications enabled" : "SMS notifications disabled",
                );
              }}
              aria-label="SMS notifications"
            />
          </div>
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <RowIcon icon={BellIcon} tone="primary" />
              <div>
                <p className="text-14 font-medium text-foreground">
                  Push notifications
                </p>
                <p className="text-12 text-muted-foreground">
                  Receive in-app alerts
                </p>
              </div>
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
        </SectionCard>

        {/* Appearance */}
        <SectionCard title="Appearance">
          <div className="py-4">
            <div className="grid grid-cols-3 gap-3">
              {appearanceOptions.map((opt) => {
                const active = themeMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleAppearanceChange(opt.value)}
                    className={`flex flex-col items-center gap-2 rounded-xl border p-4 transition-colors ${
                      active
                        ? "border-brand-600 bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300"
                        : "border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <HugeiconsIcon icon={opt.icon} size={18} strokeWidth={1.75} />
                    <span className="text-13 font-medium">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </SectionCard>

        {/* Product tour */}
        <SectionCard title="Getting started">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <RowIcon icon={SparklesIcon} tone="primary" />
              <div>
                <p className="text-14 font-medium text-foreground">
                  Product tour
                </p>
                <p className="text-12 text-muted-foreground">
                  Take a guided tour around the app
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={start}>
              Start tour
            </Button>
          </div>
        </SectionCard>

        {/* Security */}
        <SectionCard title="Security">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <RowIcon icon={Key01Icon} tone="primary" />
              <div>
                <p className="text-14 font-medium text-foreground">
                  Password
                </p>
                <p className="text-12 text-muted-foreground">
                  Change your account password
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPasswordOpen(true)}
            >
              Change password
            </Button>
          </div>
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <RowIcon icon={LaptopIcon} tone="primary" />
              <div>
                <p className="text-14 font-medium text-foreground">
                  Active sessions
                </p>
                <p className="text-12 text-muted-foreground">
                  View devices signed in to your account
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSessionsOpen(true)}
            >
              View sessions
            </Button>
          </div>
        </SectionCard>

        {/* Danger zone */}
        <SectionCard title="Danger zone">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <RowIcon icon={UserRemove01Icon} tone="destructive" />
              <div>
                <p className="text-14 font-medium text-foreground">
                  Deactivate account
                </p>
                <p className="text-12 text-muted-foreground">
                  Temporarily disable your account
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeactivateOpen(true)}
              className="border-border text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              Deactivate
            </Button>
          </div>
        </SectionCard>
      </main>

      {/* Change password modal */}
      <PasswordModal
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
        onConfirm={async (currentPassword, newPassword) => {
          await api("/me/password", { method: "PUT", body: { currentPassword, newPassword } });
          setPasswordOpen(false);
          fireToast("Password changed. Other devices were signed out.");
          queryClient.invalidateQueries({ queryKey: ["sessions"] });
        }}
      />

      {/* Active sessions modal */}
      <SessionsModal
        open={sessionsOpen}
        onOpenChange={setSessionsOpen}
        onSignedOut={(name) => fireToast(`Signed out ${name}`, "negative")}
      />

      {/* Deactivate account dialog */}
      <AlertDialog
        open={deactivateOpen}
        onOpenChange={(o) => {
          setDeactivateOpen(o);
          setDeactivatePassword("");
          setDeactivateError("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate your account?</AlertDialogTitle>
            <AlertDialogDescription>
              You'll be signed out everywhere and clinics won't be able to find
              you. Your records are kept. Contact Karevo support to reactivate.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5">
            <label className="block text-12 font-medium text-muted-foreground">
              Enter your password to confirm
            </label>
            <Input
              type="password"
              autoComplete="current-password"
              value={deactivatePassword}
              onChange={(e) => setDeactivatePassword(e.target.value)}
            />
            {deactivateError && <p className="text-12 text-destructive">{deactivateError}</p>}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeactivate}
              disabled={deactivating}
              className="bg-muted text-foreground hover:bg-muted/70"
            >
              {deactivating ? "Deactivating…" : "Deactivate account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Toast toast={toast} />
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Password modal                                                          */
/* ---------------------------------------------------------------------- */
function PasswordModal({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (currentPassword: string, newPassword: string) => Promise<void>;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    if (!current) return setError("Enter your current password.");
    if (next.length < 8) return setError("New password must be at least 8 characters.");
    if (next !== confirm) return setError("Passwords don't match.");
    setError("");
    setSaving(true);
    try {
      await onConfirm(current, next);
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const type = show ? "text" : "password";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[380px]">
        <DialogHeader>
          <div className="mb-1 flex items-center gap-3">
            <RowIcon icon={Key01Icon} tone="primary" />
            <DialogTitle style={fontDisplay} className="text-18">
              Change password
            </DialogTitle>
          </div>
          <DialogDescription className="text-left text-13">
            Choose a strong password you don't use anywhere else.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div>
            <label className="mb-1.5 block text-12 font-medium text-muted-foreground">
              Current password
            </label>
            <Input
              type={type}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-12 font-medium text-muted-foreground">
              New password
            </label>
            <Input
              type={type}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-12 font-medium text-muted-foreground">
              Confirm new password
            </label>
            <Input
              type={type}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="flex items-center gap-1.5 text-12 text-muted-foreground hover:text-foreground"
          >
            {show ? (
              <HugeiconsIcon icon={EyeOffIcon} size={13} />
            ) : (
              <HugeiconsIcon icon={EyeIcon} size={13} />
            )}
            {show ? "Hide passwords" : "Show passwords"}
          </button>
          {error && (
            <p className="text-12 text-destructive">{error}</p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-border"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={saving}
            className="bg-brand-600 hover:bg-brand-700"
          >
            {saving ? "Saving…" : "Save new password"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------------------------------------------------------------- */
/* Active sessions modal                                                   */
/* ---------------------------------------------------------------------- */
type Session = {
  id: string;
  name: string;
  detail: string;
  lastActive: string;
  current: boolean;
};


function SessionsModal({
  open,
  onOpenChange,
  onSignedOut,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSignedOut: (name: string) => void;
}) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["sessions"],
    queryFn: () => api<SessionView[]>("/me/sessions"),
    enabled: open,
  });
  const sessions: Session[] = (query.data ?? []).map((s) => ({
    id: s.id,
    name: s.deviceName,
    detail: [s.detail, s.location].filter(Boolean).join(" · "),
    lastActive: s.current ? "Active now" : timeAgo(s.lastActiveAt),
    current: s.current,
  }));
  const [error, setError] = useState("");

  async function signOut(id: string, name: string) {
    setError("");
    try {
      await api(`/me/sessions/${id}`, { method: "DELETE" });
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      onSignedOut(name);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[380px]">
        <DialogHeader>
          <div className="mb-1 flex items-center gap-3">
            <RowIcon icon={LaptopIcon} tone="primary" />
            <DialogTitle style={fontDisplay} className="text-18">
              Active sessions
            </DialogTitle>
          </div>
          <DialogDescription className="text-left text-13">
            Devices currently signed in to your account.
          </DialogDescription>
        </DialogHeader>

        {query.isLoading && <p className="py-3 text-13 text-muted-foreground">Loading…</p>}
        {error && <p className="text-12 text-destructive">{error}</p>}
        <div className="divide-y divide-border">
          {sessions.map((s) => (
            <div key={s.id} className="flex items-center gap-3 py-3">
              <RowIcon icon={LaptopIcon} tone="primary" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-14 font-medium text-foreground">
                    {s.name}
                  </p>
                  {s.current && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-10 font-medium text-primary">
                      This device
                    </span>
                  )}
                </div>
                <p
                  style={fontMono}
                  className="mt-0.5 text-11 text-muted-foreground"
                >
                  {s.detail} · {s.lastActive}
                </p>
              </div>
              {!s.current && (
                <button
                  onClick={() => signOut(s.id, s.name)}
                  className="shrink-0 rounded-lg px-2.5 py-1.5 text-12 font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  Sign out
                </button>
              )}
            </div>
          ))}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full border-border sm:w-auto"
          >
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

