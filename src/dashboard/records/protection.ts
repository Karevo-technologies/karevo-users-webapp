import { useEffect } from "react";

/**
 * Records are view-only in the patient app: no download, print, save or copy.
 * A web page can't stop a screenshot (the device takes it, not the page), so
 * every record also carries a watermark naming the patient and the time: a
 * leaked screenshot shows whose it was.
 */

/** "Bola Ade · KV-1234-5678-9012 · 21 Dec 2026, 17:10" */
export function watermarkText(name: string | undefined, karevoId: string | undefined | null) {
  const when = new Date().toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  return [name, karevoId, when].filter(Boolean).join(" · ");
}

/**
 * While a record is open: printing shows nothing, the save and print
 * shortcuts do nothing, and the record blurs when the app is in the
 * background (so the phone's app switcher doesn't keep a picture of it).
 */
export function useRecordProtection() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("kv-protected");
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && (key === "p" || key === "s")) e.preventDefault();
    };
    const onVisibility = () => root.classList.toggle("kv-page-hidden", document.visibilityState === "hidden");
    const onBlur = () => root.classList.add("kv-page-hidden");
    const onFocus = () => root.classList.remove("kv-page-hidden");
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      root.classList.remove("kv-protected", "kv-page-hidden");
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, []);
}

/** Draws the watermark into a canvas, so it is part of the picture itself. */
export function stampCanvas(canvas: HTMLCanvasElement, text: string) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const size = Math.max(14, Math.round(canvas.width / 38));
  ctx.save();
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.fillStyle = "rgba(59, 0, 197, 0.13)";
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(-Math.PI / 6);
  const step = size * 7;
  const span = Math.hypot(canvas.width, canvas.height);
  const width = ctx.measureText(text).width + size * 4;
  for (let y = -span / 2; y < span / 2; y += step) {
    for (let x = -span / 2 - ((y / step) % 2 ? width / 2 : 0); x < span / 2; x += width) ctx.fillText(text, x, y);
  }
  ctx.restore();
}

/** The same watermark for HTML content, as a repeating background image. */
export function watermarkBackground(text: string) {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const w = Math.max(320, text.length * 8 + 80);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="170"><text x="0" y="110" transform="rotate(-24 ${w / 2} 85)" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="rgba(59,0,197,0.10)">${esc}</text></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
