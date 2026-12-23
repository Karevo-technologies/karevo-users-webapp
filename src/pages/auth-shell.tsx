import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, ArrowUpRight01Icon, CheckIcon, SecurityCheckIcon } from "@hugeicons/core-free-icons";
import logo from "../assets/logo.png";
import { cn } from "../lib/utils";
import { PhotoSlideshow } from "./photo-slideshow";

/**
 * logo.png is a 3375px square with the wordmark in a thin band across the
 * middle, so sizing the <img> directly leaves it tiny. This crops to the
 * wordmark: set the height on className and the width follows.
 */
function Wordmark({ className = "", invert = false }: { className?: string; invert?: boolean }) {
  return (
    <span role="img" aria-label="Karevo" className={`block shrink-0 self-start overflow-hidden ${className}`} style={{ aspectRatio: "4.77" }}>
      <img
        src={logo}
        alt=""
        draggable={false}
        className={`relative max-w-none ${invert ? "brightness-0 invert" : "dark:brightness-0 dark:invert"}`}
        style={{ width: "139.9%", left: "-22.4%", top: "-240%" }}
      />
    </span>
  );
}

const BENEFITS = [
  "See your results and prescriptions in one place",
  "Decide who sees your records, and for how long",
  "Show one QR code at any partner clinic",
];

/**
 * Sign-in / sign-up frame.
 *
 * Desktop: two rounded cards on deep purple. The form is on the left, with the
 * logo above it and a link to the website below; photos with the brand promise
 * are on the right. Both cards are exactly as tall as the window, so the page
 * never scrolls. On laptop-height windows the `short:` classes
 * (tailwind.config.js) tighten the form so it fits; only if it still can't does
 * the form scroll inside its card.
 *
 * Mobile: the form only, under the logo. With `hero`, the welcome layout
 * instead: full-screen photos with the hero line over them, and the children
 * in a sheet at the bottom.
 *
 * With `art`, for milestones such as "check your email": the illustration takes
 * the photos' place on desktop, and sits above a rounded sheet on mobile.
 */
export function AuthShell({
  children,
  hero,
  art,
}: {
  children: ReactNode;
  hero?: { title: ReactNode; subtitle?: ReactNode };
  /** Title and text sit under the illustration on desktop only. */
  art?: { image: ReactNode; title: string; text: string; /** Nothing to fill in, so phones have room for a bigger picture. */ large?: boolean };
}) {
  return (
    <main className="min-h-dvh bg-paper text-ink antialiased lg:bg-brand-950">
      <div className="mx-auto grid min-h-dvh max-w-[1680px] lg:grid-cols-2 lg:items-start lg:gap-4 lg:p-4">
        <section
          className={cn(
            "relative flex min-h-dvh flex-col lg:h-[calc(100dvh-2rem)] lg:min-h-0 lg:overflow-y-auto lg:rounded-[28px] lg:bg-paper lg:px-12 lg:py-8 lg:short:py-5 [scrollbar-width:thin]",
            hero ? "bg-brand-950" : art ? "bg-brand-100 dark:max-lg:bg-brand-900" : "px-6 py-8 sm:px-10",
          )}
        >
          <Wordmark className="hidden h-10 lg:block short:h-8" />
          {hero && (
            <>
              <PhotoSlideshow className="absolute inset-0 lg:hidden" />
              <div aria-hidden className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/45 to-transparent lg:hidden" />
              <div aria-hidden className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-black/75 via-black/25 to-transparent lg:hidden" />
              <header className="relative px-6 pt-[max(env(safe-area-inset-top),1.5rem)] lg:hidden">
                <Wordmark className="h-9" invert />
              </header>
              <div className="relative mt-auto px-6 pb-7 pt-10 lg:hidden">
                <p className="kv-display text-[34px] font-bold leading-[1.08] tracking-tight text-white">{hero.title}</p>
                {hero.subtitle && <p className="mt-3 max-w-sm text-16 leading-relaxed text-white/85">{hero.subtitle}</p>}
              </div>
            </>
          )}

          {art && (
            <div className="px-6 pb-5 pt-[max(env(safe-area-inset-top),1.25rem)] lg:hidden">
              <div className={cn("mx-auto max-w-sm", art.large ? "h-[clamp(160px,40dvh,360px)]" : "h-[clamp(110px,18dvh,200px)]")}>{art.image}</div>
            </div>
          )}

          <div
            className={cn(
              "mx-auto flex w-full max-w-[420px] flex-col lg:my-auto lg:py-6 lg:short:py-1",
              hero
                ? "relative max-lg:max-w-none rounded-t-[28px] bg-paper px-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-6 lg:rounded-none lg:bg-transparent lg:px-0"
                : art
                  ? "flex-1 rounded-t-[40px] bg-paper px-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-7 max-lg:max-w-none sm:px-10 lg:flex-none lg:rounded-none lg:bg-transparent lg:px-0"
                  : "flex-1 lg:flex-none",
            )}
          >
            {!hero && !art && <Wordmark className="mb-8 h-10 sm:h-11 lg:hidden" />}
            {children}
          </div>

          <a
            href="https://www.karevo.id"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-11 shrink-0 items-center gap-2 self-center rounded-full bg-muted px-5 text-14 font-semibold text-ink transition-colors hover:bg-cloud lg:inline-flex short:absolute short:right-12 short:top-4 short:h-10"
          >
            Visit karevo.id
            <HugeiconsIcon icon={ArrowUpRight01Icon} size={18} aria-hidden />
          </a>
        </section>

        {art ? (
          <aside className="hidden h-[calc(100dvh-2rem)] flex-col items-center justify-center overflow-hidden rounded-[28px] bg-brand-100 p-10 text-center text-brand-950 dark:bg-brand-900 dark:text-white lg:flex">
            <div className="h-[min(46dvh,440px)] w-full max-w-[600px]">{art.image}</div>
            <h2 className="kv-display mt-8 text-[30px] font-bold leading-tight tracking-tight">{art.title}</h2>
            <p className="mt-3 max-w-sm text-16 leading-relaxed text-brand-950/75 dark:text-white/80">{art.text}</p>
          </aside>
        ) : (
          <aside className="relative hidden h-[calc(100dvh-2rem)] flex-col justify-end overflow-hidden rounded-[28px] bg-brand-950 p-10 text-white lg:flex xl:p-14">
            <PhotoSlideshow className="absolute inset-0" />
            {/* Brand-tinted shade so the words stay readable over every photo. */}
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-brand-800/95 via-brand-900/40 to-brand-950/10" />
            <div className="relative max-w-md">
              <h2 className="kv-display text-[40px] font-bold leading-[1.1] tracking-tight">Your health, in your hands.</h2>
              <ul className="mt-8 space-y-4" aria-label="What you get with Karevo">
                {BENEFITS.map((b) => (
                  <li key={b} className="flex items-center gap-4 text-16 text-white/90">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm">
                      <HugeiconsIcon icon={CheckIcon} size={18} strokeWidth={2} aria-hidden />
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
              <p className="mt-10 flex items-center gap-2 text-14 text-white/75">
                <HugeiconsIcon icon={SecurityCheckIcon} size={18} aria-hidden />
                Your health information is encrypted and private.
              </p>
            </div>
          </aside>
        )}
      </div>
    </main>
  );
}

/** Large question-style title with the reason for asking under it. */
export function AuthTitle({ title, reason }: { title: ReactNode; reason?: ReactNode }) {
  return (
    <header className="mb-8 short:mb-4">
      <h1 className="kv-display text-32 font-bold leading-[1.15] tracking-tight text-ink short:text-[28px]">{title}</h1>
      {reason && <p className="mt-3 text-16 leading-relaxed text-ink-soft short:mt-2 short:text-15">{reason}</p>}
    </header>
  );
}

/** Field label sitting above a sunken input. */
export function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-13 font-medium text-ink-soft short:mb-1.5">
      {children}
    </label>
  );
}

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p className="mt-2 text-13 text-danger">{children}</p>;
}

export function FormAlert({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <div role="alert" className="mb-5 flex items-start gap-3 rounded-2xl bg-danger-soft p-4 text-danger short:mb-3 short:p-3">
      <HugeiconsIcon icon={Alert02Icon} size={20} className="mt-0.5 shrink-0" aria-hidden />
      <p className="text-14 leading-5">{children}</p>
    </div>
  );
}

/** Google's standard four-colour "G" (Google sign-in branding guidelines: use it unaltered). */
function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/** Outlined pill with the Google "G", the same size as the other auth buttons. */
export function GoogleButton({ label, busy, onClick }: { label: string; busy?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="flex h-14 w-full items-center justify-center gap-3 rounded-full border-[1.5px] border-ink/80 bg-card px-6 text-16 font-semibold text-ink transition-[background-color,transform] hover:bg-muted active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 dark:border-ink-soft short:h-11"
    >
      <GoogleG />
      {busy ? "Waiting for Google…" : label}
    </button>
  );
}

/** Apple's logo (Sign in with Apple button guidelines: the logo with the words, in black or white). */
function AppleLogo() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden>
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}

/** Black pill with Apple's logo (white in dark mode), the same size as the Google button. */
export function AppleButton({ label, busy, onClick }: { label: string; busy?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="flex h-14 w-full items-center justify-center gap-3 rounded-full bg-black px-6 text-16 font-semibold text-white transition-[background-color,transform] hover:bg-black/85 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-white/90 short:h-11"
    >
      <AppleLogo />
      {busy ? "Waiting for Apple…" : label}
    </button>
  );
}

const pillLinkVariant = {
  primary:
    "bg-brand-600 text-white shadow-[0_6px_16px_-6px_rgba(59,0,197,0.45)] hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400",
  secondary: "bg-muted text-brand-700 hover:bg-cloud dark:text-brand-300",
} as const;

/** A link that looks like the large auth buttons (PillButton, size lg). */
export function PillLink({
  to,
  variant = "secondary",
  children,
}: {
  to: string;
  variant?: keyof typeof pillLinkVariant;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className={cn(
        "flex h-14 w-full items-center justify-center rounded-full px-6 text-16 font-semibold transition-[background-color,transform] active:scale-[0.98] short:h-11",
        pillLinkVariant[variant],
      )}
    >
      {children}
    </Link>
  );
}

/** The buttons that end an auth form: at the bottom of a phone screen, under the fields on desktop. */
export function AuthActions({ children }: { children: ReactNode }) {
  return <div className="mt-auto space-y-3 pt-10 lg:mt-10 lg:pt-0 lg:short:mt-5 short:space-y-2 short:[&>*]:h-11">{children}</div>;
}

/** "or" between the Google and Apple buttons and the email form. */
export function OrDivider({ label = "or" }: { label?: string }) {
  return (
    <div className="my-6 flex items-center gap-4 text-13 text-ink-soft short:my-2.5" role="separator">
      <span className="h-px flex-1 bg-cloud" />
      {label}
      <span className="h-px flex-1 bg-cloud" />
    </div>
  );
}
