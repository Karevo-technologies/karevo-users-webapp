import { GOOGLE_SIGN_IN_ENABLED, useGoogleSignIn } from "../../lib/google";
import { APPLE_SIGN_IN_ENABLED, useAppleSignIn } from "../../lib/apple";
import { AppleButton, AuthShell, AuthTitle, FormAlert, GoogleButton, PillLink } from "../auth-shell";

/**
 * The front door for logged-out visitors (route "/"), after N26's welcome
 * screen: photos, then continue with Google (signs in or signs up), sign up
 * with email, or sign in.
 * Returning users who sign out or open a dashboard link go straight to
 * /login instead (see App.tsx).
 */
export default function WelcomePage() {
  const google = useGoogleSignIn();
  const apple = useAppleSignIn();

  return (
    <AuthShell
      hero={{
        title: "Your health, in your hands.",
        subtitle: "One Karevo ID for your records, prescriptions and clinic visits.",
      }}
    >
      <div className="hidden lg:block">
        <AuthTitle
          title="Welcome to Karevo"
          reason="One ID for your records, prescriptions and clinic visits. Creating yours takes about a minute."
        />
      </div>
      <FormAlert>{google.error || apple.error}</FormAlert>
      <div className="space-y-3">
        {GOOGLE_SIGN_IN_ENABLED && <GoogleButton label="Continue with Google" busy={google.busy} onClick={google.signIn} />}
        {APPLE_SIGN_IN_ENABLED && <AppleButton label="Continue with Apple" busy={apple.busy} onClick={apple.signIn} />}
        <PillLink to="/register" variant="primary">
          Open an account
        </PillLink>
        <PillLink to="/login">I already have an account</PillLink>
      </div>
      <p className="mt-5 text-center text-12 leading-relaxed text-ink-soft">
        By continuing, you agree to Karevo&apos;s Terms of Service and Privacy Policy.
      </p>
    </AuthShell>
  );
}
