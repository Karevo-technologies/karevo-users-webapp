import { ApiError } from "../../lib/api";
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Input } from "../../components/ui/input";
import { HugeiconsIcon } from "@hugeicons/react";
import { EyeIcon, EyeOffIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { BackButton, PillButton } from "../../dashboard/_components/kit";
import { AuthShell, AuthTitle, FieldError, FieldLabel, FormAlert } from "../auth-shell";

/*
 * Sign-up asks one question per screen (design guidelines: "Question"
 * template): name, email, password, then terms. Nothing is sent until the last
 * step, which makes the same single register() call as before.
 */

type Step = "name" | "email" | "password" | "terms";
const STEPS: Step[] = ["name", "email", "password", "terms"];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [step, setStep] = useState<Step>("name");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const index = STEPS.indexOf(step);
  const strength = strengthOf(password);

  function goBack() {
    setFieldError("");
    setSubmitError("");
    if (index === 0) navigate("/login");
    else setStep(STEPS[index - 1]);
  }

  async function handleContinue(e: React.FormEvent) {
    e.preventDefault();
    setFieldError("");
    setSubmitError("");

    if (step === "name") {
      if (!name.trim()) return setFieldError("Enter your full name.");
      return setStep("email");
    }
    if (step === "email") {
      if (!email.trim()) return setFieldError("Enter your email address.");
      if (!EMAIL_RE.test(email)) return setFieldError("That doesn't look like an email address.");
      return setStep("password");
    }
    if (step === "password") {
      if (password.length < 8) return setFieldError("Use at least 8 characters.");
      if (password !== confirmPassword) return setFieldError("The two passwords don't match.");
      return setStep("terms");
    }

    if (!agreed) return setFieldError("Tick the box to agree before creating your account.");
    setIsLoading(true);
    try {
      await register(email, password, name.trim());
      navigate("/dashboard");
    } catch (err) {
      const message =
        err instanceof ApiError ? Object.values(err.fields ?? {})[0] ?? err.message : "We couldn't create your account. Please try again.";
      setSubmitError(message);
      // Send them back to the question the server rejected, if we can tell which.
      if (err instanceof ApiError && err.fields) {
        if (err.fields.email) setStep("email");
        else if (err.fields.password) setStep("password");
        else if (err.fields.name) setStep("name");
      }
    } finally {
      setIsLoading(false);
    }
  }

  const copy: Record<Step, { title: string; reason: string }> = {
    name: { title: "What's your name?", reason: "Use the name on your ID, so clinics can match you to your records." },
    email: { title: "What's your email?", reason: "You'll sign in with it, and we'll tell you there when someone asks to see your records." },
    password: { title: "Create a password", reason: "At least 8 characters. A mix of letters, numbers and symbols is strongest." },
    terms: { title: "One last thing", reason: "Please read and agree to how Karevo handles your health information." },
  };

  return (
    <AuthShell>
      <div className="mb-8 flex items-center gap-4">
        <BackButton onClick={goBack} label={index === 0 ? "Back to sign in" : "Previous question"} />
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
              aria-invalid={Boolean(fieldError)}
            />
            <FieldError>{fieldError}</FieldError>
          </div>
        )}

        {step === "password" && (
          <div className="space-y-5">
            <div>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoFocus
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(fieldError)}
                  className="pr-14"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-card text-ink-soft transition-colors hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <HugeiconsIcon icon={showPassword ? EyeOffIcon : EyeIcon} size={18} />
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
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-invalid={Boolean(fieldError)}
              />
              {password && confirmPassword === password && (
                <p className="mt-2 flex items-center gap-1.5 text-13 text-success">
                  <HugeiconsIcon icon={Tick02Icon} size={16} />
                  Passwords match
                </p>
              )}
            </div>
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

            <div className="mt-8 divide-y divide-cloud rounded-[28px] border border-cloud bg-card px-5">
              <div className="flex justify-between gap-4 py-3.5">
                <span className="text-15 text-ink-soft">Name</span>
                <span className="truncate text-15 font-medium text-ink">{name}</span>
              </div>
              <div className="flex justify-between gap-4 py-3.5">
                <span className="text-15 text-ink-soft">Email</span>
                <span className="truncate text-15 font-medium text-ink">{email}</span>
              </div>
            </div>
          </div>
        )}

        <div className="mt-auto space-y-3 pt-10 lg:mt-10">
          <PillButton type="submit" size="lg" block disabled={isLoading}>
            {step === "terms" ? (isLoading ? "Creating your account…" : "Create my account") : "Continue"}
          </PillButton>
          {index === 0 && (
            <Link
              to="/login"
              className="flex h-14 w-full items-center justify-center rounded-full bg-muted text-16 font-semibold text-brand-700 transition-colors hover:bg-cloud dark:text-brand-300"
            >
              I already have an account
            </Link>
          )}
        </div>
      </form>
    </AuthShell>
  );
};

export default RegisterPage;
