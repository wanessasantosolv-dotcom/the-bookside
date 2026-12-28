import type { TipoAtividade } from "./social";

/** cada filtro é uma das tags das publicações; enquete e pedido de indicação são posts com `livro.pedido` */
export type TagComunidade = TipoAtividade | "enquete" | "indicacao";
export type FiltroComunidade = "todas" | TagComunidade;

export const GRUPOS_DE_TAGS: { nome: string; tags: TagComunidade[] }[] = [
  { nome: "leituras", tags: ["comecou", "progresso", "terminou", "quer", "clube"] },
  { nome: "opiniões", tags: ["avaliou", "ficha", "trecho"] },
  { nome: "conversas", tags: ["post", "enquete", "indicacao"] },
];
const TAGS = GRUPOS_DE_TAGS.flatMap((g) => g.tags);

export function filtroValido(v: unknown): v is FiltroComunidade {
  return v === "todas" || TAGS.some((t) => t === v);
}

/** o tipo guardado no banco para cada tag */
export function tipoDoFiltro(filtro: TagComunidade): TipoAtividade {
  return filtro === "enquete" || filtro === "indicacao" ? "post" : filtro;
}

/** a tag que a publicação mostra */
export function tagDe(a: { tipo: TipoAtividade; livro: { pedido?: string | null } }): TagComunidade {
  return a.livro.pedido === "enquete" || a.livro.pedido === "indicacao" ? a.livro.pedido : a.tipo;
}

/** nomes dos filtros antigos, guardados no aparelho antes das tags */
const ANTIGOS: Record<string, FiltroComunidade> = { publicacoes: "post", resenhas: "avaliou", trechos: "trecho", enquetes: "enquete", indicacoes: "indicacao" };
export function normalizarFiltro(v: unknown): FiltroComunidade {
  if (filtroValido(v)) return v;
  return (typeof v === "string" && ANTIGOS[v]) || "todas";
}

export function atendeFiltro(a: { tipo: TipoAtividade; livro: { pedido?: string | null } }, filtro: FiltroComunidade) {
  return filtro === "todas" || tagDe(a) === filtro;
}
