import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, MinusSignIcon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { ApiError, fetchFile } from "@/lib/api";
import { stampCanvas } from "./protection";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

/**
 * An attached PDF or photo, drawn page by page into canvases with the
 * watermark painted in. The file is never offered for download, and the
 * pages aren't images the browser can save.
 */
export function FileViewer({ recordId, name, mimeType, watermark, onClose }: { recordId: string; name: string; mimeType: string; watermark: string; onClose: () => void }) {
  const pagesRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [state, setState] = useState<{ status: "loading" | "ready" | "error"; message?: string; pages?: number }>({ status: "loading" });
  const [file, setFile] = useState<ArrayBuffer | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchFile(`/records/${recordId}/attachment`)
      .then((data) => !cancelled && setFile(data))
      .catch((e) => !cancelled && setState({ status: "error", message: e instanceof ApiError ? e.message : "Couldn't open the file. Try again." }));
    return () => {
      cancelled = true;
    };
  }, [recordId]);

  // Draw (and redraw on zoom) at the screen's real resolution.
  useEffect(() => {
    const host = pagesRef.current;
    if (!file || !host) return;
    let cancelled = false;
    const width = Math.min(host.clientWidth || 360, 900) * zoom;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const draw = async () => {
      const canvases: HTMLCanvasElement[] = [];
      if (mimeType === "application/pdf") {
        const pdfjs = await import("pdfjs-dist");
        const worker = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
        pdfjs.GlobalWorkerOptions.workerSrc = worker;
        const doc = await pdfjs.getDocument({ data: file.slice(0), isEvalSupported: false }).promise;
        for (let n = 1; n <= doc.numPages && !cancelled; n++) {
          const page = await doc.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: (width / base.width) * ratio });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          await page.render({ canvasContext: canvas.getContext("2d")!, viewport }).promise;
          canvases.push(canvas);
        }
        void doc.destroy();
      } else {
        const bitmap = await createImageBitmap(new Blob([file], { type: mimeType }));
        const canvas = document.createElement("canvas");
        canvas.width = Math.floor(width * ratio);
        canvas.height = Math.floor((bitmap.height / bitmap.width) * width * ratio);
        canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        canvases.push(canvas);
      }
      if (cancelled) return;
      host.replaceChildren(
        ...canvases.map((canvas, i) => {
          stampCanvas(canvas, watermark);
          canvas.style.width = `${canvas.width / ratio}px`;
          canvas.className = "mx-auto block max-w-none rounded-lg bg-white shadow-sm";
          canvas.setAttribute("aria-label", `${name}, page ${i + 1} of ${canvases.length}`);
          canvas.setAttribute("role", "img");
          return canvas;
        }),
      );
      setState({ status: "ready", pages: canvases.length });
    };
    draw().catch(() => !cancelled && setState({ status: "error", message: "This file couldn't be shown." }));
    return () => {
      cancelled = true;
    };
  }, [file, zoom, mimeType, name, watermark]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label={name} className="kv-protected-area fixed inset-0 z-[300] flex flex-col bg-paper" onContextMenu={(e) => e.preventDefault()}>
      <div className="flex items-center gap-2 border-b border-cloud bg-card px-3 py-2.5 sm:px-5">
        <p className="min-w-0 flex-1 truncate text-15 font-medium text-ink">{name}</p>
        <button type="button" aria-label="Zoom out" disabled={zoom <= MIN_ZOOM} onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - 0.5))} className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-muted disabled:opacity-40">
          <HugeiconsIcon icon={MinusSignIcon} size={18} />
        </button>
        <span className="w-12 text-center text-13 tabular-nums text-ink-soft">{Math.round(zoom * 100)}%</span>
        <button type="button" aria-label="Zoom in" disabled={zoom >= MAX_ZOOM} onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + 0.5))} className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-muted disabled:opacity-40">
          <HugeiconsIcon icon={PlusSignIcon} size={18} />
        </button>
        <button type="button" aria-label="Close" onClick={onClose} className="ml-1 grid h-10 w-10 place-items-center rounded-full bg-muted text-ink">
          <HugeiconsIcon icon={Cancel01Icon} size={18} />
        </button>
      </div>
      <div className="flex-1 overflow-auto overscroll-contain p-3 sm:p-6">
        {state.status === "loading" && <p className="py-16 text-center text-15 text-ink-soft">Opening…</p>}
        {state.status === "error" && <p role="alert" className="py-16 text-center text-15 text-danger">{state.message}</p>}
        <div ref={pagesRef} className="space-y-4" />
        {state.status === "ready" && (
          <p className="pt-4 text-center text-12 text-ink-soft">
            {state.pages === 1 ? "1 page" : `${state.pages} pages`} · View only
          </p>
        )}
      </div>
    </div>
  );
}
