import type { TipoAtividade } from "./social";

export const FILTROS_COMUNIDADE = [
  { id: "todas", nome: "todas" },
  { id: "publicacoes", nome: "publicações" },
  { id: "leituras", nome: "leituras" },
  { id: "resenhas", nome: "resenhas" },
  { id: "trechos", nome: "trechos" },
] as const;

export type FiltroComunidade = (typeof FILTROS_COMUNIDADE)[number]["id"];

export function filtroValido(v: unknown): v is FiltroComunidade {
  return FILTROS_COMUNIDADE.some(f => f.id === v);
}

/** As mesmas regras são aplicadas na consulta e na lista, inclusive aos posts antigos
 * que voltam ao feed por receber comentários novos. */
export const TIPOS_DO_FILTRO: Record<Exclude<FiltroComunidade, "todas">, TipoAtividade[]> = {
  publicacoes: ["post"],
  leituras: ["comecou", "progresso", "terminou", "quer", "clube"],
  resenhas: ["avaliou", "ficha"],
  trechos: ["trecho"],
};

/** Compatibilidade com o retorno de publicações salvo antes da simplificação. */
export function normalizarFiltro(v: unknown): FiltroComunidade {
  if (v === "indicacoes" || v === "enquetes") return "publicacoes";
  return filtroValido(v) ? v : "todas";
}

export function atendeFiltro(a: { tipo: TipoAtividade; livro: { pedido?: string | null } }, filtro: FiltroComunidade) {
  return filtro === "todas" || TIPOS_DO_FILTRO[filtro].includes(a.tipo);
}
