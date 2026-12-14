"use client";

import { supabase } from "@/lib/supabase";
import { dadosDaEntrada, mesmaObra, paginaNaEdicao } from "@/lib/jornada-leitura";
import { livroNaEstante } from "@/lib/identidade-livro";
import { meuId, pessoasPorId, type PessoaResumo } from "@/lib/social";

/**
 * co-read (o antigo "ler junto"): a mesma leitura com uma ou mais pessoas, sem
 * precisar de clube. As tabelas continuam com os nomes antigos (leituras_juntas…).
 */
export type LivroJunto = {
  id: string;
  titulo: string;
  autor: string;
  capa?: string;
  paginas?: number;
};
export type LeituraJunta = {
  id: string;
  livro: LivroJunto;
  prazo: string | null;
  codigo: string | null;
  criado_por: string;
  criado_em: string;
  /* do co-read (ficam vazios enquanto o banco não for atualizado) */
  nome?: string | null;
  estilo?: string | null;
  inicio?: string | null;
  sem_spoiler?: boolean;
  encerrada_em?: string | null;
  publica?: boolean;
  limite_pessoas?: number;
};
export type EstadoNaLeitura = "convidada" | "lendo" | "pausou";
export type PessoaNaLeitura = {
  usuario_id: string;
  pagina: number;
  terminou: boolean;
  atualizado_em: string;
  entrou_em?: string;
  estado?: EstadoNaLeitura;
  convidada_por?: string | null;
  terminou_em?: string | null;
  pessoa: PessoaResumo | null;
};
export type Recado = {
  resposta_a?: string | null;
  id: string;
  autor: string;
  texto: string;
  pagina: number | null;
  criado_em: string;
};
export type TipoReacao = "amei" | "nao-acredito" | "triste" | "conversar" | "reviravolta" | "favorito" | "confusa";
export type Reacao = {
  id: string;
  autor: string;
  tipo: TipoReacao;
  pagina: number | null;
  recado_id: string | null;
  criado_em: string;
};

/** o banco ainda não tem uma coluna ou tabela nova do co-read */
export const faltaNoBanco = (e: unknown) => {
  const c = (e as { code?: string })?.code;
  return c === "PGRST204" || c === "42703" || c === "42P01" || c === "PGRST205" || c === "PGRST202" || c === "42883";
};

function db() {
  if (!supabase) throw new Error("sem nuvem");
  return supabase;
}
const codigoNovo = () =>
  Array.from(
    { length: 6 },
    () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)],
  ).join("");

export type Combinados = {
  prazo: string | null;
  inicio?: string | null;
  nome?: string | null;
  estilo?: string | null;
  sem_spoiler?: boolean;
  publica?: boolean;
  limite_pessoas?: number;
};

export type LeituraPublica = Pick<LeituraJunta, "id" | "livro" | "nome" | "inicio" | "prazo"> & { limite_pessoas: number; participantes: number };

export async function leiturasPublicas(): Promise<LeituraPublica[]> {
  const { data, error } = await db().rpc("coread_publicas");
  if (error) throw error;
  return ((data ?? []) as LeituraPublica[]).map((l) => ({ ...l, livro: { ...l.livro, capa: l.livro.capa || undefined } }));
}

export async function entrarNaLeituraPublica(id: string): Promise<string | null> {
  const { data, error } = await db().rpc("coread_entrar_publica", { p_id: id });
  if (error) throw error;
  if (data) await sincronizarInscricoesCoread(data as string, true).catch(() => {});
  return (data as string | null) ?? null;
}

export async function criarLeituraJunta(
  livro: LivroJunto,
  combinados: Combinados | string | null,
  amigos: string[],
): Promise<string> {
  const eu = meuId();
  if (!eu) throw new Error("sem conta");
  const c: Combinados = typeof combinados === "object" && combinados ? combinados : { prazo: combinados };
  const base = {
    livro: { ...livro, capa: livro.capa?.startsWith("data:") ? undefined : livro.capa },
    prazo: c.prazo,
    codigo: codigoNovo(),
  };
  const extra = {
    nome: c.nome?.trim() || null,
    estilo: c.estilo ?? null,
    inicio: c.inicio || null,
    sem_spoiler: c.sem_spoiler ?? true,
  };
  if (c.publica) {
    const { data, error } = await db().rpc("coread_criar_publica", {
      p_livro: base.livro,
      p_combinados: { ...extra, prazo: c.prazo, limite_pessoas: c.limite_pessoas ?? 6 },
      p_amigos: amigos,
      p_codigo: base.codigo,
    });
    if (error) throw error;
    await sincronizarInscricoesCoread(data as string, true).catch(() => {});
    return data as string;
  }
  let r = await db().from("leituras_juntas").insert({ ...base, ...extra }).select("id").single();
  // banco ainda sem as colunas do co-read: cria do jeito antigo
  if (r.error && faltaNoBanco(r.error)) r = await db().from("leituras_juntas").insert(base).select("id").single();
  if (r.error) throw r.error;
  const id = r.data.id as string;
  const { error: e1 } = await db().from("leitura_junta_pessoas").insert({ leitura_id: id, usuario_id: eu });
  if (e1) throw e1;
  if (amigos.length) await convidar(id, amigos);
  await sincronizarInscricoesCoread(id, true).catch(() => {});
  return id;
}

/** chama pessoas que eu sigo: elas entram como convidadas e aceitam (ou recusam) */
export async function convidar(id: string, pessoas: string[]) {
  const eu = meuId();
  const linhas = pessoas.map((u) => ({ leitura_id: id, usuario_id: u, estado: "convidada", convidada_por: eu }));
  let { error } = await db().from("leitura_junta_pessoas").insert(linhas);
  if (error && faltaNoBanco(error))
    ({ error } = await db().from("leitura_junta_pessoas").insert(pessoas.map((u) => ({ leitura_id: id, usuario_id: u }))));
  if (error) throw error;
}

export async function aceitarConvite(id: string) {
  const eu = meuId();
  if (!eu) return;
  const { error } = await db()
    .from("leitura_junta_pessoas")
    .update({ estado: "lendo", entrou_em: new Date().toISOString() })
    .eq("leitura_id", id)
    .eq("usuario_id", eu);
  if (error) throw error;
  await sincronizarInscricoesCoread(id, true).catch(() => {});
}

export async function recusarConvite(id: string) {
  await sairDaLeitura(id);
}

/** quem criou desfaz um convite que ainda não foi aceito */
export async function desfazerConvite(id: string, usuarioId: string) {
  const { error } = await db().from("leitura_junta_pessoas").delete().eq("leitura_id", id).eq("usuario_id", usuarioId);
  if (error) throw error;
}

export async function pausar(id: string, sim: boolean) {
  const eu = meuId();
  if (!eu) return;
  const { error } = await db()
    .from("leitura_junta_pessoas")
    .update({ estado: sim ? "pausou" : "lendo" })
    .eq("leitura_id", id)
    .eq("usuario_id", eu);
  if (error) throw error;
  if (!sim) await sincronizarInscricoesCoread(id, true).catch(() => {});
}

export async function encerrarLeitura(id: string, sim = true) {
  const { error } = await db()
    .from("leituras_juntas")
    .update({ encerrada_em: sim ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) throw error;
}

export async function editarLeitura(id: string, campos: { nome?: string | null; estilo?: string | null; prazo?: string | null }) {
  const { error } = await db().from("leituras_juntas").update(campos).eq("id", id);
  if (error) throw error;
}

export async function entrarComCodigo(codigo: string) {
  const { data, error } = await db().rpc("entrar_na_leitura_junta", {
    p_codigo: codigo,
  });
  if (error) throw error;
  if (data) await sincronizarInscricoesCoread(data as string, true).catch(() => {});
  return (data as string | null) ?? null;
}

/** as leituras juntas em que estou, com quem está em cada uma */
export async function minhasLeiturasJuntas(): Promise<
  (LeituraJunta & { pessoas: PessoaNaLeitura[] })[]
> {
  const { data, error } = await db()
    .from("leituras_juntas")
    .select("*")
    .order("criado_em", { ascending: false });
  if (error) throw error;
  const leituras = (data ?? []) as LeituraJunta[];
  if (!leituras.length) return [];
  const { data: ps } = await db()
    .from("leitura_junta_pessoas")
    .select("*")
    .in(
      "leitura_id",
      leituras.map((l) => l.id),
    );
  const lista = (ps ?? []) as (PessoaNaLeitura & { leitura_id: string })[];
  const pessoas = await pessoasPorId(lista.map((p) => p.usuario_id));
  return leituras.map((l) => ({
    ...l,
    pessoas: lista
      .filter((p) => p.leitura_id === l.id)
      .map((p) => ({ ...p, pessoa: pessoas.get(p.usuario_id) ?? null })),
  }));
}

export async function recadosDe(id: string): Promise<Recado[]> {
  const { data, error } = await db()
    .from("leitura_junta_recados")
    .select("*")
    .eq("leitura_id", id)
    .order("criado_em", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Recado[];
}

export async function mandarRecado(
  id: string,
  texto: string,
  pagina: number | null,
  respostaA?: string | null,
) {
  const { error } = await db()
    .from("leitura_junta_recados")
    .insert({ leitura_id: id, texto: texto.trim(), pagina, ...(respostaA ? { resposta_a: respostaA } : {}) });
  if (error) throw error;
}

export async function apagarRecado(id: string) {
  await db().from("leitura_junta_recados").delete().eq("id", id);
}

export async function atualizarMinhaPagina(
  id: string,
  pagina: number,
  terminou: boolean,
) {
  const eu = meuId();
  if (!eu) return;
  const agora = new Date().toISOString();
  const base = { pagina, terminou, atualizado_em: agora };
  let { error } = await db()
    .from("leitura_junta_pessoas")
    .update(terminou ? { ...base, terminou_em: agora, estado: "lendo" } : base)
    .eq("leitura_id", id)
    .eq("usuario_id", eu);
  if (error && faltaNoBanco(error))
    ({ error } = await db().from("leitura_junta_pessoas").update(base).eq("leitura_id", id).eq("usuario_id", eu));
  if (error) throw error;
}

/**
 * Registra quantas páginas o livro tem (quando ele entrou na leitura junta sem
 * esse dado) — sem isso a barra de progresso de todo mundo fica sempre em 0%.
 */
export async function definirPaginasDaLeitura(
  id: string,
  livro: LivroJunto,
  paginas: number,
) {
  const { error } = await db()
    .from("leituras_juntas")
    .update({ livro: { ...livro, paginas } })
    .eq("id", id);
  if (error) throw error;
}

export async function chamarAmigo(id: string, usuarioId: string) {
  const { error } = await db()
    .from("leitura_junta_pessoas")
    .insert({ leitura_id: id, usuario_id: usuarioId });
  if (error) throw error;
}

export async function sairDaLeitura(id: string) {
  const eu = meuId();
  if (!eu) return;
  const { error } = await db()
    .from("leitura_junta_pessoas")
    .delete()
    .eq("leitura_id", id)
    .eq("usuario_id", eu);
  if (error) throw error;
}

export async function apagarLeitura(id: string) {
  const { error } = await db().from("leituras_juntas").delete().eq("id", id);
  if (error) throw error;
}

/** mensagens que ainda estão guardadas para mim: só quantas e de que página (nunca o texto) */
export async function recadosGuardados(id: string, avisarErro = false): Promise<{ pagina: number; quantas: number }[]> {
  const { data, error } = await db().rpc("recados_guardados", { l: id });
  if (error) { if (avisarErro) throw error; return []; }
  return ((data ?? []) as { pagina: number; quantas: number | string }[]).map((x) => ({ pagina: x.pagina, quantas: Number(x.quantas) }));
}

export async function reacoesDe(id: string): Promise<Reacao[]> {
  const { data, error } = await db()
    .from("leitura_junta_reacoes")
    .select("id,autor,tipo,pagina,recado_id,criado_em")
    .eq("leitura_id", id)
    .order("criado_em", { ascending: true });
  if (error) {
    if (faltaNoBanco(error)) return [];
    throw error;
  }
  return (data ?? []) as Reacao[];
}

export async function reagir(id: string, tipo: TipoReacao, pagina: number | null, recadoId: string | null = null) {
  const { error } = await db()
    .from("leitura_junta_reacoes")
    .insert({ leitura_id: id, tipo, pagina, recado_id: recadoId });
  if (error) throw error;
}

export async function desfazerReacao(reacaoId: string) {
  const { error } = await db().from("leitura_junta_reacoes").delete().eq("id", reacaoId);
  if (error) throw error;
}

/** última vez que abri cada co-read (para saber o que é novo) */
const VISTO = "bookside-coread-visto-v1";
export function vistoEm(id: string): string | null {
  try {
    return (JSON.parse(localStorage.getItem(VISTO) ?? "{}") as Record<string, string>)[id] ?? null;
  } catch {
    return null;
  }
}
export function marcarVisto(id: string) {
  try {
    const t = JSON.parse(localStorage.getItem(VISTO) ?? "{}") as Record<string, string>;
    t[id] = new Date().toISOString();
    localStorage.setItem(VISTO, JSON.stringify(t));
  } catch {
    /* sem armazenamento */
  }
}

/** mensagens visíveis para mim em várias leituras (para contar o que é novo) */
export async function recadosRecentes(ids: string[]): Promise<{ leitura_id: string; autor: string; criado_em: string }[]> {
  if (!ids.length) return [];
  const { data } = await db()
    .from("leitura_junta_recados")
    .select("leitura_id,autor,criado_em")
    .in("leitura_id", ids)
    .order("criado_em", { ascending: false })
    .limit(300);
  return (data ?? []) as { leitura_id: string; autor: string; criado_em: string }[];
}

/**
 * Leva o progresso da estante pessoal para os co-reads do mesmo livro. Se a
 * minha edição tem outro número de páginas, converte pela porcentagem.
 */
export async function sincronizarProgressoNosCoreads(
  livro: { id: string; titulo: string; autor?: string; paginas?: number; idsAlternativos?: string[] },
  pagina: number,
  terminou: boolean,
  percentual?: number,
) {
  try {
    const eu = meuId();
    if (!eu) return;
    const todas = await minhasLeiturasJuntas();
    await Promise.all(
      todas
        .filter((l) => !l.encerrada_em && mesmaObra(l.livro, livro))
        .map((l) => {
          const minha = l.pessoas.find((p) => p.usuario_id === eu);
          if (!minha || minha.estado === "convidada" || minha.terminou) return null;
          const total = l.livro.paginas ?? 0;
          if (!terminou && percentual !== undefined && !total) return null;
          const conv = percentual !== undefined && total ? paginaNaEdicao(percentual, 100, total) : paginaNaEdicao(pagina, livro.paginas, total);
          if (!terminou && conv === minha.pagina) return null;
          return atualizarMinhaPagina(l.id, terminou ? total || conv : conv, terminou);
        }),
    );
  } catch {
    /* sem conta ou sem rede: fica só na estante pessoal */
  }
}

/** Concilia inscrições aceitas, inclusive após recarregar ou trocar de aparelho. */
export async function sincronizarInscricoesCoread(id?: string, retomar = false) {
  const eu = meuId();
  if (!eu) return;
  const { usePerfil } = await import("@/lib/perfil-store");
  const { nuvemPronta } = await import("@/lib/nuvem");
  if (!nuvemPronta()) return;
  const todas = await minhasLeiturasJuntas();
  if (meuId() !== eu) return;
  for (const l of todas) {
    if (id && l.id !== id) continue;
    const minha = l.pessoas.find((p) => p.usuario_id === eu);
    if (!minha || minha.estado === "convidada") continue;
    const perfil = usePerfil.getState();
    const atual = livroNaEstante(perfil.livros, l.livro);
    if (!atual && !retomar && perfil.removidos?.some((r) => r.id === l.livro.id)) continue;
    if (minha.terminou) {
      const fim = minha.terminou_em;
      if (fim && !atual?.lidoEm && atual?.status !== "lido" && (!atual?.iniciadoEm || atual.iniciadoEm <= fim)) {
        perfil.editarLivro(l.livro, { status: "lido", lidoEm: fim, paginas: atual?.paginas ?? l.livro.paginas, paginaAtual: atual?.paginas ?? l.livro.paginas });
      }
      continue;
    }
    if (l.encerrada_em || (minha.estado === "pausou" && !retomar)) continue;
    const dados = dadosDaEntrada(atual, l.livro, retomar, minha.pagina, minha.atualizado_em);
    if (dados) perfil.editarLivro(l.livro, dados);
    const daqui = livroNaEstante(usePerfil.getState().livros, l.livro);
    if (daqui?.status === "lendo" && (!daqui.unidadeProgresso || daqui.unidadeProgresso === "pagina")) {
      const p = paginaNaEdicao(daqui.paginaAtual ?? 0, daqui.paginas, l.livro.paginas);
      if (p > minha.pagina) await atualizarMinhaPagina(l.id, p, false).catch(() => {});
    }
  }
}
