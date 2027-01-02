/* bookside: recebe as notificações e abre a tela certa ao tocar */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const PLURAL = {
  comentario: (n) => `${n} comentários novos`,
  resposta: (n) => `${n} respostas novas`,
  curtida: (n) => `${n} curtidas novas`,
  seguidor: (n) => `${n} novos seguidores`,
  conjunto: (n) => `${n} novidades nas leituras e desafios`,
  clube: (n) => `${n} novidades no clube`,
  convite: (n) => `${n} convites para clubes`,
};

/* chega uma por vez; de novo no mesmo assunto (mesma "tag"), vira uma só: "3 curtidas novas" */
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* aviso sem corpo */ }
  e.waitUntil((async () => {
    const tag = d.tag || d.tipo || "bookside";
    const antigas = await self.registration.getNotifications({ tag });
    const n = antigas.reduce((soma, a) => soma + (a.data?.n || 1), 0) + 1;
    const junta = n > 1 && PLURAL[d.tipo];
    const titulo = junta ? PLURAL[d.tipo](n) : d.titulo || "the bookside";
    const corpo = junta ? [d.titulo, d.corpo].filter(Boolean).join(": ") : d.corpo || "";
    await self.registration.showNotification(titulo, {
      body: corpo,
      icon: "/icons/icon-192.png?v=3",
      // no Android o sistema pinta de uma cor só o que não é transparente: precisa ser só a estrela
      badge: "/icons/aviso-96.png?v=2",
      tag,
      renotify: true,
      timestamp: Date.now(),
      data: { url: d.url || "/novidades", n, tipo: d.tipo },
    });
    // número no ícone do app (onde o aparelho deixa)
    try {
      const todas = await self.registration.getNotifications();
      if (self.navigator.setAppBadge) await self.navigator.setAppBadge(todas.length);
    } catch { /* sem suporte */ }
  })());
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "/novidades", self.location.origin);
  // só abre endereços do próprio app
  const destino = url.origin === self.location.origin ? url.href : self.location.origin;
  e.waitUntil((async () => {
    try {
      const restam = await self.registration.getNotifications();
      if (restam.length && self.navigator.setAppBadge) await self.navigator.setAppBadge(restam.length);
      else if (self.navigator.clearAppBadge) await self.navigator.clearAppBadge();
    } catch { /* sem suporte */ }
    const abas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const aba = abas[0];
    if (!aba) return self.clients.openWindow(destino);
    await aba.focus();
    return aba.navigate(destino);
  })());
});

/* ───── abrir sem internet ─────
   Só guarda o que é do próprio app: telas, arquivos e capas de livros. Nada dos dados do banco.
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

/* ───── capas ─────
   A capa de um endereço nunca muda, então a cópia do aparelho vale primeiro e aparece na hora.
   Duas origens: as do catálogo, pelo /api/imagem, e as enviadas, no armazenamento público de imagens. */
const CAIXA_CAPAS = "bookside-capas-v1";
const MAX_CAPAS = 1500;
let guardadas = 0;
const ehCapa = (url) => url.origin === self.location.origin
  ? url.pathname === "/api/imagem"
  : url.hostname.endsWith(".supabase.co") && url.pathname.startsWith("/storage/v1/object/public/imagens/");

async function guardarCapa(caixa, endereco, resposta) {
  try {
    await caixa.put(endereco, resposta);
    // confere o limite de vez em quando, e as mais antigas saem
    if (++guardadas % 40 === 0) {
      const chaves = await caixa.keys();
      if (chaves.length > MAX_CAPAS) await Promise.all(chaves.slice(0, chaves.length - MAX_CAPAS).map((k) => caixa.delete(k)));
    }
  } catch { /* sem espaço no aparelho: a capa aparece, só não fica guardada */ }
}

async function capa(e, url) {
  const caixa = await caches.open(CAIXA_CAPAS).catch(() => null);
  const pronta = await caixa?.match(url.href, { ignoreVary: true });
  if (pronta) return pronta;
  // de fora, pede com CORS: dá para conferir se veio mesmo uma imagem antes de guardar
  const r = url.origin === self.location.origin ? await fetch(e.request) : await fetch(url.href, { mode: "cors", credentials: "omit" }).catch(() => fetch(e.request));
  if (caixa && r.ok && (r.headers.get("content-type") || "").startsWith("image/")) e.waitUntil(guardarCapa(caixa, url.href, r.clone()));
  return r;
}

self.addEventListener("fetch", (e) => {
  const pedido = e.request;
  const url = new URL(pedido.url);
  if (pedido.method === "GET" && ehCapa(url)) return e.respondWith(capa(e, url));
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
