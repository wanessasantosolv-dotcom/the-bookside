"use client";

import type { Criterio, LivroDoClube } from "@/lib/clubes";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { mesmaObra } from "@/lib/mesma-obra";
import { supabase } from "@/lib/supabase";
import { meuId } from "@/lib/social";

/** uma ficha que a pessoa escreveu em um clube, com o livro e o nome do clube */
export type ReviewDoClube = {
  id: string;
  clube: string;
  livro: LivroDoClube["livro"];
  encerradoEm: string | null;
  nota: number | null;
  notas: Partial<Record<Criterio, number>>;
  personagem: string | null;
  citacao: string | null;
  texto: string | null;
  spoiler: boolean;
};

let cache: { eu: string; em: number; lista: Promise<ReviewDoClube[]> } | null = null;
export function invalidarReviewsDoClube() { cache = null; }

/** Todas as minhas fichas de clube (a mais nova primeiro). Sem conta ou sem rede: lista vazia. */
export function minhasReviewsDoClube(): Promise<ReviewDoClube[]> {
  const eu = meuId();
  if (!supabase || !eu) return Promise.resolve([]);
  if (cache && cache.eu === eu && Date.now() - cache.em < 30_000) return cache.lista;
  const lista = (async () => {
    const { data, error } = await supabase!
      .from("fichas")
      .select("id,nota,notas,personagem,citacao,texto,spoiler,criado_em,clube_livros!clube_livro_id(livro,encerrado_em,clubes!clube_id(nome))")
      .eq("autor", eu)
      .order("criado_em", { ascending: false });
    if (error) {
      cache = null;
      return [];
    }
    type Linha = Omit<ReviewDoClube, "clube" | "livro" | "encerradoEm"> & {
      clube_livros: { livro: LivroDoClube["livro"]; encerrado_em: string | null; clubes: { nome: string } | null } | null;
    };
    return ((data ?? []) as unknown as Linha[]).flatMap(({ clube_livros: l, ...f }) =>
      l?.livro ? [{ ...f, nota: f.nota ? Number(f.nota) : null, notas: f.notas ?? {}, livro: l.livro, encerradoEm: l.encerrado_em, clube: l.clubes?.nome ?? "clube" }] : [],
    );
  })().catch(() => {
    cache = null;
    return [] as ReviewDoClube[];
  });
  cache = { eu, em: Date.now(), lista };
  return lista;
}

export const reviewDoLivro = (reviews: ReviewDoClube[], livro: { id: string; titulo: string; autor: string; idsAlternativos?: string[] }) =>
  reviews.find((r) => r.livro.id === livro.id || livro.idsAlternativos?.includes(r.livro.id)) ?? reviews.find((r) => mesmaObra(r.livro, livro));

/** a ficha da estante ainda está em branco: vale oferecer a do clube */
export const semFichaNaEstante = (l?: LivroSalvo | null) => !l || (!l.fichaEm && !l.resenha?.trim());

/** as reviews de clube que ainda não estão na estante */
export const reviewsParaTrazer = (reviews: ReviewDoClube[], livros = usePerfil.getState().livros) =>
  reviews.filter((r, i) => reviews.findIndex((x) => mesmaObra(x.livro, r.livro)) === i && semFichaNaEstante(livros.find((l) => mesmaObra(l, r.livro))));
