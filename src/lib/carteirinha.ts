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

const FRENTES_FIXAS: Record<string, { frente: Lado; capa: string }> = {
  "the-original": { frente: { fundo: "#75132C", texto: "#F4F3EF", acento: "#F1DFA0" }, capa: "#5E0F23" },
  "red-prose": { frente: { fundo: "#EEB4C5", texto: "#492D36", acento: "#A52A55" }, capa: "#E39AB2" },
  "fine-print": { frente: { fundo: "#262523", texto: "#F2EFE9", acento: "#D98B80" }, capa: "#181716" },
};

export function coresDaCarteirinha(tema: string | null | undefined, escuro: boolean) {
  const t = temaApp(tema) ?? TEMAS_APP[0];
  const v = escuro ? t.escuro : t.claro;
  // na essência o cartão é vinho; em letras miúdas, preto (no claro; no escuro vale a superfície do tema)
  const fixo = !escuro ? FRENTES_FIXAS[t.id] : undefined;
  const frente: Lado = fixo
    ? fixo.frente
    : escuro
      ? { fundo: v.superficie, texto: v.texto, acento: v.primaria }
      : { fundo: misturar(v.fundo, v.acento, 0.6), texto: v.texto, acento: v.primaria };
  const verso: Lado = { fundo: v.bloco, texto: v.sobreBloco, acento: escuro ? v.primaria : v.acento };
  return { frente, verso, capa: fixo?.capa ?? misturar(frente.fundo, v.primaria, 0.28), primaria: t.claro.primaria };
}

/** A arte tem 360px; card de 308px, conteúdo de 272px e 3 colunas.
 * Reserva 8px de cada lado e 1px de divisória. Reduz só os números longos,
 * sem arredondar os valores nem depender de medição de fontes durante a exportação. */
export function tamanhoNumeroCompartilhado(valor: string, maximo: number): number {
  const larguraDisponivel = 272 / 3 - 16 - 1;
  const larguraEm = [...valor].reduce((total, caractere) => total + (caractere === "." || caractere === "," ? 0.34 : 0.68), 0);
  return larguraEm > 0 ? Math.min(maximo, Math.floor(larguraDisponivel / larguraEm)) : maximo;
}
