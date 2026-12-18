import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useNavigate } from "react-router-dom";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  BellIcon,
  ChevronRightIcon,
  Link01Icon,
  Logout03Icon,
  Rocket01Icon,
  Setting07Icon,
  Shield01Icon,
  UserCircleIcon,
  WifiDisconnected01Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "../../context/AuthContext";
import { useTour } from "./DashboardTour";
import { StatusBadge } from "./kit";

type Item = { label: string; description: string; icon: IconSvgElement; href: string };

const GROUPS: { title: string; items: Item[] }[] = [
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
      { label: "Notifications", description: "Email, SMS and push", icon: BellIcon, href: "/dashboard/settings/notifications" },
      { label: "Linked IDs", description: "Government IDs on your account", icon: Link01Icon, href: "/dashboard/settings/linked-ids" },
      { label: "Offline sharing", description: "Share when there's no signal", icon: WifiDisconnected01Icon, href: "/dashboard/settings/offline-sharing" },
    ],
  },
];

/** Drag the sheet down past this many px (or flick it) to close. */
const CLOSE_DISTANCE = 120;

/**
 * Bottom sheet behind the mobile "More" tab. Stays mounted so it can slide in
 * and out; when closed it is `inert` (no focus, no clicks, hidden from screen
 * readers).
 */
export function MoreDrawer({
  open,
  onClose,
  returnFocusTo,
}: {
  open: boolean;
  onClose: () => void;
  /** Element to refocus after closing (the More tab). */
  returnFocusTo?: React.RefObject<HTMLElement | null>;
}) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { start: startTour } = useTour();
  const sheetRef = useRef<HTMLDivElement>(null);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ startY: number; startT: number } | null>(null);

  // Esc to close, lock page scroll, move focus in and back out.
  useEffect(() => {
    if (!open) return;
    const returnTo = returnFocusTo?.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => sheetRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus(), 50);

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
      // Keep Tab inside the sheet.
      if (e.key === "Tab" && sheetRef.current) {
        const focusable = sheetRef.current.querySelectorAll<HTMLElement>("button, a[href]");
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      returnTo?.focus();
    };
  }, [open, onClose, returnFocusTo]);

  function go(href: string) {
    onClose();
    navigate(href);
  }

  async function signOut() {
    onClose();
    await logout();
    navigate("/login", { replace: true });
  }

  /* Swipe down on the handle area to dismiss. */
  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    drag.current = { startY: e.clientY, startT: performance.now() };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  }
  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    setDragY(Math.max(0, e.clientY - drag.current.startY));
  }
  function onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    const dy = Math.max(0, e.clientY - drag.current.startY);
    const velocity = dy / Math.max(1, performance.now() - drag.current.startT); // px per ms
    drag.current = null;
    setDragY(0);
    setDragging(false);
    if (dy > CLOSE_DISTANCE || velocity > 0.6) onClose();
  }

  const initials =
    (user?.name ?? "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "K";

  return (
    <div className="lg:hidden" inert={!open} aria-hidden={!open}>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-50 bg-[#15122b]/40 transition-opacity duration-300 dark:bg-black/60 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Sheet */}
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="More"
        className={`fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[88dvh] max-w-md overflow-y-auto rounded-t-[28px] bg-paper shadow-[0_-12px_40px_-12px_rgba(21,18,43,0.35)] ${
          dragging ? "" : "transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
        } motion-reduce:transition-none`}
        style={{
          transform: open ? `translateY(${dragY}px)` : "translateY(100%)",
          paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
        }}
      >
        {/* Handle: drag target */}
        <div
          className="sticky top-0 z-10 flex cursor-grab touch-none justify-center bg-paper pb-2 pt-3 active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <span className="h-1.5 w-10 rounded-full bg-cloud" />
        </div>

        <div className="space-y-4 px-4">
          {/* Who's signed in */}
          <button
            type="button"
            data-autofocus
            onClick={() => go("/dashboard/profile")}
            className="flex w-full items-center gap-4 rounded-[24px] bg-card p-4 text-left shadow-[0_4px_16px_-8px_rgba(21,18,43,0.15)] outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="kv-display flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-600 text-16 font-bold text-white dark:bg-brand-500">
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-16 font-semibold text-ink">{user?.name ?? "Your account"}</span>
              <span className="mt-0.5 flex items-center gap-2">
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
                      <span className="block truncate text-13 text-ink-soft">{item.description}</span>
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
      </div>
    </div>
  );
}
