import { useMemo, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { FileAttachmentIcon, ViewIcon } from "@hugeicons/core-free-icons";
import type { RecordDetailView, RecordFieldValue } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { PillButton } from "../_components/kit";
import { formatRecordDate } from "./record-meta";
import { watermarkBackground, watermarkText } from "./protection";
import { FileViewer } from "./file-viewer";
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

function useWatermark() {
  const { user } = useAuth();
  return useMemo(() => watermarkText(user?.name, user?.karevoId), [user?.name, user?.karevoId]);
}

/** A template record laid out like the paper form it replaces. View only, watermarked. */
export function RecordDocument({ record }: { record: RecordDetailView }) {
  const { user } = useAuth();
  const watermark = useWatermark();
  const fields = record.fields ?? [];

  return (
    <article
      className="kv-protected-area relative overflow-hidden rounded-[28px] border border-cloud bg-card p-5 shadow-sm sm:p-8"
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: watermarkBackground(watermark) }} />
      <header className="relative flex flex-wrap items-start justify-between gap-3 border-b border-cloud pb-5">
        <div className="min-w-0">
          <p className="text-13 font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-300">{record.issuedBy.name}</p>
          <h2 className="kv-display mt-1 text-[22px] font-bold leading-tight text-ink sm:text-[26px]">{record.title ?? record.template?.name ?? record.type}</h2>
          <p className="mt-1 text-14 text-ink-soft tabular-nums">Issued {formatRecordDate(record.issuedDate)}</p>
        </div>
        <img src={logoMark} alt="" draggable={false} className="h-8 w-8 shrink-0 opacity-90 dark:brightness-0 dark:invert" />
      </header>

      {user && (
        <dl className="relative grid grid-cols-1 gap-3 border-b border-cloud py-4 sm:grid-cols-2">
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

      <div className="relative space-y-6 pt-5">
        {bySection(fields).map((section) => (
          <section key={section.name}>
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

      <footer className="relative mt-8 border-t border-cloud pt-4 text-12 text-ink-soft">
        Sent through Karevo by {record.issuedBy.name} · Reference {record.id.toUpperCase()} · View only
      </footer>
    </article>
  );
}

function fileSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** The organisation's own file. It opens inside Karevo, view only. */
export function RecordFile({ record }: { record: RecordDetailView }) {
  const [open, setOpen] = useState(false);
  const watermark = useWatermark();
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
        <PillButton variant="secondary" onClick={() => setOpen(true)}>
          <HugeiconsIcon icon={ViewIcon} size={16} strokeWidth={1.9} />
          View
        </PillButton>
      </div>
      {open && <FileViewer recordId={record.id} name={name} mimeType={mimeType} watermark={watermark} onClose={() => setOpen(false)} />}
    </section>
  );
}
