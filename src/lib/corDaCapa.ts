"use client";

import { useEffect, useState } from "react";
import { capaSegura } from "@/components/story/Stories";

/*
 * A cor principal de uma capa: a imagem passa pela rota do app (mesma origem),
 * é desenhada num canvas pequeno e vale a cor que mais se enxerga nela, não a
 * de mais pontos: uma capa verde com fundo preto é verde.
 * Guardada no aparelho para não refazer a conta.
 */

const CHAVE = "bookside-cores-capa-v4";
const memoria = new Map<string, string | null>();
const pendentes = new Map<string, Promise<string | null>>();

function lerGuardadas(): Record<string, string | null> {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? "{}");
  } catch {
    return {};
  }
}

function guardar(capa: string, cor: string | null) {
  memoria.set(capa, cor);
  try {
    const todas = lerGuardadas();
    todas[capa] = cor;
    // não deixa crescer sem limite
    const chaves = Object.keys(todas);
    if (chaves.length > 600) for (const k of chaves.slice(0, chaves.length - 600)) delete todas[k];
    localStorage.setItem(CHAVE, JSON.stringify(todas));
  } catch {
    /* sem armazenamento */
  }
}

const hex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

/** até três cores, da mais forte para a mais fraca, separadas por vírgula */
function coresDaImagem(img: HTMLImageElement): string | null {
  const w = 24;
  const h = 36;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const total = data.length / 4;
  // a cor que a gente enxerga na capa: os pontos coloridos se juntam por matiz e ganha o grupo mais forte
  const matizes = new Map<number, { n: number; peso: number; q: number; r: number; g: number; b: number }>();
  // sem cor de verdade (preto, branco, cinza), vale o tom mais presente
  const tons = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    if (a < 200) continue;
    const t = Math.floor((r + g + b) / 3) >> 5;
    const y = tons.get(t) ?? { n: 0, r: 0, g: 0, b: 0 };
    y.n++; y.r += r; y.g += g; y.b += b;
    tons.set(t, y);
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    const croma = d / 255;
    if (croma < 0.14) continue;
    const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    const k = Math.round(h * 2) % 12;
    const x = matizes.get(k) ?? { n: 0, peso: 0, q: 0, r: 0, g: 0, b: 0 };
    const q = croma * croma;
    x.n++; x.peso += croma ** 1.5; x.q += q; x.r += r * q; x.g += g * q; x.b += b * q;
    matizes.set(k, x);
  }
  const vivas = [...matizes.entries()]
    .filter(([, x]) => x.n / total >= 0.07 && x.peso / total >= 0.012)
    .sort((a, b) => b[1].peso - a[1].peso);
  // vizinhas demais contam como a mesma cor
  const escolhidas: typeof vivas = [];
  for (const v of vivas) if (escolhidas.length < 3 && escolhidas.every(([k]) => Math.min((k - v[0] + 12) % 12, (v[0] - k + 12) % 12) > 1)) escolhidas.push(v);
  if (escolhidas.length) return escolhidas.map(([, x]) => hex(x.r / x.q, x.g / x.q, x.b / x.q)).join(",");
  let tomMaior: { n: number; r: number; g: number; b: number } | null = null;
  for (const y of tons.values()) if (!tomMaior || y.n > tomMaior.n) tomMaior = y;
  return tomMaior ? hex(tomMaior.r / tomMaior.n, tomMaior.g / tomMaior.n, tomMaior.b / tomMaior.n) : null;
}

function calcular(capa: string): Promise<string | null> {
  const ja = pendentes.get(capa);
  if (ja) return ja;
  const ler = (src: string) =>
    new Promise<string | null | undefined>((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          resolve(coresDaImagem(img));
        } catch {
          resolve(undefined);
        }
      };
      img.onerror = () => resolve(undefined);
      img.src = src;
    });
  const rota = capaSegura(capa) ?? capa;
  // pela rota do app; se ela não trouxer a imagem, direto da origem
  const p = ler(rota).then(async (pela) => (pela === undefined && rota !== capa ? ler(capa) : pela)).then((lida) => {
    const cor = lida ?? null;
    // uma falha de rede não fica guardada: tenta de novo na próxima visita
    if (lida === undefined) memoria.set(capa, cor);
    else guardar(capa, cor);
    pendentes.delete(capa);
    return cor;
  });
  pendentes.set(capa, p);
  return p;
}

/** a cor principal da capa (null enquanto calcula ou se não der) */
export function useCorDaCapa(capa?: string): string | null {
  return useCores(capa)?.split(",")[0] ?? null;
}

/** as cores da capa separadas por vírgula, a principal primeiro (null enquanto calcula ou se não der) */
export function useCores(capa?: string): string | null {
  const [cor, setCor] = useState<string | null>(() => (capa ? memoria.get(capa) ?? null : null));
  useEffect(() => {
    if (!capa) return;
    if (memoria.has(capa)) return setCor(memoria.get(capa) ?? null);
    const guardada = lerGuardadas()[capa];
    if (guardada !== undefined) {
      memoria.set(capa, guardada);
      return setCor(guardada);
    }
    let vivo = true;
    calcular(capa).then((c) => {
      if (vivo) setCor(c);
    });
    return () => {
      vivo = false;
    };
  }, [capa]);
  return cor;
}

/** a cor do texto que dá leitura sobre um fundo */
export function tintaSobre(fundo: string) {
  const n = parseInt(fundo.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.6 ? "#2B1420" : "#FBF6EF";
}

/** escurece (q < 0) ou clareia (q > 0) uma cor */
export function tom(cor: string, q: number) {
  const n = parseInt(cor.slice(1), 16);
  const ajusta = (v: number) => (q < 0 ? v * (1 + q) : v + (255 - v) * q);
  return hex(ajusta((n >> 16) & 255), ajusta((n >> 8) & 255), ajusta(n & 255));
}

/** no modo escuro: a cor da capa vira um fundo fundo e calmo (pouca saturação), sem lama amarelada */
export function fundoEscuroSuave(cor: string) {
  const n = parseInt(cor.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h /= 6;
  const s = 0.22, l = 0.2;
  const q = l + s - l * s, p = 2 * l - q;
  const f = (t: number) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return hex(f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255);
}

const luminancia = (r: number, g: number, b: number) => {
  const f = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

/** quanto uma cor é viva: 0 é cinza, branco ou preto */
export function croma(cor: string) {
  const n = parseInt(cor.slice(1), 16);
  const v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (Math.max(...v) - Math.min(...v)) / 255;
}

function matizDe(cor: string) {
  const n = parseInt(cor.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  return d ? (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0;
}

/**
 * O fundo vivo de um cartão com as cores da própria capa, sempre escuras o bastante para o texto creme
 * (contraste de 4,5 ou mais). Capa cinza, branca ou preta não tem cor viva: null.
 */
export function coresVivas(cores: string): { base: string; fundo: string } | null {
  const matizes = cores.split(",").filter((c) => croma(c) >= 0.12).map(matizDe);
  if (!matizes.length) return null;
  // amarelo e laranja escurecidos viram marrom: se a capa tem outra cor, ela é que manda no fundo
  const barro = (h: number) => h >= 25 && h <= 85;
  matizes.sort((a, b) => Number(barro(a)) - Number(barro(b)));
  const [h, dois = barro(h) ? h - 32 : h + 34, tres = barro(h) ? h - 52 : h - 30] = matizes;
  const viva = (matiz: number, luz: number) => {
    const s = 0.72;
    for (let l = luz; ; l -= 0.02) {
      const a = s * Math.min(l, 1 - l);
      const c = (n: number) => { const k = (n + (((matiz % 360) + 360) % 360) / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
      const rgb = [c(0), c(8), c(4)] as const;
      if (luminancia(...rgb) <= 0.14 || l < 0.12) return hex(rgb[0] * 255, rgb[1] * 255, rgb[2] * 255);
    }
  };
  const base = viva(h, 0.24);
  return { base, fundo: `radial-gradient(70% 95% at 6% 8%, ${viva(h, 0.46)}, transparent 78%), radial-gradient(65% 95% at 98% 4%, ${viva(dois, 0.42)}, transparent 76%), radial-gradient(75% 85% at 80% 108%, ${viva(tres, 0.42)}, transparent 76%), ${base}` };
}
