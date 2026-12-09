import { anoDe, type Dados } from "@/components/clube/Conquistas";
import type { LivroDoClube, Membro } from "@/lib/clubes";
import { ehAviso } from "@/lib/conversa";
import { livrosDe } from "@/lib/estantes-publicas";
import { chaveTitulo } from "@/lib/chave-titulo";
import { reacoesDe } from "@/lib/social";
import { supabase } from "@/lib/supabase";

/** os desenhos que acompanham cada jeitinho */
export type PremioId = "traca" | "foguete" | "matraca" | "pe-quente" | "faro";
export type Jeitinho = { m: Membro; desenho: PremioId | null; nome: string; detalhe: string };

/** o que não está nos dados do clube: leituras por fora e a conversa */
export type Extras = { fora: Map<string, number>; interacoes: Map<string, number>; porLivro: Map<string, number> };

export async function extrasDoRetrato(clubeId: string, membros: Membro[], livros: LivroDoClube[], ano: number | null): Promise<Extras> {
  const noPeriodo = (iso?: string | null) => ano === null || (!!iso && new Date(iso).getFullYear() === ano);
  const doClube = new Set(livros.map((l) => chaveTitulo(l.livro.titulo)));
  const fora = new Map<string, number>();
  const interacoes = new Map<string, number>();
  const porLivro = new Map<string, number>();
  const soma = (m: Map<string, number>, id: string) => m.set(id, (m.get(id) ?? 0) + 1);

  const estantes = await livrosDe(membros.map((m) => m.usuario_id), { campos: ["id", "titulo", "status", "lidoEm"], status: ["lido"] }).catch(() => null);
  for (const [id, lidos] of estantes ?? [])
    for (const l of lidos) if (l.status === "lido" && noPeriodo(l.lidoEm) && !doClube.has(chaveTitulo(l.titulo ?? ""))) soma(fora, id);

  if (supabase) {
    const { data } = await supabase.from("atividades").select("id,autor,texto,criado_em,livro").eq("clube_id", clubeId).eq("tipo", "clube").order("criado_em", { ascending: false }).limit(500);
    const mensagens = (data ?? []).filter((a) => !ehAviso(a) && noPeriodo(a.criado_em));
    for (const a of mensagens) {
      soma(interacoes, a.autor);
      const livro = (a.livro as { id?: string } | null)?.id;
      if (livro) soma(porLivro, livro);
    }
    // em blocos, para o endereço da consulta não ficar grande demais
    for (let i = 0; i < mensagens.length; i += 100) {
      const r = await reacoesDe(mensagens.slice(i, i + 100).map((a) => a.id)).catch(() => null);
      for (const x of [...(r?.curtidas ?? []), ...(r?.respostas ?? [])]) soma(interacoes, x.autor);
    }
  }
  return { fora, interacoes, porLivro };
}

const media = (ns: number[]) => (ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0);
const estrelas = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

/** o livro em que as notas ficaram mais distantes */
export function dividiuOpinioes(lidos: LivroDoClube[], d: Dados) {
  return lidos
    .flatMap((l) => {
      const notas = d.fichas.filter((f) => f.clube_livro_id === l.id && f.nota).map((f) => Number(f.nota));
      if (notas.length < 2) return [];
      const min = Math.min(...notas);
      const max = Math.max(...notas);
      return max - min >= 1 ? [{ l, min: estrelas(min), max: estrelas(max), distancia: max - min }] : [];
    })
    .sort((a, b) => b.distancia - a.distancia)[0];
}

/**
 * Um jeitinho para cada pessoa, sem vencedora: primeiro cada uma fica com o que
 * é mais a cara dela, sem repetir; quem sobrar leva o seu mais forte.
 */
export function jeitinhos(membros: Membro[], livros: LivroDoClube[], d: Dados, extras: Extras, ano: number | null): Jeitinho[] {
  // livro importado do histórico não tem data de verdade nem quem sugeriu
  const reais = livros.filter((l) => l.estado !== "sugerido" && !l.livro.historico && (ano === null || anoDe(l) === ano));
  const sugeridos = (m: Membro) => reais.filter((l) => l.sugerido_por === m.usuario_id);
  const dias = (m: Membro) =>
    media(
      reais.flatMap((l) => {
        const p = d.progresso.find((x) => x.clube_livro_id === l.id && x.usuario_id === m.usuario_id && x.status === "terminei");
        return p && l.iniciado_em ? [Math.max(1, Math.round((Date.parse(p.atualizado_em) - Date.parse(l.iniciado_em)) / 86400000))] : [];
      }),
    );
  const nota = (m: Membro) => {
    const ids = new Set(sugeridos(m).map((l) => l.id));
    return media(d.fichas.filter((f) => ids.has(f.clube_livro_id) && f.nota).map((f) => Number(f.nota)));
  };
  const tracos: { nome: string; desenho: PremioId; valor: (m: Membro) => number; detalhe: (v: number) => string; menor?: boolean }[] = [
    { nome: "traz as ideias", desenho: "pe-quente", valor: (m) => sugeridos(m).length, detalhe: (v) => `${v} ${v === 1 ? "sugestão virou leitura" : "sugestões viraram leitura"}` },
    { nome: "puxa a conversa", desenho: "matraca", valor: (m) => extras.interacoes.get(m.usuario_id) ?? 0, detalhe: (v) => `${v} entre recados e reações` },
    { nome: "lê de tudo um pouco", desenho: "traca", valor: (m) => extras.fora.get(m.usuario_id) ?? 0, detalhe: (v) => `${v} ${v === 1 ? "livro" : "livros"} fora do clube` },
    { nome: "chega primeiro", desenho: "foguete", valor: dias, menor: true, detalhe: (v) => `termina em média em ${Math.round(v)} ${Math.round(v) === 1 ? "dia" : "dias"}` },
    { nome: "tem faro fino", desenho: "faro", valor: nota, detalhe: (v) => `indicações com média ${estrelas(v)} ★` },
  ];
  const opcoes = tracos.flatMap((t, ordem) => {
    const valores = membros.map((m) => ({ m, v: t.valor(m) })).filter((x) => x.v > 0);
    if (!valores.length) return [];
    const melhor = (t.menor ? Math.min : Math.max)(...valores.map((x) => x.v));
    return valores.map(({ m, v }) => ({ m, t, ordem, forca: t.menor ? melhor / v : v / melhor, detalhe: t.detalhe(v) }));
  });
  opcoes.sort((a, b) => b.forca - a.forca || a.ordem - b.ordem);
  const de = new Map<string, Jeitinho>();
  const usados = new Set<string>();
  for (const repetir of [false, true])
    for (const o of opcoes) {
      if (de.has(o.m.usuario_id) || (!repetir && usados.has(o.t.nome))) continue;
      de.set(o.m.usuario_id, { m: o.m, desenho: o.t.desenho, nome: o.t.nome, detalhe: o.detalhe });
      usados.add(o.t.nome);
    }
  return membros.map((m) => de.get(m.usuario_id) ?? { m, desenho: null, nome: "está chegando", detalhe: "o jeitinho aparece com as leituras" });
}
