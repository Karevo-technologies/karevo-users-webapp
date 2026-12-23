import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage, timeAgo, type LegalVersion, type PreferencesView, type SessionView } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { proofStepError, useAccountProof, type AccountProof, type ProviderProof } from "../../lib/account-proof";
import { useLastValue } from "../../lib/animation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Activity01Icon,
  BellIcon,
  Key01Icon,
  SmartPhone01Icon,
  Clock01Icon,
  Shield01Icon,
  FileCheckIcon,
  CustomerSupportIcon,
  ReloadIcon,
  InformationCircleIcon,
  ChevronRightIcon,
  EyeIcon,
  EyeOffIcon,
  Alert01Icon,
  LaptopIcon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import TopBar from "../_components/topbar";
import { TourCard } from "./TourCard";
import { PageBody, Panel } from "../_components/kit";
import { Toast } from "../_components/Toast";
import { useToast } from "../_components/use-toast";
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

/* ---------------------------------------------------------------------- */
/* Fonts                                                                   */
/* ---------------------------------------------------------------------- */
const fontDisplay = {
  fontFamily: "'Space Grotesk', 'Inter', ui-sans-serif, system-ui, sans-serif",
};
const fontMono = {
  fontFamily: "ui-monospace, SFMono-Regular, 'JetBrains Mono', monospace",
};

type Device = { id: string; name: string; detail: string; lastActive: string; current: boolean };

function toDevice(s: SessionView): Device {
  return {
    id: s.id,
    name: s.deviceName,
    detail: [s.detail, s.location].filter(Boolean).join(" · "),
    lastActive: s.current ? "Active now" : timeAgo(s.lastActiveAt),
    current: s.current,
  };
}

/* ---------------------------------------------------------------------- */
/* Small building blocks                                                  */
/* ---------------------------------------------------------------------- */

function RowIcon({ icon, tone }: { icon: any; tone: string }) {
  const tones: Record<string, string> = {
    primary: "bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300",
    destructive: "bg-danger-soft text-danger",
    stone: "bg-muted text-ink-soft",
  };
  return (
    <div
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tones[tone]}`}
    >
      <HugeiconsIcon icon={icon} size={20} strokeWidth={1.75} />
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
    <Panel title={title} bodyClassName="">
      {children}
    </Panel>
  );
}

/* ---------------------------------------------------------------------- */
/* Row                                                                      */
/* ---------------------------------------------------------------------- */

function SettingsRow({
  row,
  isLast,
  children,
}: {
  row: any;
  isLast: boolean;
  children?: React.ReactNode;
}) {
  const isDestructive = row.type === "destructive";
  const isInteractive = row.type === "link" || row.type === "destructive";

  const body = (
    <div
      className={`flex items-center gap-4 py-3.5 ${!isLast ? "border-b border-cloud" : ""}`}
    >
      <RowIcon
        icon={row.icon}
        tone={isDestructive ? "destructive" : "stone"}
      />

      <div className="min-w-0 flex-1">
        <p className={`text-15 font-medium ${isDestructive ? "text-danger" : "text-ink"}`}>
          {row.title}
        </p>
        <p className="mt-0.5 text-13 text-ink-soft">
          {row.description}
        </p>
        {/* On a phone the value sits under the description: on the right it squeezed the text to a word per line. */}
        {row.value && (
          <p className="mt-1 text-13 font-medium text-ink tabular-nums sm:hidden">
            {row.value}
          </p>
        )}
        {children}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {row.type === "toggle" && row.control}
        {row.value && (
          <span className="hidden text-14 text-ink-soft tabular-nums sm:inline">
            {row.value}
          </span>
        )}
        {isInteractive && (
          <HugeiconsIcon
            icon={ChevronRightIcon}
            size={18}
            strokeWidth={1.75}
            className="text-ink-soft"
          />
        )}
      </div>
    </div>
  );

  if (isInteractive) {
    return (
      <button
        type="button"
        onClick={row.onClick}
        className="block w-full rounded-xl text-left transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {body}
      </button>
    );
  }

  return body;
}

/* ---------------------------------------------------------------------- */
/* Modals                                                                   */
/* ---------------------------------------------------------------------- */

type PinChange = { currentPin?: string; password?: string; googleCode?: string; appleIdToken?: string; newPin: string };

function PinModal({
  open,
  onOpenChange,
  onConfirm,
  passwordless,
  proof,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (body: PinChange) => Promise<void>;
  /** Made with Google or Apple, no password: a first PIN is confirmed there instead. */
  passwordless: boolean;
  proof: AccountProof;
}) {
  const [current, setCurrent] = useState("");
  const [firstPin, setFirstPin] = useState(false);
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPins, setShowPins] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setCurrent("");
      setNext("");
      setConfirm("");
      setError("");
      setShowPins(false);
      setPassword("");
      setSaving(false);
    }
  }, [open]);

  const withProvider = firstPin && passwordless;

  async function handleSubmit() {
    if (firstPin ? !withProvider && !password : current.length < 4) {
      return setError(firstPin ? "Enter your account password." : "Enter your current pin.");
    }
    if (next.length !== 4) return setError("Your new pin must be 4 digits.");
    if (next !== confirm) return setError("New pins don't match.");
    // Google's or Apple's popup has to open straight from the click, before any await.
    const body: Promise<PinChange> = withProvider
      ? proof.request().then((p: ProviderProof) => ({ ...p, newPin: next }))
      : Promise.resolve(firstPin ? { password, newPin: next } : { currentPin: current, newPin: next });
    setError("");
    setSaving(true);
    try {
      await onConfirm(await body);
    } catch (e) {
      setError(proofStepError(e) ?? "");
      if (withProvider) proof.done();
    } finally {
      setSaving(false);
    }
  }

  const type = showPins ? "text" : "password";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[380px]">
        <DialogHeader>
          <div className="mb-1 flex items-center gap-3">
            <RowIcon icon={Key01Icon} tone="primary" />
            <DialogTitle style={fontDisplay} className="text-18">
              Update pin
            </DialogTitle>
          </div>
          <DialogDescription className="text-left text-13">
            Choose a 4-digit pin you don't use anywhere else.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {withProvider ? (
            <p className="text-13 text-muted-foreground">{proof.name} will ask you to confirm it&apos;s you.</p>
          ) : firstPin ? (
            <div>
              <label className="mb-1.5 block text-12 font-medium text-muted-foreground">
                Account password
              </label>
              <Input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          ) : (
            <div>
              <label className="mb-1.5 block text-12 font-medium text-muted-foreground">
                Current pin
              </label>
              <Input
                type={type}
                inputMode="numeric"
                maxLength={4}
                value={current}
                onChange={(e) => setCurrent(e.target.value.replace(/\D/g, ""))}
                className="tracking-[0.3em]"
                style={fontMono}
              />
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setFirstPin((v) => !v);
              setError("");
            }}
            className="text-12 font-medium text-primary hover:underline"
          >
            {firstPin
              ? "I already have a pin"
              : passwordless
                ? `Haven't set a pin yet? Confirm with ${proof.name}`
                : "Haven't set a pin yet? Use your password"}
          </button>
          <div>
            <label className="mb-1.5 block text-12 font-medium text-muted-foreground">
              New pin
            </label>
            <Input
              type={type}
              inputMode="numeric"
              maxLength={4}
              value={next}
              onChange={(e) => setNext(e.target.value.replace(/\D/g, ""))}
              className="tracking-[0.3em]"
              style={fontMono}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-12 font-medium text-muted-foreground">
              Confirm new pin
            </label>
            <Input
              type={type}
              inputMode="numeric"
              maxLength={4}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value.replace(/\D/g, ""))}
              className="tracking-[0.3em]"
              style={fontMono}
            />
          </div>

          <button
            type="button"
            onClick={() => setShowPins((s) => !s)}
            className="flex items-center gap-1.5 text-12 text-muted-foreground hover:text-foreground"
          >
            {showPins ? (
              <HugeiconsIcon icon={EyeOffIcon} size={13} />
            ) : (
              <HugeiconsIcon icon={EyeIcon} size={13} />
            )}
            {showPins ? "Hide pins" : "Show pins"}
          </button>

          {error && (
            <p className="flex items-center gap-1.5 text-12 text-destructive">
              <HugeiconsIcon icon={Alert01Icon} size={13} />
              {error}
            </p>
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
            {saving ? "Saving…" : withProvider ? `Confirm with ${proof.name} and save` : "Save new pin"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeviceRow({
  device,
  onRequestRemove,
}: {
  device: Device;
  onRequestRemove: (device: Device) => void;
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      <RowIcon
        icon={
          // The API names phones "Chrome on Android", "Safari on iOS".
          /\b(android|ios|iphone|ipad)\b/i.test(device.name) ? SmartPhone01Icon : LaptopIcon
        }
        tone="stone"
      />
      <div className="min-w-0 flex-1">
        {/* The badge drops under a long name instead of breaking onto two lines. */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="min-w-0 truncate text-14 font-medium text-foreground">
            {device.name}
          </p>
          {device.current && (
            <span className="shrink-0 whitespace-nowrap rounded-full bg-success-soft px-2 py-0.5 text-11 font-semibold uppercase tracking-wide text-success">
              This device
            </span>
          )}
        </div>
        <p
          style={fontMono}
          className="mt-0.5 text-11 text-muted-foreground"
        >
          {device.detail} · {device.lastActive}
        </p>
      </div>
      {!device.current && (
        <button
          onClick={() => onRequestRemove(device)}
          className="shrink-0 rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Remove ${device.name}`}
        >
          <HugeiconsIcon icon={Cancel01Icon} size={15} />
        </button>
      )}
    </div>
  );
}

function DevicesModal({
  open,
  onOpenChange,
  devices,
  onRequestRemove,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  devices: Device[];
  onRequestRemove: (device: Device) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[380px]">
        <DialogHeader>
          <div className="mb-1 flex items-center gap-3">
            <RowIcon icon={SmartPhone01Icon} tone="primary" />
            <DialogTitle style={fontDisplay} className="text-18">
              Devices
            </DialogTitle>
          </div>
          <DialogDescription className="text-left text-13">
            Devices that have access to your K-ID account.
          </DialogDescription>
        </DialogHeader>

        <div className="divide-y divide-border">
          {devices.map((d) => (
            <DeviceRow
              key={d.id}
              device={d}
              onRequestRemove={onRequestRemove}
            />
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

function RemoveDeviceDialog({
  device,
  open,
  onOpenChange,
  onConfirm,
}: {
  device: Device | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (device: Device) => void;
}) {
  if (!device) return null;
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {device.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            That device will be signed out straight away. Signing back in there
            will need your email and password.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => onConfirm(device)}
            tone="danger"
          >
            Remove device
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ResetDeviceDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  const [confirmText, setConfirmText] = useState("");
  useEffect(() => {
    if (open) setConfirmText("");
  }, [open]);

  const canConfirm = confirmText.trim().toUpperCase() === "RESET";

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mb-1 flex items-center gap-3">
            <RowIcon icon={Alert01Icon} tone="destructive" />
            <AlertDialogTitle>Reset this device?</AlertDialogTitle>
          </div>
          <AlertDialogDescription>
            This signs you out and clears everything Karevo saved in this
            browser. Your account and records aren't affected: you can sign
            back in on any device.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="pb-1">
          <label className="mb-1.5 block text-12 font-medium text-muted-foreground">
            Type RESET to confirm
          </label>
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="RESET"
            style={fontMono}
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={!canConfirm}
            onClick={onConfirm}
            tone="danger"
          >
            Reset and sign out
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/* Legal content modals */

function PublishedText({ version }: { version: LegalVersion }) {
  return (
    <div className="space-y-3 text-13 leading-relaxed text-muted-foreground">
      <p className="text-12">
        Version {version.version}, published{" "}
        {new Date(version.publishedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
        {version.acceptedAt &&
          ` · you accepted it on ${new Date(version.acceptedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`}
      </p>
      <p className="whitespace-pre-wrap text-foreground">{version.body}</p>
    </div>
  );
}

function PrivacyPolicyModal({
  open,
  onOpenChange,
  published,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The version Karevo published, when there is one; else the text built into the app. */
  published?: LegalVersion;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <div className="mb-1 flex items-center gap-3">
            <RowIcon icon={Shield01Icon} tone="primary" />
            <DialogTitle style={fontDisplay} className="text-18">
              Privacy Policy
            </DialogTitle>
          </div>
        </DialogHeader>

        {published ? (
          <PublishedText version={published} />
        ) : (
        <div className="space-y-4 text-13 leading-relaxed text-muted-foreground">
          <p>
            <strong className="text-foreground">Information We Collect</strong>
            <br />
            We collect information you provide directly, including your name,
            National Identification Number (NIN), and health records. We also
            collect device information and usage data to improve our
            services.
          </p>
          <p>
            <strong className="text-foreground">How We Use Your Data</strong>
            <br />
            Your data is used solely for identity verification, authentication,
            and facilitating secure data sharing with authorized healthcare
            providers. We never sell your personal information.
          </p>
          <p>
            <strong className="text-foreground">Data Sharing</strong>
            <br />
            We only share your data with organizations you explicitly consent
            to. You can revoke access at any time through your consent
            management dashboard.
          </p>
          <p>
            <strong className="text-foreground">Data Retention</strong>
            <br />
            We retain your data for as long as your account is active. You may
            request deletion of your data at any time by contacting our support
            team.
          </p>
          <p>
            <strong className="text-foreground">Security</strong>
            <br />
            We implement industry-standard encryption and security measures to
            protect your data. This includes end-to-end encryption for all data
            in transit and at rest.
          </p>
          <p>
            <strong className="text-foreground">Your Rights</strong>
            <br />
            You have the right to access, correct, or delete your personal data.
            You may also export your data in a portable format at any time.
          </p>
        </div>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-border"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TermsOfServiceModal({
  open,
  onOpenChange,
  published,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  published?: LegalVersion;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <div className="mb-1 flex items-center gap-3">
            <RowIcon icon={FileCheckIcon} tone="primary" />
            <DialogTitle style={fontDisplay} className="text-18">
              Terms of Service
            </DialogTitle>
          </div>
        </DialogHeader>

        {published ? (
          <PublishedText version={published} />
        ) : (
        <div className="space-y-4 text-13 leading-relaxed text-muted-foreground">
          <p>
            <strong className="text-foreground">Acceptance of Terms</strong>
            <br />
            By using K-ID, you agree to these terms. If you do not agree, do not
            use the service.
          </p>
          <p>
            <strong className="text-foreground">
              Account Responsibilities
            </strong>
            <br />
            You are responsible for maintaining the confidentiality of your
            credentials, including your PIN. Notify us immediately of any
            unauthorized use.
          </p>
          <p>
            <strong className="text-foreground">Acceptable Use</strong>
            <br />
            You agree to use K-ID only for lawful purposes and in accordance
            with applicable regulations. You may not use the service for any
            fraudulent or malicious activity.
          </p>
          <p>
            <strong className="text-foreground">Service Availability</strong>
            <br />
            We strive to maintain high availability but do not guarantee
            uninterrupted service. We reserve the right to suspend or terminate
            access for violations of these terms.
          </p>
          <p>
            <strong className="text-foreground">Limitation of Liability</strong>
            <br />
            K-ID shall not be liable for any indirect, incidental, or
            consequential damages arising from your use of the service.
          </p>
          <p>
            <strong className="text-foreground">Changes to Terms</strong>
            <br />
            We may update these terms from time to time. Continued use of K-ID
            after changes constitutes acceptance of the new terms.
          </p>
        </div>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-border"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------------------------------------------------------------- */
/* Page                                                                     */
/* ---------------------------------------------------------------------- */

export default function SettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { logout, user } = useAuth();
  const proof = useAccountProof();
  const sessions = useQuery({
    queryKey: ["sessions"],
    queryFn: () => api<SessionView[]>("/me/sessions"),
  });
  const prefs = useQuery({
    queryKey: ["preferences"],
    queryFn: () => api<PreferencesView>("/me/preferences"),
  });
  const devices = (sessions.data ?? []).map(toDevice);
  const autoSignOutMinutes = prefs.data?.autoSignOutMinutes ?? 0;
  const autoSignOut = autoSignOutMinutes > 0;

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [devicesModalOpen, setDevicesModalOpen] = useState(false);
  // Sign-in alerts (email and push) link to ?devices=1, which opens the device list; closing it drops the flag.
  const [searchParams, setSearchParams] = useSearchParams();
  const devicesFromLink = searchParams.get("devices") === "1";
  const devicesOpen = devicesModalOpen || devicesFromLink;
  function setDevicesOpen(open: boolean) {
    setDevicesModalOpen(open);
    if (!open && devicesFromLink) {
      const next = new URLSearchParams(searchParams);
      next.delete("devices");
      setSearchParams(next, { replace: true });
    }
  }
  const [removeDeviceTarget, setRemoveDeviceTarget] = useState<Device | null>(null);
  const removeDeviceShown = useLastValue(removeDeviceTarget); // kept while the dialog animates closed
  const [resetDeviceOpen, setResetDeviceOpen] = useState(false);

  // Legal modals: the published versions, when Karevo has published any.
  const legal = useQuery({ queryKey: ["legal"], queryFn: () => api<LegalVersion[]>("/legal"), staleTime: 5 * 60_000 });
  const [privacyPolicyOpen, setPrivacyPolicyOpen] = useState(false);
  const [termsOfServiceOpen, setTermsOfServiceOpen] = useState(false);

  const { toast, fireToast } = useToast();

  const removeSession = useMutation({
    mutationFn: (device: Device) => api(`/me/sessions/${device.id}`, { method: "DELETE" }),
    onSuccess: (_d, device) => {
      fireToast(`Signed out ${device.name}`);
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: (e) => fireToast(errorMessage(e), "negative"),
  });

  function handleRemoveDevice(device: Device) {
    setRemoveDeviceTarget(null);
    removeSession.mutate(device);
  }

  async function handlePinUpdated(body: PinChange) {
    await api("/me/pin", { method: "PUT", body });
    setPinModalOpen(false);
    fireToast("Pin updated");
  }

  async function handleResetDevice() {
    setResetDeviceOpen(false);
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      /* storage may be blocked */
    }
    queryClient.clear();
    await logout();
    navigate("/login", { replace: true });
  }

  const accountRows = [
    {
      type: "link",
      icon: Activity01Icon,
      title: "Security & activity",
      description: "Your integrity score and recent account activity",
      onClick: () => navigate("/dashboard/security"),
    },
    {
      type: "link",
      icon: BellIcon,
      title: "Notifications",
      description: "Manage alerts and verification updates",
      onClick: () => navigate("/dashboard/settings/notifications"),
    },
    {
      type: "link",
      icon: CustomerSupportIcon,
      title: "Help & support",
      description: "Ask the Karevo team for help",
      onClick: () => navigate("/dashboard/settings/support"),
    },
  ];

  const securityRows = [
    {
      type: "static",
      icon: Clock01Icon,
      title: "Auto sign-out",
      description: "Automatically sign out after inactivity",
      value: prefs.data ? (autoSignOut ? `${autoSignOutMinutes} min` : "Off") : "…",
    },
    {
      type: "link",
      icon: SmartPhone01Icon,
      title: "Devices",
      description: "Manage devices that have access to your account",
      value: sessions.data
        ? `${devices.filter((d) => !d.current).length} other device${devices.filter((d) => !d.current).length !== 1 ? "s" : ""}`
        : "…",
      onClick: () => setDevicesModalOpen(true),
    },
    {
      type: "link",
      icon: Key01Icon,
      title: "PIN",
      description: "Update your 4-digit security pin",
      onClick: () => setPinModalOpen(true),
    },
  ];

  const privacyRows = [
    {
      type: "link",
      icon: Shield01Icon,
      title: "Privacy Policy",
      description: "Review how your data is handled",
      onClick: () => setPrivacyPolicyOpen(true),
    },
    {
      type: "link",
      icon: FileCheckIcon,
      title: "Terms of Service",
      description: "Read the terms governing your use of K-ID",
      onClick: () => setTermsOfServiceOpen(true),
    },
    {
      type: "static",
      icon: InformationCircleIcon,
      title: "Licenses",
      description: "Open source licenses and attributions",
      value: "v1.0.0",
    },
  ];

  const destructiveRows = [
    {
      type: "destructive",
      icon: ReloadIcon,
      title: "Reset this device",
      description: "Remove all local data from this device",
      onClick: () => setResetDeviceOpen(true),
    },
  ];

  return (
    <div>
      <TopBar
        title="Settings"
        subtitle="Manage your account, security, and preferences"
      />

      <PageBody className="max-w-3xl">
        <TourCard />

        <SectionCard title="Account">
          {accountRows.map((row, i) => (
            <SettingsRow
              key={row.title}
              row={row}
              isLast={i === accountRows.length - 1}
            />
          ))}
        </SectionCard>

        <SectionCard title="Security">
          {securityRows.map((row, i) => (
            <SettingsRow
              key={row.title}
              row={row}
              isLast={i === securityRows.length - 1}
            />
          ))}
        </SectionCard>

        <SectionCard title="Privacy">
          {privacyRows.map((row, i) => (
            <SettingsRow
              key={row.title}
              row={row}
              isLast={i === privacyRows.length - 1}
            />
          ))}
        </SectionCard>

        <SectionCard title="Danger zone">
          {destructiveRows.map((row, i) => (
            <SettingsRow
              key={row.title}
              row={row}
              isLast={i === destructiveRows.length - 1}
            />
          ))}
        </SectionCard>
      </PageBody>

      <PinModal
        open={pinModalOpen}
        onOpenChange={setPinModalOpen}
        onConfirm={handlePinUpdated}
        passwordless={user?.hasPassword === false}
        proof={proof}
      />
      <DevicesModal
        open={devicesOpen}
        onOpenChange={setDevicesOpen}
        devices={devices}
        onRequestRemove={setRemoveDeviceTarget}
      />
      <RemoveDeviceDialog
        device={removeDeviceShown}
        open={!!removeDeviceTarget}
        onOpenChange={(o) => !o && setRemoveDeviceTarget(null)}
        onConfirm={handleRemoveDevice}
      />
      <ResetDeviceDialog
        open={resetDeviceOpen}
        onOpenChange={setResetDeviceOpen}
        onConfirm={handleResetDevice}
      />
      <PrivacyPolicyModal
        open={privacyPolicyOpen}
        onOpenChange={setPrivacyPolicyOpen}
        published={legal.data?.find((v) => v.document === "privacy")}
      />
      <TermsOfServiceModal
        open={termsOfServiceOpen}
        onOpenChange={setTermsOfServiceOpen}
        published={legal.data?.find((v) => v.document === "terms")}
      />

      <Toast toast={toast} />
    </div>
  );
}
