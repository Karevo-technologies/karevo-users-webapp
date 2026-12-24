import { useNavigate } from "react-router-dom";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  BellIcon,
  ChevronRightIcon,
  Logout03Icon,
  News01Icon,
  Rocket01Icon,
  Setting07Icon,
  Shield01Icon,
  UserCircleIcon,
  WifiDisconnected01Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "../../context/AuthContext";
import { useTour } from "./DashboardTour";
import { StatusBadge } from "./kit";
import { UserAvatar } from "./UserAvatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../components/ui/dialog";

type Item = { label: string; description: string; icon: IconSvgElement; href: string };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: "Discover",
    items: [{ label: "Feed", description: "Karevo news and health stories", icon: News01Icon, href: "/dashboard/feed" }],
  },
  {
    title: "Account",
    items: [
      { label: "Profile", description: "Name, password and appearance", icon: UserCircleIcon, href: "/dashboard/profile" },
      { label: "Security", description: "Protection score and activity", icon: Shield01Icon, href: "/dashboard/security" },
      { label: "Settings", description: "PIN, devices and privacy", icon: Setting07Icon, href: "/dashboard/settings" },
    ],
  },
  {
    title: "Preferences",
    items: [
      { label: "Notifications", description: "Email and push", icon: BellIcon, href: "/dashboard/settings/notifications" },
      { label: "Offline sharing", description: "Share when there's no signal", icon: WifiDisconnected01Icon, href: "/dashboard/settings/offline-sharing" },
    ],
  },
];

/**
 * Bottom sheet behind the mobile "More" tab, on the shared modal: drag it
 * down, tap outside, press Escape or the close button to dismiss it.
 */
export function MoreDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { start: startTour } = useTour();

  function go(href: string) {
    onClose();
    navigate(href);
  }

  async function signOut() {
    onClose();
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent sheet="always" aria-describedby={undefined} className="!bg-paper !px-4 sm:max-w-md">
        <DialogHeader className="px-2">
          <DialogTitle>More</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          {/* Who's signed in */}
          <button
            type="button"
            data-autofocus
            onClick={() => go("/dashboard/profile")}
            className="flex w-full items-center gap-4 rounded-[24px] bg-card p-4 text-left shadow-[0_4px_16px_-8px_rgba(21,18,43,0.15)] outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <UserAvatar className="h-12 w-12 text-16" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-16 font-semibold text-ink">{user?.name ?? "Your account"}</span>
              <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                <StatusBadge tone="brand">Karevo ID</StatusBadge>
                <span className="kv-mono truncate text-13 text-ink-soft">{user?.karevoId ?? "—"}</span>
              </span>
            </span>
            <HugeiconsIcon icon={ChevronRightIcon} size={18} strokeWidth={1.75} className="shrink-0 text-ink-soft" />
          </button>

          {GROUPS.map((group) => (
            <section key={group.title}>
              <h2 className="px-2 pb-2 text-13 font-medium text-ink-soft">{group.title}</h2>
              <div className="divide-y divide-cloud rounded-[24px] bg-card px-4">
                {group.items.map((item) => (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => go(item.href)}
                    className="flex w-full items-center gap-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-ink-soft">
                      <HugeiconsIcon icon={item.icon} size={19} strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-15 font-medium text-ink">{item.label}</span>
                      <span className="line-clamp-2 text-13 text-ink-soft">{item.description}</span>
                    </span>
                    <HugeiconsIcon icon={ChevronRightIcon} size={18} strokeWidth={1.75} className="shrink-0 text-ink-soft" />
                  </button>
                ))}
              </div>
            </section>
          ))}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                startTour();
              }}
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-muted text-14 font-semibold text-brand-700 transition-colors hover:bg-cloud dark:text-brand-300"
            >
              <HugeiconsIcon icon={Rocket01Icon} size={18} strokeWidth={1.75} />
              Product tour
            </button>
            <button
              type="button"
              onClick={signOut}
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-danger-soft text-14 font-semibold text-danger transition-colors hover:bg-danger/15"
            >
              <HugeiconsIcon icon={Logout03Icon} size={18} strokeWidth={1.75} />
              Sign out
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
