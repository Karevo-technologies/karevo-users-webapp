import type { ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, CheckIcon, SecurityCheckIcon } from "@hugeicons/core-free-icons";
import logo from "../assets/logo.png";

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
        className={`relative max-w-none ${invert ? "brightness-0 invert" : ""}`}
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
 * Sign-in / sign-up frame. Desktop: a full-height brand panel on the left (the
 * one brand moment) and a calm form column on the right. Mobile: the form only.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-dvh bg-paper text-ink antialiased">
      <div className="grid min-h-dvh lg:grid-cols-2">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-700 px-12 py-12 text-white lg:flex xl:px-16">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-500/40 blur-3xl" />
          <Wordmark className="relative h-12 xl:h-14" invert />

          <div className="relative max-w-md">
            <h2 className="kv-display text-[40px] font-bold leading-[1.1] tracking-tight">Your health, in your hands.</h2>
            <ul className="mt-10 space-y-5" aria-label="What you get with Karevo">
              {BENEFITS.map((b) => (
                <li key={b} className="flex items-center gap-4 text-16 text-white/90">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                    <HugeiconsIcon icon={CheckIcon} size={18} strokeWidth={2} aria-hidden />
                  </span>
                  {b}
                </li>
              ))}
            </ul>
          </div>

          <p className="relative flex items-center gap-2 text-14 text-white/75">
            <HugeiconsIcon icon={SecurityCheckIcon} size={18} aria-hidden />
            Your health information is encrypted and private.
          </p>
        </aside>

        <section className="flex min-h-dvh flex-col px-6 py-8 sm:px-10 lg:justify-center lg:px-16">
          <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col lg:flex-none">
            <Wordmark className="mb-8 h-10 sm:h-11 lg:hidden" />
            {children}
          </div>
        </section>
      </div>
    </main>
  );
}

/** Large question-style title with the reason for asking under it. */
export function AuthTitle({ title, reason }: { title: ReactNode; reason?: ReactNode }) {
  return (
    <header className="mb-8">
      <h1 className="kv-display text-32 font-bold leading-[1.15] tracking-tight text-ink">{title}</h1>
      {reason && <p className="mt-3 text-16 leading-relaxed text-ink-soft">{reason}</p>}
    </header>
  );
}

/** Field label sitting above a sunken input. */
export function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-13 font-medium text-ink-soft">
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
    <div role="alert" className="mb-5 flex items-start gap-3 rounded-2xl bg-danger-soft p-4 text-danger">
      <HugeiconsIcon icon={Alert02Icon} size={20} className="mt-0.5 shrink-0" aria-hidden />
      <p className="text-14 leading-5">{children}</p>
    </div>
  );
}
