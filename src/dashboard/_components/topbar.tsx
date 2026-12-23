import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, m } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  BellIcon,
  UserIcon,
  Setting07Icon,
  Logout03Icon,
  FileValidationIcon,
  Activity01Icon,
} from "@hugeicons/core-free-icons";
import ThemeToggle from "./themetoggle";
import { UserAvatar } from "./UserAvatar";
import { useAuth } from "../../context/AuthContext";
import { spring } from "../../lib/animation";
import { api, timeAgo, type ActivityView, type ConsentView, type Page } from "../../lib/api";

export interface TopBarAction {
  label: string;
  icon?: Parameters<typeof HugeiconsIcon>[0]["icon"];
  onClick?: () => void;
  to?: string;
}

const SEEN_KEY = "kv-notifications-seen";

type NotificationItem = {
  id: string;
  title: string;
  body: string;
  at: string;
  icon: typeof BellIcon;
  to?: string;
};

function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function readSeen(): number {
  try {
    return Number(localStorage.getItem(SEEN_KEY)) || 0;
  } catch {
    return 0;
  }
}

/** Pending record requests plus recent account activity, newest first. */
function useNotifications() {
  const pending = useQuery({
    queryKey: ["consents", "pending"],
    queryFn: () => api<Page<ConsentView>>("/consents", { query: { status: "pending", limit: 100 } }),
  });
  const activity = useQuery({
    queryKey: ["activity", "recent"],
    queryFn: () => api<Page<ActivityView>>("/me/activity", { query: { limit: 4 } }),
  });
  return useMemo<NotificationItem[]>(() => {
    const requests = (pending.data?.data ?? []).map((c) => ({
      id: `c-${c.id}`,
      title: "New record request",
      body: `${c.org.name} wants to see your records: ${c.purpose}`,
      at: c.requestedAt,
      icon: FileValidationIcon,
      to: "/dashboard/consents",
    }));
    const events = (activity.data?.data ?? []).map((a) => ({
      id: `a-${a.id}`,
      title: a.event,
      body: [a.device, a.location].filter(Boolean).join(" · ") || "On your Karevo account",
      at: a.occurredAt,
      icon: Activity01Icon,
      to: "/dashboard/security",
    }));
    const newest = (x: NotificationItem, y: NotificationItem) => y.at.localeCompare(x.at);
    return [...requests.sort(newest), ...events.sort(newest)].slice(0, 8);
  }, [pending.data, activity.data]);
}

const iconButton =
  "relative flex h-10 w-10 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-muted hover:text-ink";

export default function TopBar({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  /** Main action for the page, shown as a pill next to the title. */
  action?: TopBarAction;
  /** Extra content under the mobile title row (filters, tabs). */
  children?: ReactNode;
}) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const notifications = useNotifications();

  const [notifsOpen, setNotifsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [seenAt, setSeenAt] = useState(readSeen);

  const notifsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => Date.parse(n.at) > seenAt).length;

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (notifsRef.current && !notifsRef.current.contains(e.target as Node)) setNotifsOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  function markAllRead() {
    const now = Date.now();
    setSeenAt(now);
    try {
      localStorage.setItem(SEEN_KEY, String(now));
    } catch {
      /* storage blocked: unread state resets on reload */
    }
  }

  const name = user?.name ?? "there";
  const firstName = name.split(" ")[0];

  const actionButton = action && (
    <ActionPill action={action} />
  );

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-cloud/70 bg-paper/85 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between gap-3 px-4 lg:px-8">
          {/* Mobile: avatar + greeting. Desktop: page title. */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative lg:hidden" ref={profileRef}>
              <button
                type="button"
                aria-label="Profile menu"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifsOpen(false);
                }}
                className="rounded-full shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <UserAvatar className="h-10 w-10 text-sm" />
              </button>
              <AnimatePresence>
                {profileOpen && <ProfileMenu align="left" onClose={() => setProfileOpen(false)} onLogout={() => { logout(); navigate("/login"); }} />}
              </AnimatePresence>
            </div>
            <div className="min-w-0 lg:hidden">
              <p className="text-12 leading-tight text-ink-soft">{greeting()}</p>
              <p className="truncate text-16 font-semibold leading-tight text-ink">{firstName}</p>
            </div>
            <div className="hidden min-w-0 lg:block">
              <h1 className="kv-display truncate text-xl font-semibold text-ink">{title}</h1>
              {subtitle && <p className="truncate text-xs text-ink-soft">{subtitle}</p>}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <div className="mr-2 hidden lg:block">{actionButton}</div>

            <div data-tour="theme">
              <ThemeToggle />
            </div>

            <div className="relative" ref={notifsRef} data-tour="notifications">
              <button
                type="button"
                aria-label={unreadCount ? `Notifications, ${unreadCount} new` : "Notifications"}
                onClick={() => {
                  setNotifsOpen((v) => !v);
                  setProfileOpen(false);
                }}
                className={iconButton}
              >
                <HugeiconsIcon icon={BellIcon} size={20} strokeWidth={1.75} />
                {/* Pops in; a new count rolls down into place. */}
                <AnimatePresence>
                  {unreadCount > 0 && (
                    <m.span
                      key="badge"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      transition={spring.pop}
                      className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center overflow-hidden rounded-full bg-brand-600 px-1 text-10 font-bold text-white ring-2 ring-paper"
                    >
                      <m.span key={unreadCount} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={spring.pop}>
                        {unreadCount}
                      </m.span>
                    </m.span>
                  )}
                </AnimatePresence>
              </button>

              <AnimatePresence>
              {notifsOpen && (
                <m.div
                  // Grows out of the bell, like an iOS menu.
                  initial={{ opacity: 0, scale: 0.92, y: -8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -6, transition: { duration: 0.14, ease: "easeIn" } }}
                  transition={spring.snappy}
                  style={{ transformOrigin: "top right" }}
                  className="absolute right-0 mt-2 w-[min(340px,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-cloud bg-card shadow-xl"
                >
                  <div className="flex items-center justify-between border-b border-cloud px-4 py-3">
                    <span className="text-13 font-semibold text-ink">Notifications</span>
                    {unreadCount > 0 && (
                      <button type="button" onClick={markAllRead} className="text-11 font-semibold text-brand-600 hover:underline dark:text-brand-300">
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div className="max-h-[360px] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-10 text-center text-13 text-ink-soft">You&apos;re all caught up.</p>
                    ) : (
                      notifications.map((n) => {
                        const unread = Date.parse(n.at) > seenAt;
                        return (
                          <Link
                            key={n.id}
                            to={n.to ?? "#"}
                            onClick={() => setNotifsOpen(false)}
                            className={`flex gap-3 border-b border-cloud/60 px-4 py-3 transition-colors last:border-b-0 hover:bg-muted/60 ${unread ? "bg-brand-50/60 dark:bg-brand-950/30" : ""}`}
                          >
                            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-300">
                              <HugeiconsIcon icon={n.icon} size={16} strokeWidth={1.75} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className="truncate text-13 font-semibold text-ink">{n.title}</p>
                                {unread && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-600" />}
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-12 leading-snug text-ink-soft">{n.body}</p>
                              <p className="mt-1 text-11 text-ink-soft/70">{timeAgo(n.at)}</p>
                            </div>
                          </Link>
                        );
                      })
                    )}
                  </div>
                </m.div>
              )}
              </AnimatePresence>
            </div>

            {/* Desktop avatar */}
            <div className="relative hidden lg:block">
              <DesktopProfile onLogout={() => { logout(); navigate("/login"); }} />
            </div>
          </div>
        </div>
      </header>

      {/* Mobile title row, like a native app: big title + main action */}
      <div className="px-4 pb-2 pt-5 lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="kv-display truncate text-[26px] font-semibold leading-tight text-ink">{title}</h1>
            {subtitle && <p className="mt-0.5 truncate text-13 text-ink-soft">{subtitle}</p>}
          </div>
          {actionButton}
        </div>
        {children}
      </div>
    </>
  );
}

function ActionPill({ action }: { action: TopBarAction }) {
  const cls =
    "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-brand-600 px-5 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 transition-all hover:bg-brand-700 active:scale-[0.97] dark:bg-brand-500 dark:hover:bg-brand-400";
  const inner = (
    <>
      {action.icon && <HugeiconsIcon icon={action.icon} size={18} strokeWidth={2} />}
      {action.label}
    </>
  );
  return action.to ? (
    <Link to={action.to} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={action.onClick} className={cls}>
      {inner}
    </button>
  );
}

function ProfileMenu({ align, onClose, onLogout }: { align: "left" | "right"; onClose: () => void; onLogout: () => void }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const go = (to: string) => {
    onClose();
    navigate(to);
  };
  const item = "flex w-full items-center gap-2.5 px-4 py-2.5 text-13 text-ink transition-colors hover:bg-muted/60";
  return (
    <m.div
      initial={{ opacity: 0, scale: 0.92, y: -8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: -6, transition: { duration: 0.14, ease: "easeIn" } }}
      transition={spring.snappy}
      style={{ transformOrigin: align === "left" ? "top left" : "top right" }}
      className={`absolute ${align === "left" ? "left-0" : "right-0"} z-40 mt-2 w-[250px] overflow-hidden rounded-3xl border border-cloud bg-card shadow-xl`}
    >
      <div className="border-b border-cloud px-4 py-3">
        <p className="truncate text-14 font-semibold text-ink">{user?.name ?? "User"}</p>
        <p className="truncate text-12 text-ink-soft">{user?.email ?? ""}</p>
      </div>
      <div className="py-1.5">
        <button type="button" onClick={() => go("/dashboard/profile")} className={item}>
          <HugeiconsIcon icon={UserIcon} size={16} strokeWidth={1.75} />
          View profile
        </button>
        <button type="button" onClick={() => go("/dashboard/settings")} className={item}>
          <HugeiconsIcon icon={Setting07Icon} size={16} strokeWidth={1.75} />
          Settings
        </button>
      </div>
      <div className="border-t border-cloud py-1.5">
        <button
          type="button"
          onClick={() => {
            onClose();
            onLogout();
          }}
          className="flex w-full items-center gap-2.5 px-4 py-2.5 text-13 text-danger transition-colors hover:bg-danger-soft"
        >
          <HugeiconsIcon icon={Logout03Icon} size={16} strokeWidth={1.75} />
          Log out
        </button>
      </div>
    </m.div>
  );
}

function DesktopProfile({ onLogout }: { onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);
  return (
    <div ref={ref} className="relative ml-1">
      <button
        type="button"
        aria-label="Profile menu"
        onClick={() => setOpen((v) => !v)}
        className="rounded-full shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <UserAvatar className="h-10 w-10 text-sm" />
      </button>
      <AnimatePresence>{open && <ProfileMenu align="right" onClose={() => setOpen(false)} onLogout={onLogout} />}</AnimatePresence>
    </div>
  );
}
