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

/* ───── abrir sem internet ─────
   Só guarda o que é do próprio app: telas e arquivos. Nada de /api nem do banco.
   Telas: internet primeiro (para nunca mostrar versão velha); sem sinal, a cópia guardada.
   Arquivos com nome único (/_next/static, fontes, ícones): a cópia guardada primeiro. */
const CAIXA = "bookside-v1";
const FIXOS = /^\/(_next\/static|icons|brand|capas-semana|selos|nas-entrelinhas\/v3|biblioteca\/v2)\//;

async function guardar(pedido, resposta) {
  if (!resposta.ok || resposta.redirected) return;
  const caixa = await caches.open(CAIXA);
  await caixa.put(pedido, resposta);
  const chaves = await caixa.keys();
  if (chaves.length > 300) await Promise.all(chaves.slice(0, chaves.length - 300).map((k) => caixa.delete(k)));
}

self.addEventListener("fetch", (e) => {
  const pedido = e.request;
  const url = new URL(pedido.url);
  if (pedido.method !== "GET" || url.origin !== self.location.origin) return;
  if (FIXOS.test(url.pathname)) {
    e.respondWith(caches.match(pedido).then((c) => c || fetch(pedido).then((r) => {
      e.waitUntil(guardar(pedido, r.clone()));
      return r;
    })));
  } else if (pedido.mode === "navigate") {
    e.respondWith(fetch(pedido).then((r) => {
      e.waitUntil(guardar(pedido, r.clone()));
      return r;
    }).catch(async () => (await caches.match(pedido, { ignoreSearch: true })) || (await caches.match("/inicio")) || Response.error()));
  }
});
