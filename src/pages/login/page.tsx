import { ApiError } from "../../lib/api";
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Input } from "../../components/ui/input";
import { HugeiconsIcon } from "@hugeicons/react";
import { EyeIcon, EyeOffIcon } from "@hugeicons/core-free-icons";
import { PillButton } from "../../dashboard/_components/kit";
import { AuthShell, AuthTitle, FieldLabel, FormAlert } from "../auth-shell";

const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [forgotOpen, setForgotOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() && !password) return setError("Enter your email address and password.");
    if (!email.trim()) return setError("Enter your email address.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email address.");
    if (!password) return setError("Enter your password to sign in.");

    setIsLoading(true);
    try {
      await login(email, password);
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

  return (
    <AuthShell>
      <AuthTitle title="Welcome back" reason="Sign in with the email and password you used to create your Karevo ID." />

      <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col">
        <FormAlert>{error}</FormAlert>

        <div className="space-y-5">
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

          <div>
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
            <button
              type="button"
              onClick={() => setForgotOpen((v) => !v)}
              className="mt-3 text-14 font-semibold text-brand-700 dark:text-brand-300"
            >
              Forgot password?
            </button>
            {forgotOpen && (
              <p className="mt-2 text-14 text-ink-soft">
                Password reset by email isn&apos;t available in the beta yet. Message the Karevo team from the email you
                signed up with and we&apos;ll help you get back in.
              </p>
            )}
          </div>
        </div>

        <div className="mt-auto space-y-3 pt-10 lg:mt-10">
          <PillButton type="submit" size="lg" block disabled={isLoading}>
            {isLoading ? "Signing in…" : "Sign in"}
          </PillButton>
          <Link
            to="/register"
            className="flex h-14 w-full items-center justify-center rounded-full bg-muted text-16 font-semibold text-brand-700 transition-colors hover:bg-cloud dark:text-brand-300"
          >
            I'm new to Karevo
          </Link>
        </div>
      </form>
    </AuthShell>
  );
};

export default LoginPage;
