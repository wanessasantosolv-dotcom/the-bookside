"use client";

import { useEffect, useState } from "react";
import { capaSegura } from "@/components/story/Stories";

/*
 * A cor principal de uma capa: a imagem passa pela rota do app (mesma origem),
 * é desenhada num canvas pequeno e as cores são agrupadas; ganha a mais
 * presente, com peso para as mais vivas (o branco do fundo não vence sozinho).
 * Guardada no aparelho para não refazer a conta.
 */

const CHAVE = "bookside-cores-capa-v1";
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

function corPrincipal(img: HTMLImageElement): string | null {
  const w = 24;
  const h = 36;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const grupos = new Map<number, { n: number; peso: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    if (a < 200) continue;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max ? (max - min) / max : 0;
    const luz = (max + min) / 510;
    // quase branco e quase preto valem pouco (fundos e letras)
    const peso = 0.25 + sat * 1.5 - (luz > 0.92 || luz < 0.06 ? 0.2 : 0);
    const k = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const x = grupos.get(k) ?? { n: 0, peso: 0, r: 0, g: 0, b: 0 };
    x.n++;
    x.peso += Math.max(0.05, peso);
    x.r += r;
    x.g += g;
    x.b += b;
    grupos.set(k, x);
  }
  let melhor: { n: number; peso: number; r: number; g: number; b: number } | null = null;
  for (const x of grupos.values()) if (!melhor || x.peso > melhor.peso) melhor = x;
  return melhor ? hex(melhor.r / melhor.n, melhor.g / melhor.n, melhor.b / melhor.n) : null;
}

function calcular(capa: string): Promise<string | null> {
  const ja = pendentes.get(capa);
  if (ja) return ja;
  const p = new Promise<string | null>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      try {
        resolve(corPrincipal(img));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = capaSegura(capa) ?? capa;
  }).then((cor) => {
    guardar(capa, cor);
    pendentes.delete(capa);
    return cor;
  });
  pendentes.set(capa, p);
  return p;
}

/** a cor principal da capa (null enquanto calcula ou se não der) */
export function useCorDaCapa(capa?: string): string | null {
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

/**
 * As cores vivas de um cartão a partir da capa: a cor dela e duas vizinhas, sempre escuras o bastante
 * para o texto creme (contraste de 4,5 ou mais). Capa cinza, branca ou preta não tem cor viva: null.
 */
export function coresVivas(cor: string): { base: string; fundo: string } | null {
  const v = parseInt(cor.slice(1), 16);
  const [r, g, b] = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => x / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (max < 0.12 || d / max < 0.18) return null;
  const h = (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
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
  return { base, fundo: `radial-gradient(70% 95% at 6% 8%, ${viva(h, 0.46)}, transparent 78%), radial-gradient(65% 95% at 98% 4%, ${viva(h + 38, 0.42)}, transparent 76%), radial-gradient(75% 85% at 80% 108%, ${viva(h - 34, 0.42)}, transparent 76%), ${base}` };
}
