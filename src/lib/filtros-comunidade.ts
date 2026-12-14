import type { TipoAtividade } from "./social";

export const FILTROS_COMUNIDADE = [
  { id: "todas", nome: "todas" },
  { id: "publicacoes", nome: "publicações" },
  { id: "leituras", nome: "leituras" },
  { id: "resenhas", nome: "resenhas" },
  { id: "trechos", nome: "trechos" },
  { id: "indicacoes", nome: "indicações" },
  { id: "enquetes", nome: "enquetes" },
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
  indicacoes: ["post"],
  enquetes: ["post"],
};

export function pedidoDoFiltro(filtro: FiltroComunidade): "enquete" | "indicacao" | null | undefined {
  if (filtro === "enquetes") return "enquete";
  if (filtro === "indicacoes") return "indicacao";
  if (filtro === "publicacoes") return null;
  return undefined;
}

export function atendeFiltro(a: { tipo: TipoAtividade; livro: { pedido?: string | null } }, filtro: FiltroComunidade) {
  if (filtro === "todas") return true;
  if (!TIPOS_DO_FILTRO[filtro].includes(a.tipo)) return false;
  const pedido = pedidoDoFiltro(filtro);
  return pedido === undefined || (a.livro.pedido ?? null) === pedido;
}
