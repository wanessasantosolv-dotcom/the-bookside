import artes from "@/lib/clube-artes.json";
import type { Opcao } from "@/lib/identidade";

/* As estampas e os selos de cada tema do clube. Os arquivos ficam em public/clubes. */

export type TextoDoSelo = {
  modo: "initials" | "name" | "arc";
  cor: string;
  fonte: string;
  peso: number;
  tamanho: number;
  x: number;
  y: number;
  largura: number;
  altura: number;
  linhas: number;
  cima?: string;
  baixo?: string;
};

export const OPCOES: Opcao[] = [1, 2, 3];

const ARTES = artes as unknown as Record<string, { pasta: string; selos: TextoDoSelo[] }>;
const doTema = (tema: string | undefined) => ARTES[tema ?? ""] ?? ARTES["the-original"];

export const estampaDo = (tema: string | undefined, n: Opcao = 1) => `/clubes/${doTema(tema).pasta}/estampa-${n}.webp`;
export const seloDo = (tema: string | undefined, n: Opcao = 1) => ({ base: `/clubes/${doTema(tema).pasta}/selo-${n}.svg`, texto: doTema(tema).selos[n - 1] });

const MIUDAS = new Set(["a", "o", "as", "os", "de", "da", "do", "das", "dos", "e"]);

/** a sigla do clube: a primeira letra das duas primeiras palavras que dizem alguma coisa */
export function siglaDe(nome: string) {
  const todas = nome.trim().split(/\s+/).filter(Boolean);
  const fortes = todas.filter((p) => !MIUDAS.has(p.toLowerCase()));
  return (fortes.length ? fortes : todas).slice(0, 2).map((p) => [...p][0] ?? "").join("").toUpperCase() || "★";
}

/** reparte o nome em até `max` linhas com tamanhos parecidos */
export function emLinhas(nome: string, max: number): string[] {
  const palavras = nome.trim().toUpperCase().split(/\s+/).filter(Boolean);
  const n = nome.trim().length > 8 ? Math.min(max, palavras.length) : 1;
  const alvo = palavras.join(" ").length / Math.max(1, n);
  const linhas: string[] = [];
  for (const p of palavras) {
    const atual = linhas[linhas.length - 1];
    if (atual && (linhas.length >= n || `${atual} ${p}`.length <= alvo + 2)) linhas[linhas.length - 1] = `${atual} ${p}`;
    else linhas.push(p);
  }
  return linhas;
}
