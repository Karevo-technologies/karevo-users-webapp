import { useCallback, useRef, useState } from "react";
import { m } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  FileValidationIcon,
  Home01Icon,
  MedicalFileIcon,
  MoreHorizontalCircle01Icon,
  News01Icon,
  QrCodeIcon,
  Setting07Icon,
} from "@hugeicons/core-free-icons";
import logoMark from "../../assets/logo-mark.png";
import { Link, useLocation } from "react-router-dom";
import { VisitQrModal } from "./VisitQrModal";
import { MoreDrawer } from "./MoreDrawer";
import { spring } from "../../lib/animation";

type NavItem = { label: string; href: string; icon: typeof Home01Icon };

const desktopItems: NavItem[] = [
  { label: "Home", href: "/dashboard/home", icon: Home01Icon },
  { label: "Records", href: "/dashboard/records", icon: MedicalFileIcon },
  { label: "Consents", href: "/dashboard/consents", icon: FileValidationIcon },
  { label: "Feed", href: "/dashboard/feed", icon: News01Icon },
  { label: "Settings", href: "/dashboard/settings", icon: Setting07Icon },
];

// Mobile: two tabs either side of the raised Visit QR button.
const mobileLeft: NavItem[] = [
  { label: "Home", href: "/dashboard/home", icon: Home01Icon },
  { label: "Records", href: "/dashboard/records", icon: MedicalFileIcon },
];
const mobileRight: NavItem[] = [
  { label: "Consents", href: "/dashboard/consents", icon: FileValidationIcon },
];

// Pages reached from the "More" drawer; the tab shows as active on any of them.
const MORE_PATHS = ["/dashboard/settings", "/dashboard/profile", "/dashboard/security"];

function isPathActive(pathname: string, href: string) {
  // The dashboard index (no trailing path) maps to Home.
  if (href === "/dashboard/home") {
    return pathname === "/dashboard" || pathname === "/dashboard/" || pathname.startsWith("/dashboard/home");
  }
  if (href === "/dashboard/settings") {
    // Settings also covers profile and security, which hang off it.
    return MORE_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  }
  return pathname === href || pathname.startsWith(href + "/");
}

function TabFace({ icon, label, active }: { icon: typeof Home01Icon; label: string; active: boolean }) {
  return (
    <>
      <span
        className={
          "relative flex h-8 w-12 items-center justify-center rounded-full transition-colors duration-200 " +
          (active ? "text-brand-600 dark:text-brand-300" : "text-ink-soft")
        }
      >
        {/* One pill for the whole bar: it slides to the tab you pick. */}
        {active && <m.span layoutId="tab-pill" transition={spring.pop} className="absolute inset-0 rounded-full bg-brand-50 dark:bg-brand-950/60" />}
        <HugeiconsIcon icon={icon} size={21} strokeWidth={active ? 2.2 : 1.7} className="relative" />
      </span>
      <span className={active ? "text-brand-600 dark:text-brand-300" : "text-ink-soft"}>{label}</span>
    </>
  );
}

const tabClass = "flex flex-1 flex-col items-center justify-center gap-1 py-2 text-11 font-semibold";

/** `active`: the page you're on (for screen readers); `selected`: where the pill sits. */
function MobileTab({ item, active, selected }: { item: NavItem; active: boolean; selected: boolean }) {
  return (
    <Link to={item.href} aria-current={active ? "page" : undefined} className={tabClass}>
      <TabFace icon={item.icon} label={item.label} active={selected} />
    </Link>
  );
}

export default function Sidebar() {
  const { pathname } = useLocation();
  const [qrOpen, setQrOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreTabRef = useRef<HTMLButtonElement>(null);
  const closeMore = useCallback(() => setMoreOpen(false), []);
  // The Feed is a sidebar item of its own on desktop, but on a phone it's reached from the More drawer too.
  const onMorePage = isPathActive(pathname ?? "", "/dashboard/settings") || isPathActive(pathname ?? "", "/dashboard/feed");
  // Exactly one tab looks selected, so the sliding pill has one place to be: More while its drawer is open.
  const activeTab = moreOpen || onMorePage ? "more" : [...mobileLeft, ...mobileRight].find((i) => isPathActive(pathname ?? "", i.href))?.href;

  return (
    <>
      {/* Desktop / tablet-landscape rail */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-cloud bg-card lg:flex">
        <div className="flex h-16 shrink-0 items-center gap-2.5 px-6">
          <img src={logoMark} alt="" className="h-7 w-7 shrink-0 object-contain dark:brightness-0 dark:invert" />
          <span className="kv-display text-lg font-bold text-ink">Karevo</span>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3 py-3" data-tour="nav">
          {desktopItems.map((item) => {
            const isActive = isPathActive(pathname ?? "", item.href);
            return (
              <Link
                key={item.href}
                to={item.href}
                aria-current={isActive ? "page" : undefined}
                className={
                  "relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors " +
                  (isActive ? "text-brand-700 dark:text-brand-300" : "text-ink-soft hover:bg-muted hover:text-ink")
                }
              >
                {isActive && <m.span layoutId="rail-pill" transition={spring.snappy} className="absolute inset-0 rounded-2xl bg-brand-50 dark:bg-brand-950/50" />}
                <HugeiconsIcon icon={item.icon} size={20} strokeWidth={isActive ? 2.2 : 1.75} className="relative" />
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3">
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 transition-colors hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400"
          >
            <HugeiconsIcon icon={QrCodeIcon} size={18} strokeWidth={2} />
            Show visit QR
          </button>
        </div>
      </aside>

      {/* Mobile / tablet-portrait: floating bottom bar */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 lg:hidden"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <nav
          className="pointer-events-auto relative mx-auto flex max-w-md items-stretch rounded-[28px] border border-cloud/80 bg-card/95 px-1 shadow-[0_8px_30px_rgba(21,18,43,0.12)] backdrop-blur-md dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]"
          data-tour="menu"
          aria-label="Main"
        >
          {mobileLeft.map((item) => (
            <MobileTab key={item.href} item={item} active={isPathActive(pathname ?? "", item.href)} selected={activeTab === item.href} />
          ))}

          {/* Raised centre button: the visit QR is what patients reach for most */}
          <div className="flex flex-1 flex-col items-center justify-end pb-2">
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              aria-label="Show visit QR"
              className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/40 ring-4 ring-paper transition-transform duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] active:scale-90"
            >
              <HugeiconsIcon icon={QrCodeIcon} size={24} strokeWidth={2} />
            </button>
            <span className="mt-1 text-11 font-semibold text-brand-600 dark:text-brand-300">Visit QR</span>
          </div>

          {mobileRight.map((item) => (
            <MobileTab key={item.href} item={item} active={isPathActive(pathname ?? "", item.href)} selected={activeTab === item.href} />
          ))}

          {/* "More" opens a drawer instead of navigating */}
          <button
            ref={moreTabRef}
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            aria-current={onMorePage ? "page" : undefined}
            className={tabClass}
          >
            <TabFace icon={MoreHorizontalCircle01Icon} label="More" active={activeTab === "more"} />
          </button>
        </nav>
      </div>

      <MoreDrawer open={moreOpen} onClose={closeMore} />
      <VisitQrModal open={qrOpen} onOpenChange={setQrOpen} />
    </>
  );
}
