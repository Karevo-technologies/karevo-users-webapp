import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, errorMessage, type LegalVersion } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { PillButton } from "./kit";

const NAME = { terms: "Terms of Service", privacy: "Privacy Policy" } as const;

/**
 * When Karevo publishes a new Terms of Service or Privacy Policy, patients are
 * asked to accept it before carrying on. It can't be dismissed: the only other
 * way out is signing out.
 */
export function TermsPrompt() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: ["legal"], queryFn: () => api<LegalVersion[]>("/legal"), staleTime: 5 * 60_000 });
  const [open, setOpen] = useState<string | null>(null);
  const pending = (status.data ?? []).filter((v) => !v.acceptedAt);
  const accept = useMutation({
    mutationFn: () => api<LegalVersion[]>("/legal/accept", { method: "POST", body: { versionIds: pending.map((v) => v.id) } }),
    onSuccess: (next) => queryClient.setQueryData(["legal"], next),
    // A newer version was published meanwhile: show that one.
    onError: (e) => e instanceof ApiError && e.status === 409 && status.refetch(),
  });

  if (!pending.length) return null;
  const names = pending.map((v) => NAME[v.document]).join(" and ");

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-[#15122b]/40 dark:bg-black/60" aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-title"
        className="relative max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-card p-6 pb-8 shadow-2xl sm:rounded-[28px] sm:pb-6"
      >
        <h2 id="terms-title" className="kv-display text-18 font-bold text-ink">
          We&apos;ve updated our {names}
        </h2>
        <p className="mt-1 text-14 text-ink-soft">Please read what changed and accept to keep using Karevo.</p>
        <div className="mt-4 space-y-3">
          {pending.map((v) => (
            <div key={v.id} className="rounded-2xl border border-cloud p-4">
              <p className="text-15 font-semibold text-ink">
                {NAME[v.document]} {v.version}
              </p>
              <p className="text-13 text-ink-soft">Published {new Date(v.publishedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
              <p className="mt-2 text-14 text-ink">{v.summary}</p>
              <button
                type="button"
                className="mt-2 text-14 font-semibold text-brand-700 underline-offset-4 hover:underline dark:text-brand-300"
                onClick={() => setOpen(open === v.id ? null : v.id)}
              >
                {open === v.id ? "Hide the full text" : "Read the full text"}
              </button>
              {open === v.id && <div className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl bg-muted p-3 text-14 text-ink">{v.body}</div>}
            </div>
          ))}
        </div>
        {accept.isError && (
          <p role="alert" className="mt-4 rounded-2xl bg-danger-soft p-3 text-14 text-danger">
            {errorMessage(accept.error)}
          </p>
        )}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <PillButton
            variant="secondary"
            onClick={async () => {
              await logout();
              navigate("/login", { replace: true });
            }}
          >
            Sign out
          </PillButton>
          <PillButton onClick={() => accept.mutate()} disabled={accept.isPending}>
            {accept.isPending ? "Saving…" : "I accept"}
          </PillButton>
        </div>
      </div>
    </div>
  );
}
