/*
 * Push alerts on this browser or installed app (backend D-45): a record request
 * or a new sign-in pops up as a notification even when Karevo is closed.
 *
 * public/sw.js shows them. Each browser subscribes on its own, so the switch
 * means "on this device". iPhones and iPads only allow it once Karevo is added
 * to the Home Screen (iOS 16.4 and later).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "./api";

export type PushStatus =
  | "loading"
  | "unsupported" // this browser can't do push
  | "needs-install" // iPhone or iPad, not opened from the Home Screen
  | "unavailable" // push isn't switched on for Karevo yet (no server key)
  | "blocked" // notifications were refused; only the browser's settings undo that
  | "off"
  | "on";

/** Opened from the Home Screen or as an installed app, not in a browser tab. */
export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  const ua = navigator.userAgent;
  // iPadOS asks for desktop sites and says "Macintosh"; touch gives it away.
  return /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function pushSupported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

/** Registers public/sw.js. Safe to call more than once. */
export function registerServiceWorker(): void {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/sw.js").catch(() => {
    /* private windows and some browsers refuse; push just stays unavailable */
  });
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = base64url + "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

function sameKey(sub: PushSubscription, publicKey: string): boolean {
  const current = sub.options.applicationServerKey;
  if (!current) return false;
  const a = new Uint8Array(current);
  const b = keyBytes(publicKey);
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

async function saveSubscription(sub: PushSubscription): Promise<void> {
  const { endpoint, keys } = sub.toJSON();
  await api<void>("/me/push/subscriptions", {
    method: "POST",
    body: { endpoint, keys: { p256dh: keys?.p256dh, auth: keys?.auth } },
  });
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | undefined> {
  return Promise.race([p, new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), ms))]);
}

/**
 * Stops push alerts on this browser. Signing out on purpose calls it, so a
 * shared computer stops showing someone's alerts; sign-outs for inactivity
 * don't, or alerts would stop within minutes. Never throws.
 */
export async function stopPushHere(): Promise<void> {
  try {
    if (!pushSupported()) return;
    const registration = await withTimeout(navigator.serviceWorker.getRegistration(), 2000);
    const sub = registration ? await registration.pushManager.getSubscription() : null;
    if (!sub) return;
    await withTimeout(api<void>("/me/push/unsubscribe", { method: "POST", body: { endpoint: sub.endpoint }, noRetry: true }), 4000).catch(() => undefined);
    await sub.unsubscribe().catch(() => undefined);
  } catch {
    /* signing out matters more */
  }
}

type DeviceState = { kind: Exclude<PushStatus, "on" | "off"> } | { kind: "ready"; subscribed: boolean };

/**
 * Chrome's private windows can't subscribe and may never answer (it can't be
 * detected beforehand), and some browsers switch their push service off.
 */
const SUBSCRIBE_TIMEOUT_MS = 20_000;
/** A failure written for the person (the switch shows it as is). */
export class PushError extends Error {}

const CANT_SUBSCRIBE = "This browser couldn't turn on notifications. Private windows can't get them: try a normal window or another browser.";

export type TurnOnResult = "on" | "blocked" | "dismissed";

/**
 * This device's push state and the two actions behind the switch.
 * `accountOn` is the account's notifyPush preference; turning push on here
 * sets it too (`enableAccount`).
 */
export function usePushAlerts({ accountOn, enableAccount }: { accountOn: boolean | undefined; enableAccount: () => Promise<unknown> }) {
  const [device, setDevice] = useState<DeviceState>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const registration = useRef<ServiceWorkerRegistration | null>(null);
  const serverKey = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const settle = (next: DeviceState) => !cancelled && setDevice(next);
    (async () => {
      if (isIos() && !isStandalone()) return settle({ kind: "needs-install" });
      if (!pushSupported()) return settle({ kind: "unsupported" });
      try {
        registerServiceWorker();
        const [{ publicKey }, reg] = await Promise.all([
          api<{ publicKey: string | null }>("/me/push"),
          withTimeout(navigator.serviceWorker.ready, 8000),
        ]);
        if (!publicKey) return settle({ kind: "unavailable" });
        if (!reg) return settle({ kind: "unsupported" });
        registration.current = reg;
        serverKey.current = publicKey;
        if (Notification.permission === "denied") return settle({ kind: "blocked" });

        let sub = await reg.pushManager.getSubscription();
        // Made with an older server key: it can't receive anything, so start over.
        if (sub && !sameKey(sub, publicKey)) {
          await sub.unsubscribe().catch(() => undefined);
          sub = null;
        }
        if (sub && Notification.permission === "granted") {
          // The server may have dropped it (it keeps the newest few per person); save it again.
          saveSubscription(sub).catch(() => undefined);
          return settle({ kind: "ready", subscribed: true });
        }
        settle({ kind: "ready", subscribed: false });
      } catch {
        settle({ kind: "unsupported" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /** Call straight from the tap: browsers only show the permission prompt for a fresh tap. */
  const turnOn = useCallback(async (): Promise<TurnOnResult> => {
    const reg = registration.current;
    const key = serverKey.current;
    if (!reg || !key) throw new PushError("Notifications aren't ready on this device yet. Try again in a moment.");
    setBusy(true);
    try {
      let sub: PushSubscription;
      try {
        // Asks for permission first if needed; no await before this line, so it counts as the tap.
        const subscribed = await withTimeout(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) }), SUBSCRIBE_TIMEOUT_MS);
        if (!subscribed) throw new PushError(CANT_SUBSCRIBE);
        sub = subscribed;
      } catch {
        if (Notification.permission === "denied") {
          setDevice({ kind: "blocked" });
          return "blocked";
        }
        if (Notification.permission === "default") return "dismissed";
        throw new PushError(CANT_SUBSCRIBE);
      }
      try {
        await saveSubscription(sub);
      } catch (e) {
        await sub.unsubscribe().catch(() => undefined);
        throw e;
      }
      if (!accountOn) await enableAccount();
      setDevice({ kind: "ready", subscribed: true });
      return "on";
    } finally {
      setBusy(false);
    }
  }, [accountOn, enableAccount]);

  const turnOff = useCallback(async () => {
    const reg = registration.current;
    if (!reg) return;
    setBusy(true);
    try {
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        // If this call fails the push service still reports the address gone, and the server forgets it.
        await api<void>("/me/push/unsubscribe", { method: "POST", body: { endpoint: sub.endpoint } }).catch(() => undefined);
        await sub.unsubscribe();
      }
      setDevice({ kind: "ready", subscribed: false });
    } finally {
      setBusy(false);
    }
  }, []);

  const status: PushStatus =
    device.kind !== "ready" ? device.kind : accountOn === undefined ? "loading" : device.subscribed && accountOn ? "on" : "off";

  return { status, busy, turnOn, turnOff };
}

/** Tapping a notification while Karevo is open moves the app to that screen (sent by sw.js). */
export function useNotificationTaps(): void {
  const navigate = useNavigate();
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const onMessage = (e: MessageEvent) => {
      const data = e.data as { type?: unknown; url?: unknown } | null;
      if (data?.type !== "karevo:navigate" || typeof data.url !== "string") return;
      if (!data.url.startsWith("/") || data.url.startsWith("//")) return;
      navigate(data.url);
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [navigate]);
}
