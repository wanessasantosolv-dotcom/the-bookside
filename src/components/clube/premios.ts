import { anoDe, type Dados } from "@/components/clube/Conquistas";
import type { LivroDoClube, Membro } from "@/lib/clubes";
import { ehAviso } from "@/lib/conversa";
import { livrosDe } from "@/lib/estantes-publicas";
import { chaveTitulo } from "@/lib/chave-titulo";
import { reacoesDe } from "@/lib/social";
import { supabase } from "@/lib/supabase";

export type PremioId = "traca" | "foguete" | "matraca" | "pe-quente" | "faro";
export type Premio = { id: PremioId; nome: string; porque: string; quem: Membro[]; detalhe: string };

/** o que não está nos dados do clube: leituras por fora e participação na conversa */
export type Extras = { fora: Map<string, number>; interacoes: Map<string, number> };

export async function extrasDosPremios(clubeId: string, membros: Membro[], livros: LivroDoClube[], ano: number | null): Promise<Extras> {
  const noPeriodo = (iso?: string | null) => ano === null || (!!iso && new Date(iso).getFullYear() === ano);
  const doClube = new Set(livros.map((l) => chaveTitulo(l.livro.titulo)));
  const fora = new Map<string, number>();
  const interacoes = new Map<string, number>();
  const soma = (m: Map<string, number>, id: string) => m.set(id, (m.get(id) ?? 0) + 1);

  const estantes = await livrosDe(membros.map((m) => m.usuario_id), { campos: ["id", "titulo", "status", "lidoEm"], status: ["lido"] }).catch(() => null);
  for (const [id, lidos] of estantes ?? [])
    for (const l of lidos) if (l.status === "lido" && noPeriodo(l.lidoEm) && !doClube.has(chaveTitulo(l.titulo ?? ""))) soma(fora, id);

  if (supabase) {
    const { data } = await supabase.from("atividades").select("id,autor,texto,criado_em").eq("clube_id", clubeId).eq("tipo", "clube").order("criado_em", { ascending: false }).limit(500);
    const mensagens = (data ?? []).filter((a) => !ehAviso(a) && noPeriodo(a.criado_em));
    for (const a of mensagens) soma(interacoes, a.autor);
    // em blocos, para o endereço da consulta não ficar grande demais
    for (let i = 0; i < mensagens.length; i += 100) {
      const r = await reacoesDe(mensagens.slice(i, i + 100).map((a) => a.id)).catch(() => null);
      for (const x of [...(r?.curtidas ?? []), ...(r?.respostas ?? [])]) soma(interacoes, x.autor);
    }
  }
  return { fora, interacoes };
}

export function premiosDe(membros: Membro[], livros: LivroDoClube[], d: Dados, extras: Extras, ano: number | null): Premio[] {
  const doPeriodo = livros.filter((l) => l.estado !== "sugerido" && (ano === null || anoDe(l) === ano));
  const lista: Premio[] = [];
  const add = (id: PremioId, nome: string, porque: string, valor: (m: Membro) => number | null, detalhe: (v: number) => string, menor = false) => {
    const com = membros.map((m) => ({ m, v: valor(m) })).filter((x): x is { m: Membro; v: number } => x.v !== null && x.v > 0);
    if (!com.length) return;
    const alvo = (menor ? Math.min : Math.max)(...com.map((x) => x.v));
    const quem = com.filter((x) => x.v === alvo).map((x) => x.m);
    // prêmio que o clube inteiro ganha não é prêmio
    if (quem.length < membros.length) lista.push({ id, nome, porque, quem, detalhe: detalhe(alvo) });
  };
  const media = (ns: number[]) => (ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null);
  // livro importado do histórico não tem data de verdade nem quem sugeriu
  const reais = doPeriodo.filter((l) => !l.livro.historico);

  add("traca", "a traça", "quem mais lê fora do clube", (m) => extras.fora.get(m.usuario_id) ?? 0, (v) => `${v} ${v === 1 ? "livro" : "livros"} por fora`);
  add(
    "foguete",
    "o foguete",
    "quem termina mais rápido",
    (m) =>
      media(
        reais.flatMap((l) => {
          const p = d.progresso.find((x) => x.clube_livro_id === l.id && x.usuario_id === m.usuario_id && x.status === "terminei");
          if (!p || !l.iniciado_em) return [];
          return [Math.max(1, Math.round((Date.parse(p.atualizado_em) - Date.parse(l.iniciado_em)) / 86400000))];
        }),
      ),
    (v) => `em média ${Math.round(v)} ${Math.round(v) === 1 ? "dia" : "dias"}`,
    true,
  );
  add("matraca", "a matraca", "quem mais interage", (m) => extras.interacoes.get(m.usuario_id) ?? 0, (v) => `${v} entre mensagens e reações`);
  add("pe-quente", "o pé quente", "mais sugestões que viraram leitura", (m) => reais.filter((l) => l.sugerido_por === m.usuario_id).length, (v) => `${v} ${v === 1 ? "virou leitura" : "viraram leitura"}`);
  add(
    "faro",
    "o faro fino",
    "as melhores indicações",
    (m) => {
      const indicados = new Set(reais.filter((l) => l.sugerido_por === m.usuario_id).map((l) => l.id));
      return media(d.fichas.filter((f) => indicados.has(f.clube_livro_id) && f.nota).map((f) => Number(f.nota)));
    },
    (v) => `indicações com média ${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ★`,
  );
  return lista;
}
