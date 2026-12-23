/* bookside: recebe as notificações e abre a tela certa ao tocar */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* aviso sem corpo */ }
  e.waitUntil(self.registration.showNotification(d.titulo || "the bookside", {
    body: d.corpo || "",
    icon: "/icons/icon-192.png?v=3",
    data: { url: d.url || "/novidades" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "/novidades", self.location.origin);
  // só abre endereços do próprio app
  const destino = url.origin === self.location.origin ? url.href : self.location.origin;
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(async (abas) => {
    const aba = abas[0];
    if (!aba) return self.clients.openWindow(destino);
    await aba.focus();
    return aba.navigate(destino);
  }));
});
