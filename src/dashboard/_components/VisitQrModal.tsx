import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { api, ApiError, type VisitQrView } from "@/lib/api";
import { useAuth } from "../../context/AuthContext";

/**
 * In-person visit: the patient shows this QR and the clinic scans it
 * (POST /org/visits). Codes last 5 minutes and a new one cancels the old.
 * Keep it mounted: the code lives in VisitQrBody, which the dialog only
 * renders while open (and while it slides closed).
 */
export function VisitQrModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <VisitQrBody />
      </DialogContent>
    </Dialog>
  );
}

function VisitQrBody() {
  const { user } = useAuth();
  const [now, setNow] = useState(() => Date.now());

  // A fresh code each time the modal opens: this body unmounts after each close,
  // and gcTime 0 drops the code with it. Never served from cache.
  const {
    data: qr,
    error: err,
    isFetching: loading,
    refetch: generate,
  } = useQuery({
    queryKey: ["visit-qr"],
    queryFn: () => api<VisitQrView>("/me/visit-qr", { method: "POST" }),
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const error = err
    ? err instanceof ApiError && err.code === "NIN_NOT_VERIFIED"
      ? "Your NIN is still being verified. You can show a visit QR once it's verified."
      : err.message
    : null;

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const secondsLeft = qr ? Math.max(0, Math.floor((new Date(qr.expiresAt).getTime() - now) / 1000)) : 0;
  const expired = !!qr && secondsLeft === 0;
  const mmss = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;

  return (
    <>
      <DialogHeader>
        <DialogTitle>Visit QR code</DialogTitle>
        <DialogDescription>
          Show this to the front desk. They scan it to check you in and link your Karevo ID.
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col items-center gap-4 py-2">
        {loading ? (
          <div className="flex h-[232px] w-[232px] items-center justify-center rounded-2xl bg-muted">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-[color:var(--kv-brand)]" />
          </div>
        ) : error ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-center text-13 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
            {error}
          </p>
        ) : qr ? (
          <>
            <div className={`rounded-2xl bg-white p-4 ${expired ? "opacity-20" : ""}`}>
              <QRCodeSVG value={qr.code} size={200} level="M" />
            </div>
            <p className="kv-mono text-13 text-muted-foreground">
              {expired ? "Code expired" : `Expires in ${mmss}`} · {user?.karevoId}
            </p>
            {!expired && (
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(qr.code)}
                className="max-w-full truncate rounded-lg border border-border px-3 py-1.5 font-mono text-11 text-muted-foreground hover:bg-muted"
                title="Copy code (if the clinic can't scan)"
              >
                Copy code · {qr.code.slice(0, 14)}…
              </button>
            )}
          </>
        ) : null}

        {(expired || error) && !loading && (
          <Button onClick={() => generate()} style={{ backgroundColor: "var(--kv-brand)" }} className="text-white">
            {error ? "Try again" : "Get a new code"}
          </Button>
        )}
      </div>
    </>
  );
}
