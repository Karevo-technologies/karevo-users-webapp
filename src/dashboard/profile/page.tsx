import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage, timeAgo, type PreferencesView, type SessionView } from "../../lib/api";
import { useNavigate } from "react-router-dom";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Sun01Icon,
  MoonIcon,
  ComputerIcon,
  SparklesIcon,
  Key01Icon,
  LaptopIcon,
  UserRemove01Icon,
  EyeIcon,
  EyeOffIcon,
  ChevronRightIcon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { AvatarPicker, UserAvatar } from "../_components/UserAvatar";
import { useAuth } from "../../context/AuthContext";
import { getThemeMode, setThemeMode, type ThemeMode } from "../../lib/theme";
import { useTour } from "../_components/DashboardTour";
import { googleStepError, useGoogleCode } from "../../lib/google";
import { Toast } from "../_components/Toast";
import { useToast } from "../_components/use-toast";
import { BackButton, PageBody, Panel, Segmented, StatusBadge, SwitchRow } from "../_components/kit";

const fontDisplay = {
  fontFamily: "'Space Grotesk', 'Inter', ui-sans-serif, system-ui, sans-serif",
};
const fontMono = {
  fontFamily: "ui-monospace, SFMono-Regular, 'JetBrains Mono', monospace",
};

function RowIcon({ icon, tone }: { icon: IconSvgElement; tone: string }) {
  const tones: Record<string, string> = {
    primary: "bg-muted text-ink-soft",
    destructive: "bg-danger-soft text-danger",
  };
  return (
    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tones[tone]}`}>
      <HugeiconsIcon icon={icon} size={20} strokeWidth={1.75} />
    </div>
  );
}

/** Tappable settings row: icon, title over description, chevron. */
function LinkRow({
  icon,
  title,
  description,
  onClick,
  destructive,
}: {
  icon: IconSvgElement;
  title: string;
  description: string;
  onClick: () => void;
  destructive?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-4 py-3.5 text-left transition-opacity hover:opacity-80">
      <RowIcon icon={icon} tone={destructive ? "destructive" : "primary"} />
      <span className="min-w-0 flex-1">
        <span className={`block text-15 font-medium ${destructive ? "text-danger" : "text-ink"}`}>{title}</span>
        <span className="block text-13 text-ink-soft">{description}</span>
      </span>
      <HugeiconsIcon icon={ChevronRightIcon} size={18} strokeWidth={1.75} className="shrink-0 text-ink-soft" />
    </button>
  );
}

const appearanceOptions: { value: ThemeMode; label: React.ReactNode }[] = [
  { value: "light", label: <><HugeiconsIcon icon={Sun01Icon} size={16} strokeWidth={1.75} />Light</> },
  { value: "dark", label: <><HugeiconsIcon icon={MoonIcon} size={16} strokeWidth={1.75} />Dark</> },
  { value: "system", label: <><HugeiconsIcon icon={ComputerIcon} size={16} strokeWidth={1.75} />System</> },
];

const CHANNELS: { key: "notifyEmail" | "notifySms" | "notifyPush"; title: string; description: string }[] = [
  { key: "notifyEmail", title: "Email", description: "Access requests and sign-in alerts" },
  { key: "notifySms", title: "SMS", description: "Urgent things, like a new sign-in" },
  { key: "notifyPush", title: "Push", description: "Alerts on this device" },
];

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout, markPasswordSet } = useAuth();
  const { start } = useTour();
  const queryClient = useQueryClient();
  // Made with Google and no password yet: sensitive changes are confirmed with Google instead.
  const passwordless = user?.hasPassword === false;
  const google = useGoogleCode();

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

  // Appearance
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => getThemeMode());

  // Security
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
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
    if (!passwordless && !deactivatePassword) return setDeactivateError("Enter your password to confirm.");
    // Google's popup has to open straight from the click, before any await.
    const proof = passwordless ? google.requestCode().then((googleCode) => ({ googleCode })) : Promise.resolve({ password: deactivatePassword });
    setDeactivating(true);
    setDeactivateError("");
    try {
      await api("/me/deactivate", { method: "POST", body: await proof });
      setDeactivateOpen(false);
      queryClient.clear();
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setDeactivateError(googleStepError(err) ?? "");
    } finally {
      setDeactivating(false);
    }
  }

  return (
    <div>
      <TopBar title="Profile" subtitle="Your account and preferences" />

      <PageBody className="max-w-2xl">
        <BackButton onClick={() => navigate("/dashboard/home")} label="Back to home" />

        {/* Hero: who this account belongs to */}
        <section className="flex flex-col items-center text-center">
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            aria-label="Change your picture"
            className="group relative rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <UserAvatar className="h-24 w-24 text-[32px] transition-transform group-active:scale-95" />
            <span className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-paper bg-brand-600 text-white shadow-sm transition-colors group-hover:bg-brand-700 dark:bg-brand-500">
              <HugeiconsIcon icon={PencilEdit02Icon} size={16} strokeWidth={2} />
            </span>
          </button>
          <h1 className="kv-display mt-4 text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-32">
            {user?.name ?? "Your profile"}
          </h1>
          {user?.email && <p className="mt-1 text-15 text-ink-soft">{user.email}</p>}
          {user?.karevoId && (
            <div className="mt-3 flex items-center gap-2">
              <StatusBadge tone="brand">Karevo ID</StatusBadge>
              <span className="kv-mono text-14 font-medium text-ink">{user.karevoId}</span>
            </div>
          )}
        </section>

        <Panel title="Notifications" bodyClassName="divide-y divide-cloud">
          {CHANNELS.map((c) => (
            <SwitchRow
              key={c.key}
              title={c.title}
              description={c.description}
              checked={prefs.data?.[c.key] ?? false}
              disabled={!prefs.data || savePrefs.isPending}
              onCheckedChange={(v) => {
                savePrefs.mutate({ [c.key]: v });
                fireToast(`${c.title} notifications ${v ? "on" : "off"}`);
              }}
            />
          ))}
        </Panel>

        <Panel title="Appearance" bodyClassName="pb-4 pt-3">
          <Segmented
            value={themeMode}
            onChange={handleAppearanceChange}
            options={appearanceOptions}
            className="w-full [&>button]:flex-1 [&>button]:justify-center"
          />
        </Panel>

        <Panel title="Security">
          <LinkRow
            icon={Key01Icon}
            title="Password"
            description={passwordless ? "You sign in with Google. Add a password to sign in with your email too" : "Change the password you sign in with"}
            onClick={() => setPasswordOpen(true)}
          />
          <LinkRow icon={LaptopIcon} title="Signed-in devices" description="See where you're signed in, and sign out others" onClick={() => setSessionsOpen(true)} />
          <LinkRow icon={SparklesIcon} title="Product tour" description="A quick walkthrough of the app" onClick={start} />
        </Panel>

        <Panel>
          <LinkRow
            icon={UserRemove01Icon}
            title="Deactivate account"
            description="Sign out everywhere and hide your profile from clinics"
            onClick={() => setDeactivateOpen(true)}
            destructive
          />
        </Panel>
      </PageBody>

      {/* Change password modal */}
      {pickerOpen && (
        <AvatarPicker open onOpenChange={setPickerOpen} onSaved={() => fireToast("Picture updated")} />
      )}
      <PasswordModal
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
        passwordless={passwordless}
        requestGoogleCode={google.requestCode}
        onConfirm={async (proof, newPassword) => {
          await api("/me/password", { method: "PUT", body: { ...proof, newPassword } });
          // Saved. Nothing below can fail, so the dialog never shows an error for a password that was set.
          if (passwordless) markPasswordSet();
          setPasswordOpen(false);
          fireToast(
            passwordless
              ? "Password set. You can now sign in with your email too. Other devices were signed out."
              : "Password changed. Other devices were signed out.",
          );
          queryClient.invalidateQueries({ queryKey: ["sessions"] });
        }}
      />

      {/* Active sessions modal */}
      <SessionsModal
        open={sessionsOpen}
        onOpenChange={setSessionsOpen}
        onSignedOut={(name) => fireToast(`Signed out ${name}`)}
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
          <div className="space-y-1.5 pt-2">
            {passwordless ? (
              <p className="text-13 text-ink-soft">Google will ask you to confirm it&apos;s you.</p>
            ) : (
              <>
                <label className="block text-13 text-ink-soft">
                  Enter your password to confirm
                </label>
                <Input
                  type="password"
                  autoComplete="current-password"
                  value={deactivatePassword}
                  onChange={(e) => setDeactivatePassword(e.target.value)}
                  aria-invalid={!!deactivateError}
                />
              </>
            )}
            {deactivateError && <p className="text-13 text-danger">{deactivateError}</p>}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my account</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeactivate}
              disabled={deactivating}
              className="bg-danger-soft text-danger hover:bg-danger/15 dark:bg-danger-soft"
            >
              {deactivating ? "Deactivating…" : passwordless ? "Confirm with Google and deactivate" : "Deactivate account"}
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
  passwordless,
  requestGoogleCode,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** `proof`: the current password, or for an account made with Google, a fresh Google sign-in code. */
  onConfirm: (proof: { currentPassword: string } | { googleCode: string }, newPassword: string) => Promise<void>;
  passwordless: boolean;
  requestGoogleCode: () => Promise<string>;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    if (!passwordless && !current) return setError("Enter your current password.");
    if (next.length < 8) return setError("New password must be at least 8 characters.");
    if (next !== confirm) return setError("Passwords don't match.");
    // Google's popup has to open straight from the click, before any await.
    const proof = passwordless
      ? requestGoogleCode().then((googleCode) => ({ googleCode }))
      : Promise.resolve({ currentPassword: current });
    setError("");
    setSaving(true);
    try {
      await onConfirm(await proof, next);
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (e) {
      setError(googleStepError(e) ?? "");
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
              {passwordless ? "Set a password" : "Change password"}
            </DialogTitle>
          </div>
          <DialogDescription className="text-left text-13">
            {passwordless
              ? "You sign in with Google. Add a password to sign in with your email too. Google will ask you to confirm it's you."
              : "Choose a strong password you don't use anywhere else."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {!passwordless && (
            <div>
              <label className="mb-1.5 block text-12 font-medium text-muted-foreground">
                Current password
              </label>
              <Input
                type={type}
                autoComplete="current-password"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                placeholder="••••••••"
              />
            </div>
          )}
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
            {saving ? "Saving…" : passwordless ? "Confirm with Google and save" : "Save new password"}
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
                    <span className="rounded-full bg-success-soft px-2 py-0.5 text-11 font-semibold uppercase tracking-wide text-success">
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
                  className="shrink-0 rounded-full bg-muted px-3.5 py-1.5 text-13 font-semibold text-brand-700 hover:bg-cloud dark:text-brand-300"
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

