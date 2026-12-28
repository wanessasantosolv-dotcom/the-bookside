"use client";

import { useEffect, useState } from "react";
import { urlCapaCache } from "@/components/CapaLivro";

/** o matiz mais forte de cada capa, lido uma vez por visita */
const lidas = new Map<string, number | null>();

function matizDe(img: HTMLImageElement): number | null {
  const c = document.createElement("canvas");
  c.width = 40; c.height = 60;
  const x = c.getContext("2d", { willReadFrequently: true });
  if (!x) return null;
  x.drawImage(img, 0, 0, 40, 60);
  const d = x.getImageData(0, 0, 40, 60).data;
  const peso = new Array<number>(36).fill(0);
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
    const max = Math.max(r, g, b), k = max - Math.min(r, g, b);
    if (k < 0.2) continue;
    const t = max === r ? ((g - b) / k + 6) % 6 : max === g ? (b - r) / k + 2 : (r - g) / k + 4;
    peso[Math.floor(t * 6) % 36] += (k / max) ** 2 * max;
  }
  const maior = Math.max(...peso);
  // capa quase sem cor (preto e branco) não tem matiz
  return maior > 20 ? peso.indexOf(maior) * 10 + 5 : null;
}

const RESERVA = [345, 325, 18, 265, 215];

/** fundo em cores vivas a partir da capa; sem capa legível, uma cor da casa */
export function useFundoVivo(capa: string | undefined, id: string) {
  const [, setVez] = useState(0);
  useEffect(() => {
    if (!capa || lidas.has(capa)) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      let m: number | null = null;
      try { m = matizDe(img); } catch { /* imagem de outra origem sem permissão */ }
      lidas.set(capa, m);
      setVez((v) => v + 1);
    };
    img.src = urlCapaCache(capa) ?? capa;
  }, [capa]);
  let n = 0;
  for (const c of id) n = (n + c.charCodeAt(0)) % RESERVA.length;
  const matiz = (capa ? lidas.get(capa) : null) ?? RESERVA[n];
  // amarelos e verdes são claros demais para letra branca: descem um pouco
  const luz = matiz > 25 && matiz < 200 ? 31 : 42;
  return {
    fundo: `linear-gradient(140deg, hsl(${matiz} 85% ${luz}%), hsl(${(matiz + 345) % 360} 80% ${luz - 12}%))`,
    sombra: `0 14px 30px -14px hsl(${matiz} 80% 30% / .75)`,
  };
}
