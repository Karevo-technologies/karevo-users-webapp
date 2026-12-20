import { api, ApiError, errorMessage } from "../../lib/api";
import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Input } from "../../components/ui/input";
import { BackButton, PillButton } from "../../dashboard/_components/kit";
import { AuthActions, AuthShell, AuthTitle, FieldError, FieldLabel, FormAlert } from "../auth-shell";
import { ConfirmedArt, MailArt } from "../../components/illustrations";
import { CodeInput, NewPasswordFields, OpenEmailLink, ResendButton } from "../auth-inputs";
import { newPasswordProblem } from "../password-rules";

/*
 * Email sign-up, reached from the welcome screen ("/"). One question per
 * screen (design guidelines: "Question" template): name, email, the code we
 * email to prove the address, password, then terms.
 *
 * The code step is the API's sign-up flow: POST /auth/register/start emails a
 * code, POST /auth/register/verify swaps the right code for a one-time
 * signupToken, and POST /auth/register needs that token. The answer to
 * "start" is the same whether or not the address already has an account (its
 * owner gets a "you already have an account" email instead of a code), which
 * is why the copy says "we've sent an email" rather than promising a code.
 */

type Step = "name" | "email" | "code" | "password" | "terms";
const STEPS: Step[] = ["name", "email", "code", "password", "terms"];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normalise = (email: string) => email.trim().toLowerCase();

const RegisterPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { register } = useAuth();
  const [step, setStep] = useState<Step>("name");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  // The address the code proved, and the token for it: changing the email means confirming again.
  const [verified, setVerified] = useState<{ email: string; signupToken: string } | null>(null);
  // Right after the code is accepted, a short "email confirmed" screen before the password.
  const [justConfirmed, setJustConfirmed] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const index = STEPS.indexOf(step);
  const emailConfirmed = verified !== null && verified.email === normalise(email);

  function goTo(next: Step) {
    setFieldError("");
    setSubmitError("");
    setStep(next);
  }

  function goBack() {
    if (step === "password") return goTo("email"); // the code is done; back to the address it proved
    if (index > 0) return goTo(STEPS[index - 1]);
    // First question: back to the screen they came from (welcome or sign-in),
    // or to the welcome screen if they opened this link directly.
    if (location.key !== "default") navigate(-1);
    else navigate("/", { replace: true });
  }

  /** Emails a code to the address. True when it went out. */
  async function sendCode(): Promise<boolean> {
    try {
      await api("/auth/register/start", { method: "POST", body: { email: normalise(email) }, noRetry: true });
      return true;
    } catch (err) {
      setFieldError(errorMessage(err, "We couldn't send the email. Please try again."));
      return false;
    }
  }

  async function verifyCode(value: string) {
    if (value.length !== 6) return setFieldError("Enter the 6-digit code from the email.");
    setIsLoading(true);
    setFieldError("");
    try {
      const { signupToken } = await api<{ signupToken: string }>("/auth/register/verify", {
        method: "POST",
        body: { email: normalise(email), code: value },
        noRetry: true,
      });
      setVerified({ email: normalise(email), signupToken });
      setCode("");
      goTo("password");
      setJustConfirmed(true);
    } catch (err) {
      setFieldError(errorMessage(err, "We couldn't check that code. Please try again."));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleContinue(e: React.FormEvent) {
    e.preventDefault();
    setFieldError("");
    setSubmitError("");

    if (step === "name") {
      if (!name.trim()) return setFieldError("Enter your full name.");
      return goTo("email");
    }
    if (step === "email") {
      if (!email.trim()) return setFieldError("Enter your email address.");
      if (!EMAIL_RE.test(email.trim())) return setFieldError("That doesn't look like an email address.");
      if (emailConfirmed) return goTo("password");
      setIsLoading(true);
      const sent = await sendCode();
      setIsLoading(false);
      if (sent) {
        setCode("");
        goTo("code");
      }
      return;
    }
    if (step === "code") return verifyCode(code);
    if (step === "password") {
      const problem = newPasswordProblem(password, confirmPassword);
      if (problem) return setFieldError(problem);
      return goTo("terms");
    }

    if (!agreed) return setFieldError("Tick the box to agree before creating your account.");
    if (!verified || !emailConfirmed) return goTo("email");
    setIsLoading(true);
    try {
      await register({ name: name.trim(), email: verified.email, password, signupToken: verified.signupToken });
      navigate("/dashboard");
    } catch (err) {
      const message =
        err instanceof ApiError ? Object.values(err.fields ?? {})[0] ?? err.message : "We couldn't create your account. Please try again.";
      setSubmitError(message);
      // Send them back to the question the server rejected, if we can tell which.
      if (err instanceof ApiError && err.fields) {
        if (err.fields.signupToken) {
          setVerified(null); // the confirmation expired: email a fresh code
          setStep("email");
        } else if (err.fields.email) setStep("email");
        else if (err.fields.password) setStep("password");
        else if (err.fields.name) setStep("name");
      }
    } finally {
      setIsLoading(false);
    }
  }

  if (justConfirmed) {
    return (
      <AuthShell art={{ large: true, image: <ConfirmedArt />, title: "Nearly there", text: "Next, a password that only you know. Then your Karevo ID is ready." }}>
        <AuthTitle title="Email confirmed" reason={`${normalise(email)} is yours. Now let's protect your account with a password.`} />
        <AuthActions>
          <PillButton size="lg" block autoFocus onClick={() => setJustConfirmed(false)}>
            Continue
          </PillButton>
        </AuthActions>
      </AuthShell>
    );
  }

  const copy: Record<Step, { title: string; reason: string }> = {
    name: { title: "What's your name?", reason: "Use the name on your ID, so clinics can match you to your records." },
    email: {
      title: "What's your email?",
      reason: "You'll sign in with it, and we'll tell you there when someone asks to see your records. We'll send a code to check it's yours.",
    },
    code: {
      title: "Check your email",
      reason: `We've sent an email to ${normalise(email)}. Enter the 6-digit code from it to confirm the address is yours.`,
    },
    password: { title: "Create a password", reason: "At least 8 characters. A mix of letters, numbers and symbols is strongest." },
    terms: { title: "One last thing", reason: "Please read and agree to how Karevo handles your health information." },
  };

  const buttonLabel: Record<Step, string> = {
    name: "Continue",
    email: isLoading ? "Sending the code…" : "Continue",
    code: isLoading ? "Checking…" : "Confirm",
    password: "Continue",
    terms: isLoading ? "Creating your account…" : "Create my account",
  };

  return (
    <AuthShell
      art={
        step === "code"
          ? { image: <MailArt />, title: "Keep your code to yourself", text: "Only type it on Karevo. We'll never call or message you to ask for it." }
          : undefined
      }
    >
      <div className="mb-8 flex items-center gap-4 short:mb-5">
        <BackButton onClick={goBack} label={index === 0 ? "Back" : "Previous question"} />
        <div className="flex flex-1 gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={index + 1} aria-label="Sign-up progress">
          {STEPS.map((s, i) => (
            <span key={s} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= index ? "bg-brand-600 dark:bg-brand-400" : "bg-cloud"}`} />
          ))}
        </div>
        <span className="text-13 text-ink-soft tabular-nums">
          {index + 1} of {STEPS.length}
        </span>
      </div>

      <AuthTitle title={copy[step].title} reason={copy[step].reason} />

      <form onSubmit={handleContinue} noValidate className="flex flex-1 flex-col">
        <FormAlert>{submitError}</FormAlert>

        {step === "name" && (
          <div>
            <FieldLabel htmlFor="name">Full name</FieldLabel>
            <Input
              id="name"
              autoFocus
              autoComplete="name"
              placeholder="Adaeze Okafor"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(fieldError)}
            />
            <FieldError>{fieldError}</FieldError>
          </div>
        )}

        {step === "email" && (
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
              aria-invalid={Boolean(fieldError)}
            />
            <FieldError>{fieldError}</FieldError>
          </div>
        )}

        {step === "code" && (
          <div>
            <FieldLabel htmlFor="code">6-digit code</FieldLabel>
            <CodeInput id="code" value={code} onChange={setCode} onComplete={verifyCode} disabled={isLoading} invalid={Boolean(fieldError)} />
            <FieldError>{fieldError}</FieldError>
            <p className="mt-4 text-14 leading-relaxed text-ink-soft">
              The code works for 10 minutes. Can&apos;t find the email? Check your spam folder.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <ResendButton onResend={sendCode} />
              <button type="button" onClick={() => goTo("email")} className="text-14 font-semibold text-brand-700 dark:text-brand-300">
                Change email
              </button>
            </div>
          </div>
        )}

        {step === "password" && (
          <div>
            <NewPasswordFields
              password={password}
              confirm={confirmPassword}
              onPasswordChange={setPassword}
              onConfirmChange={setConfirmPassword}
              invalid={Boolean(fieldError)}
            />
            <FieldError>{fieldError}</FieldError>
          </div>
        )}

        {step === "terms" && (
          <div>
            <label className="flex cursor-pointer select-none items-start gap-4">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer rounded-lg accent-brand-600"
              />
              <span className="text-15 leading-relaxed text-ink">
                I've read and agree to Karevo's <span className="font-semibold">Terms of Service</span> and{" "}
                <span className="font-semibold">Privacy Policy</span>. I'm creating this account for myself.
              </span>
            </label>
            <FieldError>{fieldError}</FieldError>

            <div className="mt-8 divide-y divide-cloud rounded-[28px] border border-cloud bg-card px-5 short:mt-5">
              <div className="flex justify-between gap-4 py-3.5">
                <span className="text-15 text-ink-soft">Name</span>
                <span className="truncate text-15 font-medium text-ink">{name}</span>
              </div>
              <div className="flex justify-between gap-4 py-3.5">
                <span className="text-15 text-ink-soft">Email</span>
                <span className="truncate text-15 font-medium text-ink">{normalise(email)}</span>
              </div>
            </div>
          </div>
        )}

        <AuthActions>
          <PillButton type="submit" size="lg" block disabled={isLoading}>
            {buttonLabel[step]}
          </PillButton>
          {step === "code" && <OpenEmailLink email={email} />}
        </AuthActions>
      </form>
    </AuthShell>
  );
};

export default RegisterPage;
