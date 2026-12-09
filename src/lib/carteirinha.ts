import { TEMAS_APP, temaApp } from "@/lib/temas";

/*
 * As cores da carteirinha do perfil vêm do tema da pessoa: a frente num tom
 * claro do tema, o verso no bloco cheio. Temas antigos usam o padrão.
 */

export type Lado = { fundo: string; texto: string; acento: string };

/** mistura duas cores hex; `parte` é quanto de `b` entra */
export function misturar(a: string, b: string, parte: number) {
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(n(a, i) * (1 - parte) + n(b, i) * parte).toString(16).padStart(2, "0")).join("")}`;
}

export function coresDaCarteirinha(tema: string | null | undefined, escuro: boolean) {
  const t = temaApp(tema) ?? TEMAS_APP[0];
  const v = escuro ? t.escuro : t.claro;
  const frente: Lado = escuro
    ? { fundo: v.superficie, texto: v.texto, acento: v.primaria }
    : { fundo: misturar(v.fundo, v.acento, 0.6), texto: v.texto, acento: v.primaria };
  const verso: Lado = { fundo: v.bloco, texto: v.sobreBloco, acento: escuro ? v.primaria : v.acento };
  return { frente, verso, capa: misturar(frente.fundo, v.primaria, 0.28), primaria: t.claro.primaria };
}
