"use client";

import { useEffect, useState, type Ref, type SyntheticEvent } from "react";
import { capaIndisponivel } from "@/lib/validar-capa";

/*
 * O caminho único das capas: um endereço só para cada capa no app inteiro (a mesma imagem
 * nunca baixa duas vezes), a memória das que já abriram (aparecem na hora, sem piscar) e o
 * aquecimento da estante. Quem guarda os arquivos no aparelho é o public/sw.js.
 */

const DO_CATALOGO = ["books.google.com", "books.googleusercontent.com", "covers.openlibrary.org", "archive.org", "mzstatic.com"];

/** As fontes de catálogo usam o cache de imagens do próprio Bookside. */
export function urlCapaCache(capa?: string) {
  if (!capa || capa.startsWith("/") || capa.startsWith("data:") || capa.startsWith("blob:")) return capa;
  try {
    const u = new URL(capa);
    if (!["http:", "https:"].includes(u.protocol)) return capa;
    if (!DO_CATALOGO.some((h) => u.hostname === h || u.hostname.endsWith("." + h))) return capa;
    u.protocol = "https:";
    return "/api/imagem?url=" + encodeURIComponent(u.href);
  } catch { return capa; }
}

/** endereços que já abriram nesta visita, com uma imagem de verdade */
const prontas = new Set<string>();
/** capas que só abrem direto da origem (o nosso cache não conseguiu) */
const diretas = new Set<string>();
/* fica lembrado por uma semana: na próxima visita elas já vão direto, sem perder a viagem pelo nosso cache */
const LEMBRETE = "bookside-capas-diretas-2";
const SEMANA = 7 * 864e5;
let lembrou = false;
function lembrar() {
  if (lembrou || typeof window === "undefined") return;
  lembrou = true;
  try {
    // a lista antiga é de antes de o nosso cache aceitar a Open Library
    localStorage.removeItem("bookside-capas-diretas");
    const g = JSON.parse(localStorage.getItem(LEMBRETE) ?? "null") as { em: number; capas: string[] } | null;
    if (g && Date.now() - g.em < SEMANA) g.capas.forEach((c) => diretas.add(c));
    else localStorage.removeItem(LEMBRETE);
  } catch { /* sem armazenamento */ }
}
function vaiDireto(capa: string) {
  lembrar();
  diretas.add(capa);
  // sem internet tudo falha: isso não diz nada sobre a capa
  if (!navigator.onLine) return;
  try {
    const g = JSON.parse(localStorage.getItem(LEMBRETE) ?? "null") as { em: number } | null;
    localStorage.setItem(LEMBRETE, JSON.stringify({ em: g?.em ?? Date.now(), capas: [...diretas].slice(-400) }));
  } catch { /* sem armazenamento */ }
}

const endereco = (capa?: string) => (capa && diretas.has(capa) ? capa : urlCapaCache(capa));

/** O que uma <img> de capa precisa: endereço, se já pode aparecer e o que fazer se falhar. */
export function useImagemDaCapa(capa: string | undefined, { onFalha, logo = false, emParalelo = false }: {
  onFalha?: (capa: string) => void;
  /** está na parte de cima da tela: não espera a rolagem */
  logo?: boolean;
  /** tenta também a origem, sem esperar o nosso cache */
  emParalelo?: boolean;
} = {}) {
  const [falhou, setFalhou] = useState<string>();
  const [carregada, setCarregada] = useState<string>();
  const [, trocou] = useState(0);
  const src = falhou === capa ? undefined : endereco(capa);
  const naHora = !!src && prontas.has(src);
  const pronta = !!src && (naHora || carregada === src);

  function abriu() {
    if (!src) return;
    prontas.add(src);
    setCarregada(src);
  }
  function falha() {
    if (!capa) return;
    if (src && src !== capa) { vaiDireto(capa); trocou((n) => n + 1); return; }
    setFalhou(capa);
    onFalha?.(capa);
  }
  const confere = (el: HTMLImageElement) => (capaIndisponivel(capa ?? "", el.naturalWidth, el.naturalHeight) ? falha() : abriu());

  useEffect(() => {
    const cache = urlCapaCache(capa);
    if (!emParalelo || !capa || !cache || cache === capa || prontas.has(cache) || diretas.has(capa)) return;
    const img = new Image();
    img.onload = () => {
      if (prontas.has(cache) || capaIndisponivel(capa, img.naturalWidth, img.naturalHeight)) return;
      vaiDireto(capa);
      prontas.add(capa);
      setCarregada(capa);
    };
    img.src = capa;
    return () => { img.onload = null; };
  }, [emParalelo, capa]);

  const ref: Ref<HTMLImageElement> = (el) => {
    // imagem que já veio do cache antes de o React ligar o onLoad não avisa: confere aqui
    if (el?.complete && src && carregada !== src) queueMicrotask(() => confere(el));
  };
  return {
    src,
    pronta,
    img: {
      ref,
      src,
      alt: "",
      loading: naHora || logo ? "eager" as const : "lazy" as const,
      // a que já abriu é pintada junto com a tela, sem um quadro vazio antes
      decoding: naHora ? "sync" as const : "async" as const,
      fetchPriority: logo && emParalelo ? "high" as const : undefined,
      onLoad: (e: SyntheticEvent<HTMLImageElement>) => confere(e.currentTarget),
      onError: falha,
    },
  };
}

// ───────── aquecimento: a estante inteira fica guardada antes de a pessoa abrir ─────────

const pedidas = new Set<string>();
const fila: string[] = [];
let abertas = 0;
const DE_UMA_VEZ = 5;

function puxar() {
  while (abertas < DE_UMA_VEZ && fila.length) {
    const capa = fila.shift()!;
    const src = endereco(capa)!;
    if (prontas.has(src)) continue;
    abertas++;
    const img = new Image();
    const fim = () => { abertas--; puxar(); };
    img.fetchPriority = "low";
    img.onload = () => { if (!capaIndisponivel(capa, img.naturalWidth, img.naturalHeight)) prontas.add(src); fim(); };
    // o nosso cache não conseguiu: a cópia vem da origem, ainda antes de a pessoa abrir a estante
    img.onerror = () => { if (src !== capa && navigator.onLine) { vaiDireto(capa); fila.push(capa); } fim(); };
    img.src = src;
  }
}

/** baixa com calma as capas que ainda não abriram; em internet economizando dados, só as primeiras */
export function aquecerCapas(capas: (string | undefined)[]) {
  lembrar();
  const rede = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const economizar = rede?.saveData || /2g/.test(rede?.effectiveType ?? "");
  for (const capa of capas.slice(0, economizar ? 24 : 800)) {
    if (!capa || capa.startsWith("data:") || pedidas.has(capa)) continue;
    pedidas.add(capa);
    fila.push(capa);
  }
  puxar();
}
