import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Download04Icon, FileAttachmentIcon, PrinterIcon } from "@hugeicons/core-free-icons";
import { ApiError, downloadFile, type RecordDetailView, type RecordFieldValue } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { PillButton } from "../_components/kit";
import { formatRecordDate, printDocument } from "./record-meta";
import logoMark from "../../assets/logo-mark.png";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function bySection(fields: RecordFieldValue[]) {
  const out: { name: string; fields: RecordFieldValue[] }[] = [];
  for (const f of fields) {
    const last = out[out.length - 1];
    if (last?.name === f.section) last.fields.push(f);
    else out.push({ name: f.section, fields: [f] });
  }
  return out;
}

/** A template record laid out like the paper form it replaces. */
export function RecordDocument({ record }: { record: RecordDetailView }) {
  const { user } = useAuth();
  const fields = record.fields ?? [];

  return (
    <article className="kv-print rounded-[28px] border border-cloud bg-card p-5 shadow-sm sm:p-8">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-cloud pb-5">
        <div className="min-w-0">
          <p className="text-13 font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-300">{record.issuedBy.name}</p>
          <h2 className="kv-display mt-1 text-[22px] font-bold leading-tight text-ink sm:text-[26px]">{record.title ?? record.template?.name ?? record.type}</h2>
          <p className="mt-1 text-14 text-ink-soft tabular-nums">Issued {formatRecordDate(record.issuedDate)}</p>
        </div>
        <img src={logoMark} alt="" className="h-8 w-8 shrink-0 opacity-90 dark:brightness-0 dark:invert" />
      </header>

      {user && (
        <dl className="grid grid-cols-1 gap-3 border-b border-cloud py-4 sm:grid-cols-2">
          <div>
            <dt className="text-12 text-ink-soft">Patient</dt>
            <dd className="text-15 font-medium text-ink">{user.name}</dd>
          </div>
          {user.karevoId && (
            <div>
              <dt className="text-12 text-ink-soft">Karevo ID</dt>
              <dd className="kv-mono text-15 font-medium text-ink">{user.karevoId}</dd>
            </div>
          )}
        </dl>
      )}

      <div className="space-y-6 pt-5">
        {bySection(fields).map((section) => (
          <section key={section.name} className="break-inside-avoid">
            <h3 className="mb-3 text-12 font-semibold uppercase tracking-wider text-ink-soft">{section.name}</h3>
            <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              {section.fields.map((f) => (
                <div key={f.key} className={f.value.length > 60 || f.value.includes("\n") ? "sm:col-span-2" : undefined}>
                  <dt className="text-13 text-ink-soft">{f.label}</dt>
                  <dd className="mt-0.5 whitespace-pre-line break-words text-15 leading-relaxed text-ink">
                    {DATE.test(f.value) ? formatRecordDate(f.value) : f.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <footer className="mt-8 border-t border-cloud pt-4 text-12 text-ink-soft">
        Sent through Karevo by {record.issuedBy.name} · Reference {record.id.toUpperCase()}
      </footer>
    </article>
  );
}

function fileSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** The organisation's own file, for the patient to download. */
export function RecordFile({ record }: { record: RecordDetailView }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!record.attachment) return null;
  const { name, mimeType, size } = record.attachment;
  const kind = mimeType === "application/pdf" ? "PDF" : "Photo";

  return (
    <section className="rounded-[28px] border border-cloud bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
          <HugeiconsIcon icon={FileAttachmentIcon} size={22} strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-15 font-medium text-ink">{name}</p>
          <p className="text-13 text-ink-soft">
            {kind} · {fileSize(size)} · from {record.issuedBy.name}
          </p>
        </div>
        <PillButton
          variant="secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              await downloadFile(`/records/${record.id}/attachment`, name);
            } catch (e) {
              setError(e instanceof ApiError ? e.message : "Couldn't download the file. Try again.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <HugeiconsIcon icon={Download04Icon} size={16} strokeWidth={1.9} />
          {busy ? "Downloading…" : "Download"}
        </PillButton>
      </div>
      {error && <p role="alert" className="mt-2 text-13 text-danger">{error}</p>}
    </section>
  );
}

export function PrintButton() {
  return (
    <PillButton variant="secondary" onClick={printDocument}>
      <HugeiconsIcon icon={PrinterIcon} size={16} strokeWidth={1.9} />
      Save as PDF or print
    </PillButton>
  );
}
