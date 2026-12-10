"use client";

import { useClube } from "@/components/clube/Contexto";
import { useConversaDoClube } from "@/components/clube/dadosDasConquistas";
import type { Fontes } from "@/components/clube/pontos";
import type { LivroSalvo } from "@/lib/perfil-store";
import { useConsulta } from "@/lib/social";
import { supabase } from "@/lib/supabase";

type Linha = Record<string, string | null>;

const emBlocos = async <T,>(ids: string[], ler: (bloco: string[]) => PromiseLike<{ data: unknown; error: unknown }>) => {
  const tudo: T[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const r = await ler(ids.slice(i, i + 100));
    if (!r.error) tudo.push(...((r.data ?? []) as T[]));
  }
  return tudo;
};

/** tudo o que vale ponto e não vem pronto no contexto do clube */
export function useFontesDoRanking(): Fontes | null {
  const { membros, livros, encontros } = useClube();
  const conversa = useConversaDoClube().dados;
  const pessoas = membros.map((m) => m.usuario_id);
  const ids = livros.map((l) => l.id);
  const idsEncontros = encontros.map((e) => e.id);
  const recados = conversa?.recados.map((r) => r.id) ?? [];
  const extras = useConsulta(async () => {
    if (!supabase || !conversa) return null;
    const db = supabase;
    const [respostas, reacoes, presencas, estantes] = await Promise.all([
      emBlocos<Linha>(recados, (b) => db.from("comentarios").select("autor,criado_em").in("atividade_id", b)),
      emBlocos<Linha>(recados, (b) => db.from("curtidas").select("autor,criado_em").in("atividade_id", b)),
      emBlocos<Linha>(idsEncontros, (b) => db.from("presencas").select("usuario_id,resposta,atualizado_em").in("encontro_id", b)),
      emBlocos<{ id: string; livros: LivroSalvo[] | null }>(pessoas, (b) => db.from("perfis_publicos").select("id,livros:dados->livros").in("id", b)),
    ]);
    // o voto só tem data depois do SQL opcional; sem ela, vale o dia em que o livro foi sugerido
    let votos = await emBlocos<Linha>(ids, (b) => db.from("votos").select("clube_livro_id,usuario_id,criado_em").in("clube_livro_id", b));
    if (!votos.length) votos = await emBlocos<Linha>(ids, (b) => db.from("votos").select("clube_livro_id,usuario_id").in("clube_livro_id", b));
    return { respostas, reacoes, presencas, estantes, votos };
  }, [pessoas.join(), ids.join(), idsEncontros.join(), recados.join(), !!conversa]);

  const e = extras.dados;
  if (!conversa || !e) return null;
  const feito = (l: Linha) => ({ autor: l.autor!, criado_em: l.criado_em! });
  return {
    recados: conversa.recados,
    respostas: e.respostas.map(feito),
    reacoes: e.reacoes.map(feito),
    presencas: e.presencas.filter((p) => p.resposta === "vou").map((p) => ({ autor: p.usuario_id!, criado_em: p.atualizado_em! })),
    votos: e.votos.map((v) => ({ autor: v.usuario_id!, criado_em: v.criado_em ?? livros.find((l) => l.id === v.clube_livro_id)?.criado_em ?? "" })),
    estantes: new Map(e.estantes.map((x) => [x.id, x.livros ?? []])),
  };
}
