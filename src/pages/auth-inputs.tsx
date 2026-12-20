import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { EyeIcon, EyeOffIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Input } from "../components/ui/input";
import { FieldLabel } from "./auth-shell";
import { inboxUrl } from "./webmail";

/*
 * Inputs shared by the sign-up, sign-in and password screens.
 */

/**
 * The 6-digit code from an email. One field rather than six boxes, so pasting
 * ("123 456" too) and phones' one-time-code autofill just work. Calls
 * `onComplete` when the sixth digit lands.
 */
export function CodeInput({
  id,
  value,
  onChange,
  onComplete,
  disabled,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (code: string) => void;
  onComplete?: (code: string) => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  return (
    <Input
      id={id}
      inputMode="numeric"
      autoComplete="one-time-code"
      autoFocus
      placeholder="000000"
      value={value}
      disabled={disabled}
      aria-invalid={invalid}
      onChange={(e) => {
        const code = e.target.value.replace(/\D/g, "").slice(0, 6);
        onChange(code);
        if (code.length === 6 && code !== value) onComplete?.(code);
      }}
      className="h-16 pl-[0.6em] text-center font-mono text-[28px] font-semibold tracking-[0.6em] placeholder:text-ink-soft/30"
    />
  );
}

/**
 * "Send a new code", counting down while the last one is fresh (the API
 * allows one a minute). `onResend` reports its own errors and returns whether
 * the code went out.
 */
export function ResendButton({
  onResend,
  label = "Send a new code",
  seconds = 60,
}: {
  onResend: () => Promise<boolean>;
  label?: string;
  seconds?: number;
}) {
  const [left, setLeft] = useState(seconds);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  async function resend() {
    setSending(true);
    try {
      if (await onResend()) setLeft(seconds);
    } finally {
      setSending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={resend}
      disabled={left > 0 || sending}
      className="text-14 font-semibold text-brand-700 disabled:font-medium disabled:text-ink-soft dark:text-brand-300"
    >
      {sending ? "Sending…" : left > 0 ? `${label} in ${left}s` : label}
    </button>
  );
}

/** Opens the person's inbox in a new tab, so the code screen stays open. Nothing for providers we don't know. */
export function OpenEmailLink({ email }: { email: string }) {
  const url = inboxUrl(email);
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-14 w-full items-center justify-center rounded-full bg-muted px-6 text-16 font-semibold text-brand-700 transition-[background-color,transform] hover:bg-cloud active:scale-[0.98] dark:text-brand-300 short:h-11"
    >
      Open email
    </a>
  );
}

function strengthOf(pwd: string) {
  if (!pwd) return 0;
  let s = 0;
  if (pwd.length >= 8) s++;
  if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) s++;
  if (/\d/.test(pwd)) s++;
  if (/[^a-zA-Z\d]/.test(pwd)) s++;
  return s;
}

const STRENGTH = [
  { label: "Too weak", bar: "bg-danger" },
  { label: "Weak", bar: "bg-danger" },
  { label: "Fair", bar: "bg-warning" },
  { label: "Good", bar: "bg-success" },
  { label: "Strong", bar: "bg-success" },
];

/** A new password typed twice, with a show/hide toggle and a strength meter. */
export function NewPasswordFields({
  password,
  confirm,
  onPasswordChange,
  onConfirmChange,
  invalid,
  label = "Password",
}: {
  password: string;
  confirm: string;
  onPasswordChange: (value: string) => void;
  onConfirmChange: (value: string) => void;
  invalid?: boolean;
  label?: string;
}) {
  const [show, setShow] = useState(false);
  const strength = strengthOf(password);

  return (
    <div className="space-y-5 short:space-y-3">
      <div>
        <FieldLabel htmlFor="password">{label}</FieldLabel>
        <div className="relative">
          <Input
            id="password"
            type={show ? "text" : "password"}
            autoFocus
            autoComplete="new-password"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            aria-invalid={invalid}
            className="pr-14"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-card text-ink-soft transition-colors hover:text-ink"
            aria-label={show ? "Hide password" : "Show password"}
          >
            <HugeiconsIcon icon={show ? EyeOffIcon : EyeIcon} size={18} />
          </button>
        </div>
        {password && (
          <div className="mt-3 flex items-center gap-3">
            <div className="flex flex-1 gap-1.5">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full ${i < strength ? STRENGTH[strength].bar : "bg-cloud"}`} />
              ))}
            </div>
            <span className="w-16 text-right text-13 text-ink-soft">{STRENGTH[strength].label}</span>
          </div>
        )}
      </div>

      <div>
        <FieldLabel htmlFor="confirmPassword">Type it again</FieldLabel>
        <Input
          id="confirmPassword"
          type={show ? "text" : "password"}
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => onConfirmChange(e.target.value)}
          aria-invalid={invalid}
        />
        {password && confirm === password && (
          <p className="mt-2 flex items-center gap-1.5 text-13 text-success">
            <HugeiconsIcon icon={Tick02Icon} size={16} />
            Passwords match
          </p>
        )}
      </div>
    </div>
  );
}
