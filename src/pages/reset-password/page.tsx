import React, { useEffect, useState } from "react";
import { api, ApiError, errorMessage } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { PillButton } from "../../dashboard/_components/kit";
import { AuthActions, AuthShell, AuthTitle, FieldError, FormAlert, PillLink } from "../auth-shell";
import { LockArt } from "../../components/illustrations";
import { NewPasswordFields } from "../auth-inputs";
import { newPasswordProblem } from "../password-rules";

/*
 * Opened from the reset email (route /reset-password#token=…). The token sits
 * after "#", which browsers never send to a server, and is wiped from the
 * address bar on arrival so it doesn't linger in history or get shared by
 * accident. Nothing is sent until a new password is submitted, so a mail
 * scanner opening the link can't use it up.
 *
 * Works signed in or out (App.tsx keeps this page mounted across both), since
 * saving a new password signs out every device, this one included.
 */

type View = "form" | "done" | "badLink";

function tokenFromHash(): string {
  return new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
}

export default function ResetPasswordPage() {
  const { isAuthenticated, logout } = useAuth();
  const [token, setToken] = useState(tokenFromHash);
  const [view, setView] = useState<View>(() => (tokenFromHash() ? "form" : "badLink"));
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const clearAddressBar = () => window.history.replaceState(window.history.state, "", window.location.pathname);
    if (window.location.hash) clearAddressBar();

    // Another reset link opened in this tab changes only the part after "#",
    // so the page doesn't reload: start again with the new token.
    function onHashChange() {
      const next = tokenFromHash();
      if (!next) return;
      clearAddressBar();
      setToken(next);
      setPassword("");
      setConfirm("");
      setFieldError("");
      setSubmitError("");
      setView("form");
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldError("");
    setSubmitError("");
    const problem = newPasswordProblem(password, confirm);
    if (problem) return setFieldError(problem);

    setIsLoading(true);
    try {
      await api("/auth/password/reset", { method: "POST", body: { token, newPassword: password }, noRetry: true });
      setPassword("");
      setConfirm("");
      setView("done");
      // Every session was revoked, this one too: drop it locally as well.
      if (isAuthenticated) await logout();
    } catch (err) {
      if (err instanceof ApiError && err.fields?.token) setView("badLink");
      else if (err instanceof ApiError && err.fields?.newPassword) setFieldError(err.fields.newPassword);
      else setSubmitError(errorMessage(err, "We couldn't save your new password. Please try again."));
    } finally {
      setIsLoading(false);
    }
  }

  if (view === "done") {
    return (
      <AuthShell art={{ large: true, image: <LockArt />, title: "Your account is safe", text: "Your old password no longer works anywhere." }}>
        <AuthTitle title="Password changed" reason="You've been signed out on every device. Sign in with your new password." />
        <AuthActions>
          <PillLink to="/login" variant="primary">
            Sign in
          </PillLink>
        </AuthActions>
      </AuthShell>
    );
  }

  if (view === "badLink") {
    return (
      <AuthShell>
        <AuthTitle
          title="This link doesn't work any more"
          reason="Reset links work once, for 30 minutes, and only the newest one you asked for. Ask for a new link and use it from the latest email."
        />
        <AuthActions>
          <PillLink to="/forgot-password" variant="primary">
            Send me a new link
          </PillLink>
          <PillLink to={isAuthenticated ? "/dashboard" : "/login"}>{isAuthenticated ? "Back to Karevo" : "Back to sign in"}</PillLink>
        </AuthActions>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <AuthTitle title="Choose a new password" reason="At least 8 characters, and not one you use anywhere else. Saving it signs you out on every device." />
      <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col">
        <FormAlert>{submitError}</FormAlert>
        <NewPasswordFields
          label="New password"
          password={password}
          confirm={confirm}
          onPasswordChange={setPassword}
          onConfirmChange={setConfirm}
          invalid={Boolean(fieldError)}
        />
        <FieldError>{fieldError}</FieldError>
        <AuthActions>
          <PillButton type="submit" size="lg" block disabled={isLoading}>
            {isLoading ? "Saving…" : "Save new password"}
          </PillButton>
        </AuthActions>
      </form>
    </AuthShell>
  );
}
