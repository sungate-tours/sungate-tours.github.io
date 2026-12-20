/* Service worker: εγκατάσταση της εφαρμογής οδηγού στο κινητό και ειδοποιήσεις push.
   Δεν κρατά δεδομένα κρατήσεων· όλα έρχονται πάντα ζωντανά από τον server. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});

// Ειδοποιήσεις push: έρχονται και με κλειστή εφαρμογή
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "Sungate Tours", {
    body: d.body || "Νέα ενημέρωση στις κρατήσεις", tag: d.tag, renotify: true, requireInteraction: true,
    icon: "icons/icon-192.png", badge: "icons/icon-192.png", vibrate: [200, 100, 200]
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    const w = ws.find(c => c.url.includes("admin.html"));
    return w ? w.focus() : self.clients.openWindow(new URL("admin.html", self.registration.scope).href);
  }));
});
