import type { LivroSalvo } from "@/lib/perfil-store";

/** o "título" que sobra de um livro oculto para quem visita: a capa vira um embrulho */
export const SEM_NOME = "livro oculto";

/** Livro oculto: conta nos números, mas os outros não veem qual é. */
export const visiveis = <T extends { oculto?: boolean }>(livros: T[]): T[] => livros.filter((l) => !l.oculto);

/** O que sobra de um livro oculto para quem visita: o bastante para contar. */
export function anonimizar(livros: LivroSalvo[]): LivroSalvo[] {
  return livros.map((l, i) =>
    l.oculto
      ? {
          id: `oculto-${i}`,
          titulo: SEM_NOME,
          autor: "",
          oculto: true,
          status: l.status,
          lidoEm: l.lidoEm,
          lidoSoAno: l.lidoSoAno,
          lidoSoMes: l.lidoSoMes,
          paginas: l.paginas,
          formato: l.formato,
          releituras: l.releituras?.map((r) => ({ lidoEm: r.lidoEm, lidoSoAno: r.lidoSoAno, lidoSoMes: r.lidoSoMes })) as LivroSalvo["releituras"],
        }
      : l,
  );
}
