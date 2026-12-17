"use client";
import { supabase } from "@/lib/supabase";
import { meuId, pessoasPorId, type PessoaResumo } from "@/lib/social";

export const categoriasMural = { recado: "Recado", sugestao: "Sugestão de leitura", conquista: "Conquista" } as const;
export type CategoriaMural = keyof typeof categoriasMural;
type Post = { id: string; desafio_id: string; usuario_id: string; categoria: CategoriaMural; texto: string; criado_em: string };
export type PostMural = Post & { pessoa?: PessoaResumo; apoios: number; apoiei: boolean };
function db() {
  if (!supabase) throw new Error("sem nuvem");
  return supabase;
}
export async function muralDoDesafio(id: string): Promise<PostMural[]> {
  const { data, error } = await db().from("desafio_mural").select("*").eq("desafio_id", id).order("criado_em", { ascending: false }).order("id", { ascending: false }).limit(40);
  if (error) throw error;
  const posts = (data ?? []) as Post[];
  if (!posts.length) return [];
  const { data: apoios, error: erroApoios } = await db().rpc("resumos_apoios_mural", { p_ids: posts.map(p => p.id) });
  if (erroApoios) throw erroApoios;
  const pessoas = await pessoasPorId(posts.map(p => p.usuario_id));
  const resumos = new Map<string, { apoios: number; apoiei: boolean }>((apoios ?? []).map((a: { post_id: string; apoios: number; apoiei: boolean }) => [a.post_id, a]));
  return posts.map(p => ({
    ...p, pessoa: pessoas.get(p.usuario_id),
    apoios: resumos.get(p.id)?.apoios ?? 0,
    apoiei: resumos.get(p.id)?.apoiei ?? false,
  }));
}
export async function publicarNoMural(desafio_id: string, categoria: CategoriaMural, texto: string) {
  const { error } = await db().from("desafio_mural").insert({ desafio_id, categoria, texto: texto.trim() });
  if (error) throw error;
}
export async function removerDoMural(id: string) {
  const { error } = await db().from("desafio_mural").delete().eq("id", id);
  if (error) throw error;
}
export async function apoiarNoMural(post_id: string, retirar: boolean) {
  const eu = meuId();
  if (!eu) throw new Error("sem conta");
  const { error } = retirar
    ? await db().from("desafio_mural_apoios").delete().eq("post_id", post_id).eq("usuario_id", eu)
    : await db().from("desafio_mural_apoios").insert({ post_id });
  if (error && !(error.code === "23505" && !retirar)) throw error;
}
