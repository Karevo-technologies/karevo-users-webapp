import { api, ApiError, errorMessage } from "../../lib/api";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Input } from "../../components/ui/input";
import { HugeiconsIcon } from "@hugeicons/react";
import { EyeIcon, EyeOffIcon } from "@hugeicons/core-free-icons";
import { BackButton, PillButton } from "../../dashboard/_components/kit";
import { GOOGLE_SIGN_IN_ENABLED, useGoogleSignIn } from "../../lib/google";
import { APPLE_SIGN_IN_ENABLED, useAppleSignIn } from "../../lib/apple";
import { AppleButton, AuthActions, AuthShell, AuthTitle, FieldError, FieldLabel, FormAlert, GoogleButton, OrDivider, PillLink } from "../auth-shell";
import { MailArt } from "../../components/illustrations";
import { CodeInput, OpenEmailLink, ResendButton } from "../auth-inputs";

const LoginPage = () => {
  const navigate = useNavigate();
  const { login, confirmEmail } = useAuth();
  const google = useGoogleSignIn();
  const apple = useAppleSignIn();
  const providers = [GOOGLE_SIGN_IN_ENABLED && "Google", APPLE_SIGN_IN_ENABLED && "Apple"].filter(Boolean).join(" or ");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  // Set when the account has never confirmed its email: a code was emailed, and this proves the password was right.
  const [challenge, setChallenge] = useState<string | null>(null);
  const [code, setCode] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() && !password) return setError("Enter your email address and password.");
    if (!email.trim()) return setError("Enter your email address.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter a valid email address.");
    if (!password) return setError("Enter your password to sign in.");

    setIsLoading(true);
    try {
      const outcome = await login(email.trim(), password);
      if (outcome.kind === "confirmEmail") {
        setPassword(""); // not needed any more; the challenge token stands for it
        setCode("");
        setChallenge(outcome.challengeToken);
        return;
      }
      navigate("/dashboard");
    } catch (err) {
      setError(
        err instanceof ApiError && err.status !== 401
          ? Object.values(err.fields ?? {})[0] ?? err.message
          : "That email and password don't match. Check them and try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  function backToSignIn(message = "") {
    setChallenge(null);
    setCode("");
    setError(message);
  }

  async function submitCode(value: string) {
    if (!challenge) return;
    if (value.length !== 6) return setError("Enter the 6-digit code from the email.");
    setIsLoading(true);
    setError("");
    try {
      await confirmEmail(challenge, value);
      navigate("/dashboard");
    } catch (err) {
      // 401: the 15 minutes to confirm ran out (or the account changed). Start again from the password.
      if (err instanceof ApiError && err.status === 401) backToSignIn(err.message);
      else setError(errorMessage(err, "We couldn't check that code. Please try again."));
    } finally {
      setIsLoading(false);
    }
  }

  async function resendCode(): Promise<boolean> {
    if (!challenge) return false;
    try {
      await api("/auth/email/resend", { method: "POST", body: { challengeToken: challenge }, noRetry: true });
      setError("");
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) backToSignIn(err.message);
      else setError(errorMessage(err, "We couldn't send the email. Please try again."));
      return false;
    }
  }

  if (challenge) {
    return (
      <AuthShell art={{ image: <MailArt />, title: "Keep your code to yourself", text: "Only type it on Karevo. We'll never call or message you to ask for it." }}>
        <div className="mb-8 short:mb-5">
          <BackButton onClick={() => backToSignIn()} label="Back to sign in" />
        </div>
        <AuthTitle
          title="Confirm your email"
          reason={`We've sent a 6-digit code to ${email.trim().toLowerCase()}. This keeps your account safe, and you only need to do it once.`}
        />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitCode(code);
          }}
          noValidate
          className="flex flex-1 flex-col"
        >
          <div>
            <FieldLabel htmlFor="code">6-digit code</FieldLabel>
            <CodeInput id="code" value={code} onChange={setCode} onComplete={submitCode} disabled={isLoading} invalid={Boolean(error)} />
            <FieldError>{error}</FieldError>
            <p className="mt-4 text-14 leading-relaxed text-ink-soft">
              The code works for 10 minutes. Can&apos;t find the email? Check your spam folder.
            </p>
            <div className="mt-4">
              <ResendButton onResend={resendCode} />
            </div>
          </div>
          <AuthActions>
            <PillButton type="submit" size="lg" block disabled={isLoading}>
              {isLoading ? "Checking…" : "Confirm and sign in"}
            </PillButton>
            <OpenEmailLink email={email} />
          </AuthActions>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <AuthTitle
        title="Welcome back"
        reason={
          // The error takes this line's place, so the form doesn't grow.
          error || google.error || apple.error
            ? undefined
            : providers
            ? `Use ${providers}, or your email and password.`
            : "Use your email and password."
        }
      />

      <FormAlert>{error || google.error || apple.error}</FormAlert>
      {providers && (
        <>
          <div className="space-y-3 short:space-y-2">
            {GOOGLE_SIGN_IN_ENABLED && (
              <GoogleButton
                label="Continue with Google"
                busy={google.busy}
                onClick={() => {
                  setError("");
                  google.signIn();
                }}
              />
            )}
            {APPLE_SIGN_IN_ENABLED && (
              <AppleButton
                label="Continue with Apple"
                busy={apple.busy}
                onClick={() => {
                  setError("");
                  apple.signIn();
                }}
              />
            )}
          </div>
          <OrDivider label="or use your email" />
        </>
      )}

      <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col">
        <div className="space-y-5 short:space-y-3">
          <div>
            <FieldLabel htmlFor="email">Email address</FieldLabel>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              aria-invalid={Boolean(error)}
            />
          </div>

          <div className="relative">
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <div className="relative">
              <Input
                id="password"
                type={isPasswordVisible ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                aria-invalid={Boolean(error)}
                className="pr-14"
              />
              <button
                type="button"
                onClick={() => setIsPasswordVisible((v) => !v)}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-card text-ink-soft transition-colors hover:text-ink"
                aria-label={isPasswordVisible ? "Hide password" : "Show password"}
                disabled={isLoading}
              >
                <HugeiconsIcon icon={isPasswordVisible ? EyeOffIcon : EyeIcon} size={18} />
              </button>
            </div>
            <Link
              to="/forgot-password"
              state={{ email: email.trim() }}
              className="mt-3 inline-block text-14 font-semibold text-brand-700 dark:text-brand-300 short:absolute short:right-0 short:top-0 short:mt-0 short:text-13"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <AuthActions>
          <PillButton type="submit" size="lg" block disabled={isLoading}>
            {isLoading ? "Signing in…" : "Sign in"}
          </PillButton>
          <PillLink to="/">I&apos;m new to Karevo</PillLink>
        </AuthActions>
      </form>
    </AuthShell>
  );
};

export default LoginPage;
