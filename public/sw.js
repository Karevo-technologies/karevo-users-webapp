/*
 * Karevo's service worker. It only does push alerts: it shows record requests
 * and new sign-ins as notifications, and opens the right screen when one is
 * tapped. There is deliberately no fetch handler, so the app always loads fresh
 * from the network and nothing is cached here.
 */
const HOME = "/dashboard/home";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

/** A path on this site only: a push can never send someone to another site. */
function sameSitePath(url) {
  try {
    const u = new URL(url || HOME, self.location.origin);
    return u.origin === self.location.origin ? u.pathname + u.search + u.hash : HOME;
  } catch {
    return HOME;
  }
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const tag = typeof data.tag === "string" && data.tag ? data.tag : undefined;
  event.waitUntil(
    self.registration.showNotification(typeof data.title === "string" && data.title ? data.title : "Karevo", {
      body: typeof data.body === "string" ? data.body : "",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      tag,
      // A second alert with the same tag (another sign-in) replaces the first and still buzzes.
      renotify: Boolean(tag),
      data: { url: sameSitePath(data.url) },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = sameSitePath(event.notification.data && event.notification.data.url);
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (open) {
        await open.focus();
        // The open app moves to the screen itself, without a reload.
        open.postMessage({ type: "karevo:navigate", url });
        return;
      }
      await self.clients.openWindow(url);
    })(),
  );
});
