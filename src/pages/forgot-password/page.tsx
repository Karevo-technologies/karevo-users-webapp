import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api, errorMessage } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { Input } from "../../components/ui/input";
import { BackButton, PillButton } from "../../dashboard/_components/kit";
import { AuthActions, AuthShell, AuthTitle, FieldError, FieldLabel, PillLink } from "../auth-shell";
import { MailArt } from "../../components/illustrations";
import { OpenEmailLink, ResendButton } from "../auth-inputs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/*
 * "Forgot password?" (route /forgot-password). The API answers the same way
 * whether or not the address has an account, so the confirmation can only say
 * "if there's an account". The emailed link opens /reset-password.
 *
 * Works signed in too (a session on this device, password forgotten): the
 * address starts as the account's, and the way back is to the dashboard.
 */
export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const back = isAuthenticated ? { to: "/dashboard", label: "Back to Karevo" } : { to: "/login", label: "Back to sign in" };
  const [email, setEmail] = useState(() => (location.state as { email?: string } | null)?.email ?? user?.email ?? "");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function send(address: string): Promise<boolean> {
    try {
      await api("/auth/password/forgot", { method: "POST", body: { email: address }, noRetry: true });
      setError("");
      return true;
    } catch (err) {
      setError(errorMessage(err, "We couldn't send the email. Please try again."));
      return false;
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!address) return setError("Enter your email address.");
    if (!EMAIL_RE.test(address)) return setError("That doesn't look like an email address.");
    setIsLoading(true);
    if (await send(address)) setSentTo(address);
    setIsLoading(false);
  }

  if (sentTo) {
    return (
      <AuthShell art={{ image: <MailArt />, title: "Keep the link to yourself", text: "Anyone who opens it can change your password. We'll never ask you to forward it." }}>
        <AuthTitle
          title="Check your email"
          reason={`If there's a Karevo account for ${sentTo}, we've sent it a link to reset the password. The link works once, for 30 minutes.`}
        />
        <p className="text-14 leading-relaxed text-ink-soft">
          Can&apos;t find it? Check your spam folder, or make sure you typed the address you signed up with.
        </p>
        <FieldError>{error}</FieldError>
        <div className="mt-4">
          <ResendButton label="Send the link again" onResend={() => send(sentTo)} />
        </div>
        <AuthActions>
          <PillLink to={back.to} variant="primary">
            {back.label}
          </PillLink>
          <OpenEmailLink email={sentTo} />
          <button
            type="button"
            onClick={() => {
              setSentTo(null);
              setError("");
            }}
            className="flex h-14 w-full items-center justify-center rounded-full text-16 font-semibold text-brand-700 dark:text-brand-300"
          >
            Use a different email
          </button>
        </AuthActions>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <div className="mb-8 short:mb-5">
        <BackButton onClick={() => navigate(back.to)} label={back.label} />
      </div>
      <AuthTitle title="Reset your password" reason="Enter the email you signed up with, and we'll send you a link to choose a new password." />
      <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col">
        <div>
          <FieldLabel htmlFor="email">Email address</FieldLabel>
          <Input
            id="email"
            type="email"
            autoFocus
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoading}
            aria-invalid={Boolean(error)}
          />
          <FieldError>{error}</FieldError>
        </div>
        <AuthActions>
          <PillButton type="submit" size="lg" block disabled={isLoading}>
            {isLoading ? "Sending…" : "Send reset link"}
          </PillButton>
        </AuthActions>
      </form>
    </AuthShell>
  );
}
