"use client";

import { ocultos as bloqueados } from "@/lib/bloqueios";
import { anonimizar } from "@/lib/ocultos";
import { tituloLimpo } from "./titulo-limpo";
import { atendeFiltro, tipoDoFiltro, type FiltroComunidade } from "@/lib/filtros-comunidade";

import { edicoesDaObra, type Edicao } from "@/lib/edicoes-da-obra";
import { chaveDeTitulo, guardado, livrosDe, resumoDe } from "@/lib/estantes-publicas";
import { useCallback, useEffect, useState } from "react";
import { nuvemPronta, useNuvem } from "@/lib/nuvem";
import { usePerfil, type LivroSalvo, type Perfil } from "@/lib/perfil-store";
import { avaliacaoDaEstante, umaAvaliacaoPorLivro } from "@/lib/avaliacoes-publicadas";
import { supabase } from "@/lib/supabase";

/**
 * Parte social: perfis públicos, seguir, feed, curtidas, comentários e novidades.
 * Tudo depende do Supabase com as tabelas de supabase/social.sql.
 */

export type PessoaResumo = {
  id: string;
  usuario: string | null;
  nome: string | null;
  foto: string | null;
};
export type PerfilPublico = PessoaResumo & { dados: Partial<Perfil> };

export type LivroAtividade = Pick<
  LivroSalvo,
  "id" | "titulo" | "autor" | "capa"
> & {
  /** publicação sem livro (id "solto-…"): enquete ou pedido de indicação */
  pedido?: "enquete" | "indicacao";
  opcoes?: string[];
  /** a resenha publicada junto foi marcada com spoiler */
  spoiler?: boolean;
  /** "até aqui, está valendo?": de 1 (arrastado) a 4 (viciante), e em que ponto do livro */
  valendo?: number;
  ponto?: { unidade: "pagina" | "capitulo" | "tempo"; valor: number; /** quanto do livro já foi, para a barra */ pct?: number };
  /** a nota é de um livro que a pessoa largou: não conta como "terminou" */
  abandonou?: boolean;
};
/** publicação que não é sobre um livro */
export const ehSolto = (l?: { id?: string } | null) => !!l?.id?.startsWith("solto-");
export type TipoAtividade =
  | "comecou"
  | "terminou"
  | "avaliou"
  | "quer"
  | "ficha"
  /** progresso de leitura: texto = "página/total" */
  | "progresso"
  /** um trecho que ficou: texto = a citação */
  | "trecho"
  /** movimento de um clube: texto = o que aconteceu */
  | "clube"
  /** um comentário publicado pela pessoa sobre um livro */
  | "post";
export type Atividade = {
  id: string;
  autor: string;
  tipo: TipoAtividade;
  livro: LivroAtividade;
  nota: number | null;
  texto: string | null;
  clube_id: string | null;
  /** nome do clube, nas atualizações de clube */
  clube?: { id: string; nome: string } | null;
  criado_em: string;
  curtidas: { autor: string }[];
  comentarios: { count: number }[];
  /** quando chegou o último comentário (o feed sobe a publicação) */
  ultimoComentarioEm?: string | null;
  /** conversa do clube (colunas próprias; antes, marcação no texto) */
  pagina?: number | null;
  sorteio?: { ids: string[]; escolhido: string } | null;
};
export type Comentario = {
  resposta_a?: string | null;
  id: string;
  atividade_id: string;
  autor: string;
  texto: string;
  criado_em: string;
};

export const verbo: Record<TipoAtividade, string> = {
  comecou: "começou a ler",
  terminou: "terminou",
  avaliou: "avaliou",
  quer: "quer ler",
  ficha: "publicou uma ficha de leitura de",
  progresso: "está lendo",
  trecho: "guardou um trecho de",
  clube: "",
  post: "escreveu sobre",
};

function db() {
  if (!supabase) throw new Error("sem nuvem");
  return supabase;
}

export function meuId() {
  return useNuvem.getState().usuario?.id ?? null;
}

/** Quem está logada agora (re-renderiza quando muda). */
export function useMeuId() {
  return useNuvem((s) => s.usuario?.id ?? null);
}

// ───────── perfis ─────────

const cachePessoas = new Map<string, PessoaResumo>();

export async function pessoasPorId(
  ids: string[],
): Promise<Map<string, PessoaResumo>> {
  const faltam = [...new Set(ids)].filter((id) => !cachePessoas.has(id));
  if (faltam.length) {
    const { data, error } = await db()
      .from("perfis_publicos")
      .select("id,usuario,nome,foto")
      .in("id", faltam);
    if (error) throw error;
    for (const p of data ?? []) cachePessoas.set(p.id, p);
  }
  return new Map(
    ids.map((id) => [
      id,
      cachePessoas.get(id) ?? { id, usuario: null, nome: null, foto: null },
    ]),
  );
}

export async function perfilPorUsuario(
  usuario: string,
): Promise<PerfilPublico | null> {
  const { data, error } = await db()
    .from("perfis_publicos")
    .select("id,usuario,nome,foto,dados")
    .eq("usuario", usuario)
    .maybeSingle();
  if (error) throw error;
  const perfil = data as PerfilPublico | null;
  // o banco já manda os ocultos sem identificação; aqui vale mesmo antes do SQL
  if (perfil?.dados?.livros) perfil.dados = { ...perfil.dados, livros: anonimizar(perfil.dados.livros) };
  return perfil;
}

/** Limpa o termo para usar no filtro do PostgREST. */
function termoSeguro(t: string) {
  return t
    .replace(/^@/, "")
    .replace(/[,()%*\\]/g, " ")
    .trim();
}

export async function buscarPessoas(termo: string): Promise<PessoaResumo[]> {
  const t = termoSeguro(termo);
  if (t.length < 2) return [];
  const { data, error } = await db()
    .from("perfis_publicos")
    .select("id,usuario,nome,foto,so:dados->soEu")
    .or(`usuario.ilike.%${t}%,nome.ilike.%${t}%`)
    .neq("id", meuId() ?? "")
    .limit(30);
  if (error) throw error;
  const bl = await bloqueados();
  // quem escolheu "só eu" não aparece na busca, nem quem eu bloqueei
  return (data ?? []).filter((p) => (p as { so?: unknown }).so !== true && !bl.has(p.id)).slice(0, 20).map(({ id, usuario, nome, foto }) => ({ id, usuario, nome, foto }));
}

/** Sugestões: quem segue você e você ainda não segue, depois perfis recentes. */
export async function sugestoesDePessoas(): Promise<
  (PessoaResumo & { motivo: string })[]
> {
  const eu = meuId();
  if (!eu) return [];
  const [sigo, meSeguem, recentes] = await Promise.all([
    idsQueSigo(),
    db().from("seguidores").select("seguidor").eq("seguido", eu).limit(30),
    db()
      .from("perfis_publicos")
      .select("id,usuario,nome,foto,so:dados->soEu")
      .neq("id", eu)
      .not("usuario", "is", null)
      .order("atualizado_em", { ascending: false })
      .limit(30),
  ]);
  const deVolta = (meSeguem.data ?? [])
    .map((s) => s.seguidor)
    .filter((id) => !sigo.has(id));
  const pessoas = await pessoasPorId(deVolta);
  const lista = deVolta.map((id) => ({
    ...pessoas.get(id)!,
    motivo: "segue você",
  }));
  for (const p of (recentes.data ?? []).filter((x) => (x as { so?: unknown }).so !== true)) {
    if (!sigo.has(p.id) && !lista.some((x) => x.id === p.id))
      lista.push({ ...p, motivo: "chegou há pouco" });
  }
  const bl = await bloqueados();
  return lista.filter((p) => !bl.has(p.id)).slice(0, 12);
}

// ───────── seguir ─────────

export async function idsQueSigo(): Promise<Set<string>> {
  const eu = meuId();
  if (!eu) return new Set();
  const { data, error } = await db()
    .from("seguidores")
    .select("seguido")
    .eq("seguidor", eu);
  if (error) throw error;
  return new Set((data ?? []).map((s) => s.seguido));
}

export async function seguir(id: string, sim: boolean) {
  const eu = meuId();
  if (!eu) return;
  const r = sim
    ? await db().from("seguidores").upsert({ seguidor: eu, seguido: id })
    : await db()
        .from("seguidores")
        .delete()
        .eq("seguidor", eu)
        .eq("seguido", id);
  if (r.error) throw r.error;
}

export async function contagemSeguidores(id: string) {
  const [a, b] = await Promise.all([
    db()
      .from("seguidores")
      .select("*", { count: "exact", head: true })
      .eq("seguido", id),
    db()
      .from("seguidores")
      .select("*", { count: "exact", head: true })
      .eq("seguidor", id),
  ]);
  return { seguidores: a.count ?? 0, seguindo: b.count ?? 0 };
}

export async function listaDeSeguidores(
  id: string,
  tipo: "seguidores" | "seguindo",
): Promise<PessoaResumo[]> {
  const coluna = tipo === "seguidores" ? "seguidor" : "seguido";
  const filtro = tipo === "seguidores" ? "seguido" : "seguidor";
  const { data, error } = await db()
    .from("seguidores")
    .select(coluna)
    .eq(filtro, id)
    .order("criado_em", { ascending: false })
    .limit(200);
  if (error) throw error;
  const ids = (data ?? []).map((r) => (r as Record<string, string>)[coluna]);
  const pessoas = await pessoasPorId(ids);
  return ids.map((i) => pessoas.get(i)!);
}

// ───────── feed ─────────

const CAMPOS_ATIVIDADE =
  "id,autor,tipo,livro,nota,texto,clube_id,criado_em,clube:clubes(id,nome),curtidas(autor),comentarios(count)";

/** o feed não baixa a lista de curtidas: os números vêm de conversaDoFeed */
const CAMPOS_DO_FEED = CAMPOS_ATIVIDADE.replace(",curtidas(autor)", "");

/** uma leva do feed; `proxima` é de onde a leva seguinte continua (null: acabou) */
export type LevaDoFeed = { atividades: Atividade[]; proxima: string | null };
type LinhaDoFeed = { criado_em: string; id: string };
/** de onde continuar: a data e o id da última linha que o banco devolveu, antes de qualquer filtro do app */
const continuaEm = (linhas: LinhaDoFeed[], limite: number) => {
  const ultima = linhas[linhas.length - 1];
  return linhas.length < limite ? null : `${ultima.criado_em}|${ultima.id}`;
};
/** com o id junto, publicações do mesmo segundo não somem nem se repetem entre uma leva e outra */
const depoisDe = (cursor: string) => {
  const [em, id] = cursor.split("|");
  return `criado_em.lt."${em}",and(criado_em.eq."${em}",id.lt."${id}")`;
};

export async function levaDoFeed(quem: "todos" | "amigos", filtro: FiltroComunidade, antes: string | null = null, limite = 20): Promise<LevaDoFeed> {
  return quem === "todos" ? levaDeTodos(limite, filtro, antes, CAMPOS_DO_FEED) : levaDeAmigas(undefined, limite, filtro, antes, CAMPOS_DO_FEED);
}

/**
 * Quem começou, avançou ou terminou há pouco: a fileira de capas não depende de quantas publicações o feed trouxe.
 * Quem termina dando nota só publica "avaliou"; por isso vêm também as avaliações dessas mesmas pessoas.
 */
export async function movimentosRecentes(quem: "todos" | "amigos", limite = 100): Promise<Atividade[]> {
  const tipos = ["comecou", "progresso", "terminou"];
  const { atividades } = await (quem === "todos" ? levaDeTodos(limite, "todas", null, CAMPOS_DO_FEED, tipos) : levaDeAmigas(undefined, limite, "todas", null, CAMPOS_DO_FEED, tipos));
  if (!atividades.length) return [];
  const autores = [...new Set(atividades.map((a) => a.autor))];
  const { data } = await db()
    .from("atividades")
    .select(CAMPOS_DO_FEED)
    .eq("tipo", "avaliou")
    .is("clube_id", null)
    .in("autor", autores)
    .gte("criado_em", atividades[atividades.length - 1].criado_em)
    .order("criado_em", { ascending: false })
    .limit(200);
  return [...atividades, ...arrumar((data ?? []) as unknown as Atividade[])].sort((a, b) => b.criado_em.localeCompare(a.criado_em));
}

const arrumar = (lista: Atividade[]) => acertarMinhas(umaAvaliacaoPorLivro(semLivrosTirados(lista)));

/** já conferidas nesta visita: cada publicação é acertada no banco uma vez só */
const acertadas = new Set<string>();
/**
 * As minhas avaliações mostram o que está na estante agora. Se a resenha foi escrita depois da nota (ou o app
 * fechou antes de publicar), a publicação que já existe é completada, sem subir de novo no feed.
 */
function acertarMinhas(lista: Atividade[]): Atividade[] {
  const eu = meuId();
  if (!eu || !nuvemPronta()) return lista;
  const { livros, publicarNoFeed } = usePerfil.getState();
  if (publicarNoFeed === false) return lista;
  return lista.map((a) => {
    const agora = a.autor === eu ? avaliacaoDaEstante(a, livros) : null;
    if (!agora) return a;
    const nova = { ...a, nota: agora.nota, texto: agora.texto, livro: { ...a.livro, spoiler: agora.spoiler || undefined } };
    if (!acertadas.has(a.id)) {
      acertadas.add(a.id);
      void db().from("atividades").update({ nota: nova.nota, texto: nova.texto, livro: nova.livro }).eq("id", a.id).then(() => {}, () => {});
    }
    return nova;
  });
}

/** O feed: o que as amigas e você mesma andam lendo. */
export async function feedDeAmigas(autor?: string, limite = 60, filtro: FiltroComunidade = "todas"): Promise<Atividade[]> {
  return (await levaDeAmigas(autor, limite, filtro, null)).atividades;
}
async function levaDeAmigas(autor: string | undefined, limite: number, filtro: FiltroComunidade, antes: string | null, campos = CAMPOS_ATIVIDADE, tipos?: string[]): Promise<LevaDoFeed> {
  const eu = meuId();
  const [sigoIds, meusClubes] = await Promise.all([
    idsQueSigo(),
    eu
      ? db()
          .from("membros")
          .select("clube_id")
          .eq("usuario_id", eu)
          .then((r) => (r.data ?? []).map((m) => m.clube_id as string))
      : Promise.resolve([] as string[]),
  ]);
  const sigo = [...sigoIds, ...(eu ? [eu] : [])];
  if (autor && !sigo.includes(autor)) return { atividades: [], proxima: null };
  if (!sigo.length && !meusClubes.length) return { atividades: [], proxima: null };
  // quem eu sigo (fora dos clubes) + tudo o que acontece nos meus clubes
  const filtros = [
    ...(sigo.length
      ? [`and(autor.in.(${sigo.join(",")}),clube_id.is.null)`]
      : []),
    ...(meusClubes.length ? [`clube_id.in.(${meusClubes.join(",")})`] : []),
  ];
  const consulta = db()
    .from("atividades")
    .select(campos)
    .or(filtros.join(","));
  if (autor) consulta.eq("autor", autor);
  if (antes) consulta.or(depoisDe(antes));
  if (tipos) consulta.in("tipo", tipos);
  if (filtro !== "todas") {
    consulta.eq("tipo", tipoDoFiltro(filtro));
    if (filtro === "enquete" || filtro === "indicacao") consulta.eq("livro->>pedido", filtro);
    if (filtro === "post") consulta.is("livro->>pedido", null);
  }
  const { data, error } = await consulta.order("criado_em", { ascending: false }).order("id", { ascending: false })
    .limit(limite);
  if (error) throw error;
  const lista = (data ?? []) as unknown as Atividade[];
  const bl = await bloqueados();
  // as que subiram por causa de um comentário novo já vieram na primeira leva
  const comConversa = antes || tipos ? lista : await comConversaRecente(lista, !autor || autor === eu, campos);
  return { atividades: arrumar(comConversa.filter(a => atendeFiltro(a, filtro) && !bl.has(a.autor))), proxima: continuaEm(lista, limite) };
}

/** o feed de todo mundo: o que é público no app (nada de dentro dos clubes), do mais novo ao mais antigo */
export async function feedDeTodos(limite = 40, filtro: FiltroComunidade = "todas"): Promise<Atividade[]> {
  return (await levaDeTodos(limite, filtro, null)).atividades;
}
async function levaDeTodos(limite: number, filtro: FiltroComunidade, antes: string | null, campos = CAMPOS_ATIVIDADE, tipos?: string[]): Promise<LevaDoFeed> {
  const consulta = db()
    .from("atividades")
    .select(campos)
    .is("clube_id", null);
  if (antes) consulta.or(depoisDe(antes));
  if (tipos) consulta.in("tipo", tipos);
  if (filtro !== "todas") {
    consulta.eq("tipo", tipoDoFiltro(filtro));
    if (filtro === "enquete" || filtro === "indicacao") consulta.eq("livro->>pedido", filtro);
    if (filtro === "post") consulta.is("livro->>pedido", null);
  }
  const { data, error } = await consulta.order("criado_em", { ascending: false }).order("id", { ascending: false }).limit(limite);
  if (error) throw error;
  const bl = await bloqueados();
  const lista = (data ?? []) as unknown as Atividade[];
  return { atividades: arrumar(lista.filter(a => atendeFiltro(a, filtro) && !bl.has(a.autor))), proxima: continuaEm(lista, limite) };
}

/**
 * Publicações com comentário novo sobem no feed (como numa conversa):
 * inclui as minhas publicações mais antigas que alguém comentou nos últimos
 * 14 dias e ordena tudo pelo último movimento (publicação ou comentário).
 */
async function comConversaRecente(lista: Atividade[], incluirMinhas = true, campos = CAMPOS_ATIVIDADE): Promise<Atividade[]> {
  const eu = meuId();
  if (!eu) return lista;
  const desde = new Date(Date.now() - 14 * 86_400_000).toISOString();
  try {
    const ids = lista.map((a) => a.id);
    const [doFeed, nasMinhas] = await Promise.all([
      ids.length
        ? db()
            .from("comentarios")
            .select("atividade_id,criado_em")
            .in("atividade_id", ids)
            .gt("criado_em", desde)
        : Promise.resolve({ data: [], error: null }),
      incluirMinhas ? db()
        .from("comentarios")
        .select("atividade_id,criado_em,atividade:atividades!inner(autor)")
        .eq("atividade.autor", eu)
        .gt("criado_em", desde)
        .order("criado_em", { ascending: false })
        .limit(40) : Promise.resolve({ data: [], error: null }),
    ]);
    const ultimo = new Map<string, string>();
    for (const c of [...(doFeed.data ?? []), ...(nasMinhas.data ?? [])]) {
      const atual = ultimo.get(c.atividade_id);
      if (!atual || c.criado_em > atual) ultimo.set(c.atividade_id, c.criado_em);
    }
    const faltam = [...ultimo.keys()].filter((id) => !ids.includes(id));
    if (faltam.length) {
      const { data } = await db()
        .from("atividades")
        .select(campos)
        .in("id", faltam);
      lista = [...lista, ...((data ?? []) as unknown as Atividade[])];
    }
    const movimento = (a: Atividade) => {
      const c = ultimo.get(a.id);
      return c && c > a.criado_em ? c : a.criado_em;
    };
    return lista
      .map((a) => ({ ...a, ultimoComentarioEm: ultimo.get(a.id) ?? null }))
      .sort((a, b) => movimento(b).localeCompare(movimento(a)));
  } catch {
    return lista;
  }
}

/**
 * Minhas atualizações de livros que já tirei da estante não aparecem mais
 * (e são apagadas da nuvem). Só confere quando a estante já carregou da nuvem,
 * para nunca apagar nada por engano.
 */
function semLivrosTirados(lista: Atividade[]): Atividade[] {
  const eu = meuId();
  const livros = usePerfil.getState().livros;
  if (!eu || !nuvemPronta() || !livros.length) return lista;
  const tirados = lista.filter(
    (a) =>
      a.autor === eu &&
      !a.clube_id &&
      !ehSolto(a.livro) &&
      // comentário e trecho podem ser de um livro que nunca esteve na estante: esses ficam
      a.tipo !== "post" &&
      a.tipo !== "trecho" &&
      !livros.some((l) => l.id === a.livro?.id),
  );
  if (tirados.length)
    void db()
      .from("atividades")
      .delete()
      .in(
        "id",
        tirados.map((a) => a.id),
      )
      .then(
        () => {},
        () => {},
      );
  return lista.filter((a) => !tirados.includes(a));
}

/** Apaga da nuvem todas as minhas atualizações fora dos clubes (ao esvaziar a estante). */
export async function apagarMinhasAtividades() {
  const eu = meuId();
  if (!eu) return;
  await db()
    .from("atividades")
    .delete()
    .eq("autor", eu)
    .is("clube_id", null)
    .neq("tipo", "ficha");
}

/** Apaga da nuvem minhas atualizações (fora dos clubes) sobre um livro que saiu da estante. */
async function apagarAtividadesDoLivro(livroId: string) {
  const eu = meuId();
  if (!eu) return;
  await db()
    .from("atividades")
    .delete()
    .eq("autor", eu)
    .is("clube_id", null)
    .eq("livro->>id", livroId);
}

export async function atividadesDe(
  autor: string,
  limite = 30,
): Promise<Atividade[]> {
  const { data, error } = await db()
    .from("atividades")
    .select(CAMPOS_ATIVIDADE)
    .eq("autor", autor)
    .is("clube_id", null)
    .order("criado_em", { ascending: false })
    .limit(limite);
  if (error) throw error;
  return arrumar((data ?? []) as unknown as Atividade[]);
}

/** o que a pessoa escreveu na comunidade: sem progresso, "quer ler" e livros abertos ou terminados sem uma palavra */
export async function postsDe(autor: string, limite = 100): Promise<Atividade[]> {
  const { data, error } = await db()
    .from("atividades").select(CAMPOS_ATIVIDADE)
    .eq("autor", autor).is("clube_id", null)
    .in("tipo", ["post", "avaliou", "ficha", "trecho", "terminou"])
    .order("criado_em", { ascending: false }).limit(limite);
  if (error) throw error;
  return acertarMinhas(umaAvaliacaoPorLivro(((data ?? []) as unknown as Atividade[]).filter((a) => a.tipo !== "terminou" || a.nota || a.texto?.trim())));
}

/** publicações pelo id; as que a pessoa não pode ver não voltam do banco */
async function atividadesPorId(ids: string[]): Promise<Map<string, Atividade>> {
  if (!ids.length) return new Map();
  const { data, error } = await db().from("atividades").select(CAMPOS_ATIVIDADE).in("id", ids);
  if (error) throw error;
  const bl = await bloqueados();
  return new Map(((data ?? []) as unknown as Atividade[]).filter((a) => !bl.has(a.autor)).map((a) => [a.id, a]));
}

/** as respostas da pessoa, cada uma com a publicação e o comentário a que responde (nada de dentro dos clubes) */
export async function respostasDe(autor: string, limite = 80): Promise<{ resposta: Comentario; em: Atividade; pai: Comentario | null }[]> {
  const campos = "id,atividade_id,autor,texto,criado_em,resposta_a";
  const { data, error } = await db().from("comentarios").select(campos).eq("autor", autor).order("criado_em", { ascending: false }).limit(limite);
  if (error) throw error;
  const minhas = (data ?? []) as Comentario[];
  const paisIds = [...new Set(minhas.map((c) => c.resposta_a).filter((id): id is string => !!id))];
  const [onde, pais] = await Promise.all([
    atividadesPorId([...new Set(minhas.map((c) => c.atividade_id))]),
    paisIds.length ? db().from("comentarios").select(campos).in("id", paisIds) : Promise.resolve({ data: [], error: null }),
  ]);
  if (pais.error) throw pais.error;
  const porId = new Map(((pais.data ?? []) as Comentario[]).map((c) => [c.id, c]));
  return minhas.flatMap((c) => {
    const em = onde.get(c.atividade_id);
    return em && !em.clube_id ? [{ resposta: c, em, pai: c.resposta_a ? porId.get(c.resposta_a) ?? null : null }] : [];
  });
}

/** o que eu curti, da curtida mais nova à mais antiga; só para a própria pessoa */
export async function minhasCurtidas(limite = 80): Promise<Atividade[]> {
  const eu = meuId();
  if (!eu) return [];
  const { data, error } = await db().from("curtidas").select("atividade_id").eq("autor", eu).order("criado_em", { ascending: false }).limit(limite);
  if (error) throw error;
  const ids = (data ?? []).map((c) => c.atividade_id as string);
  const achadas = await atividadesPorId(ids);
  return ids.flatMap((id) => achadas.get(id) ?? []);
}

export async function apagarPublicacao(id: string) {
  const eu = meuId();
  if (!eu) throw new Error("entre na sua conta");
  const { error } = await db().from("atividades").delete().eq("id", id).eq("autor", eu);
  if (error) throw error;
}

let semColunasDaConversa = false;
/** as mensagens do clube (sem as fichas); com `livro`, só as daquele livro */
export async function atividadesDoClube(clube: string, livro?: string): Promise<Atividade[]> {
  const ler = (campos: string) => {
    const q = db().from("atividades").select(campos).eq("clube_id", clube).eq("tipo", "clube");
    return (livro ? q.eq("livro->>id", livro) : q).order("criado_em", { ascending: false }).limit(50);
  };
  let r = semColunasDaConversa ? await ler(CAMPOS_ATIVIDADE) : await ler(`${CAMPOS_ATIVIDADE},pagina,sorteio`);
  // banco ainda sem as colunas: lê sem elas (as marcações no texto continuam valendo)
  if (r.error && !semColunasDaConversa && (r.error.code === "42703" || r.error.code === "PGRST204" || /pagina|sorteio/.test(r.error.message ?? ""))) {
    semColunasDaConversa = true;
    r = await ler(CAMPOS_ATIVIDADE);
  }
  if (r.error) throw r.error;
  return (r.data ?? []) as unknown as Atividade[];
}

export async function memoriasDoClube(clubeId:string):Promise<Atividade[]>{const {data,error}=await db().from("atividades").select(CAMPOS_ATIVIDADE).eq("clube_id",clubeId).eq("tipo","clube").eq("livro->>id","memoria-"+clubeId).order("criado_em",{ascending:false}).limit(100);if(error)throw error;return (data??[]) as unknown as Atividade[];}

export async function atividade(id: string): Promise<Atividade | null> {
  const { data, error } = await db()
    .from("atividades")
    .select(CAMPOS_ATIVIDADE)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data as Atividade | null;
}

const LENDO: (keyof LivroSalvo)[] = [
  "id", "titulo", "autor", "capa", "status", "formato", "genero", "paginas", "paginaAtual", "unidadeProgresso", "capituloAtual",
  "totalCapitulos", "minutosOuvidos", "duracaoAudio", "percentualAtual", "iniciadoEm", "adicionadoEm", "atualizadoEm",
];

/** os livros de quem eu sigo, já com a pessoa (o banco filtra antes de mandar) */
async function livrosDeQuemSigo(filtro: Parameters<typeof livrosDe>[1]): Promise<{ pessoa: PessoaResumo; livros: LivroSalvo[] }[]> {
  const sigo = [...(await idsQueSigo())];
  if (!sigo.length) return [];
  const [pessoas, livros] = await Promise.all([pessoasPorId(sigo), livrosDe(sigo, filtro)]);
  return sigo.filter((id) => livros.has(id)).map((id) => ({ pessoa: pessoas.get(id)!, livros: livros.get(id)! }));
}

/** "lendo junto": para cada livro que estou lendo, quem que eu sigo também está lendo (mesmo id ou mesmo título) */
export async function lendoJunto(meus: { id: string; titulo: string }[]): Promise<Map<string, PessoaResumo[]>> {
  const mapa = new Map<string, PessoaResumo[]>();
  if (!meus.length) return mapa;
  for (const { pessoa, livros } of await livrosDeQuemSigo({ campos: LENDO, status: ["lendo"], livros: meus }))
    for (const m of meus)
      if (livros.some((l) => l.id === m.id || chaveDeTitulo(l.titulo ?? "") === chaveDeTitulo(m.titulo))) mapa.set(m.id, [...(mapa.get(m.id) ?? []), pessoa]);
  return mapa;
}

/** quem eu sigo e está lendo um dos livros que eu estou lendo agora */
export async function lendoOMesmo(meus: { id: string; titulo: string }[]): Promise<{ pessoa: PessoaResumo; livro: LivroSalvo }[]> {
  if (!meus.length) return [];
  return (await livrosDeQuemSigo({ campos: LENDO, status: ["lendo"], livros: meus })).flatMap(({ pessoa, livros }) => (livros[0] ? [{ pessoa, livro: livros[0] }] : []));
}

/** amigas lendo agora: o livro "lendo" mais recente de cada pessoa que você segue */
/** quando a leitura mexeu por último: progresso registrado, início ou entrada na estante */
const mexeuEm = (l: LivroSalvo) => [l.atualizadoEm, l.iniciadoEm, l.adicionadoEm].filter(Boolean).sort().at(-1) ?? "";

/** a leitura mais recente de cada pessoa que eu sigo, de quem mexeu por último para trás */
export async function lendoEntreAmigas(): Promise<{ pessoa: PessoaResumo; livro: LivroSalvo }[]> {
  return (await livrosDeQuemSigo({ campos: LENDO, status: ["lendo"] }))
    .flatMap(({ pessoa, livros }) => {
      const livro = [...livros].sort((a, b) => mexeuEm(b).localeCompare(mexeuEm(a)))[0];
      return livro ? [{ pessoa, livro }] : [];
    })
    .sort((a, b) => mexeuEm(b.livro).localeCompare(mexeuEm(a.livro)));
}

/** todos os livros que quem eu sigo está lendo agora (para a lista completa), dos mais recentes */
export async function todasLeiturasDasAmigas(): Promise<{ pessoa: PessoaResumo; livro: LivroSalvo }[]> {
  return (await livrosDeQuemSigo({ campos: LENDO, status: ["lendo"] }))
    .flatMap(({ pessoa, livros }) => livros.map((livro) => ({ pessoa, livro })))
    .sort((a, b) => mexeuEm(b.livro).localeCompare(mexeuEm(a.livro)));
}

/** o que quem eu sigo já leu, para marcar "fulana leu" no descobrir (guardado por 6 horas) */
export async function estantesDasAmigas(): Promise<{ pessoa: PessoaResumo; livros: LivroSalvo[] }[]> {
  const sigo = [...(await idsQueSigo())];
  if (!sigo.length) return [];
  return guardado(`leram|${meuId()}|${resumoDe(sigo)}`, 6 * 3_600_000, () => livrosDeQuemSigo({ campos: ["id", "titulo", "autor", "capa", "status", "nota", "lidoEm"], status: ["lido"] }));
}

/** as edições deste livro que estão em alguma estante do app; sem a função no banco, só a própria */
export async function edicoesNoApp(livro: Edicao): Promise<Edicao[]> {
  if (!livro.autor || /^autoria/i.test(livro.autor)) return [livro];
  const daAutoria = await guardado(`autoria|${chaveDeTitulo(livro.autor)}`, 24 * 3_600_000, async () => {
    const { data, error } = await db().rpc("livros_da_autoria", { p_autor: livro.autor });
    if (error) throw error;
    return (data ?? []) as Edicao[];
  }).catch(() => []);
  return edicoesDaObra(livro, daAutoria).slice(0, 8);
}

/** quem você segue e tem este livro na estante, em qualquer edição (o mesmo critério das notas: mesmo id ou mesmo título) */
export async function amigasComLivro(livro: { id: string; titulo: string }, edicoes: { id: string; titulo: string }[] = [livro]): Promise<{ pessoa: PessoaResumo; livro: LivroSalvo }[]> {
  // com mais de uma edição na estante, vale a que foi lida e avaliada
  const peso = (l: LivroSalvo) => (l.nota ? 4 : 0) + (l.status === "lido" ? 2 : 0) + (l.id === livro.id ? 1 : 0);
  return (await livrosDeQuemSigo({ livros: edicoes })).flatMap(({ pessoa, livros }) => (livros.length ? [{ pessoa, livro: [...livros].sort((a, b) => peso(b) - peso(a))[0] }] : []));
}

export async function curtir(atividadeId: string, sim: boolean) {
  const eu = meuId();
  if (!eu) return;
  const r = sim
    ? await db()
        .from("curtidas")
        .upsert({ atividade_id: atividadeId, autor: eu })
    : await db()
        .from("curtidas")
        .delete()
        .eq("atividade_id", atividadeId)
        .eq("autor", eu);
  if (r.error) throw r.error;
}

/** uma reação por pessoa em cada recado; `null` tira a que estava */
export async function reagir(atividadeId: string, emoji: string | null) {
  const eu = meuId();
  if (!eu) return;
  const tirar = await db().from("curtidas").delete().eq("atividade_id", atividadeId).eq("autor", eu);
  if (tirar.error) throw tirar.error;
  if (!emoji) return;
  // o coração é o padrão da coluna: vale mesmo antes de ela existir
  const { error } = await db().from("curtidas").insert({ atividade_id: atividadeId, autor: eu, ...(emoji === "♥" ? {} : { emoji }) });
  if (error) throw error;
}

/*
 * Reação à leitura de alguém que ainda não tem publicação sobre o livro
 * (supabase/reacoes-leituras-2026-12-11.sql).
 */
export async function reagirLeitura(dono: string, livro: { id: string; titulo: string }, emoji: string | null) {
  const eu = meuId();
  if (!eu) return;
  const tirar = await db().from("reacoes_leituras").delete().eq("dono", dono).eq("livro", livro.id).eq("autor", eu);
  if (tirar.error) throw tirar.error;
  if (!emoji) return;
  const { error } = await db().from("reacoes_leituras").insert({ dono, livro: livro.id, titulo: livro.titulo, autor: eu, emoji });
  if (error) throw error;
}

/** as minhas reações a leituras dessas pessoas; banco sem a tabela: nenhuma */
export async function minhasReacoesDeLeitura(donos: string[]): Promise<{ dono: string; livro: string; emoji: string; criado_em: string }[]> {
  const eu = meuId();
  if (!eu || !donos.length) return [];
  const { data, error } = await db().from("reacoes_leituras").select("dono,livro,emoji,criado_em").eq("autor", eu).in("dono", donos).gte("criado_em", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
  return error ? [] : (data ?? []);
}

export async function comentariosDe(
  atividadeId: string,
): Promise<Comentario[]> {
  const { data, error } = await db()
    .from("comentarios")
    .select("id,atividade_id,autor,texto,criado_em,resposta_a")
    .eq("atividade_id", atividadeId)
    .order("criado_em");
  if (error) throw error;
  const bl = await bloqueados();
  return (data ?? []).filter((c) => !bl.has(c.autor));
}

/** corações e respostas de várias mensagens de uma vez (a conversa do clube) */
export async function reacoesDe(ids: string[]): Promise<{ curtidas: { atividade_id: string; autor: string; emoji?: string }[]; respostas: Comentario[]; comEmoji: boolean }> {
  if (!ids.length) return { curtidas: [], respostas: [], comEmoji: false };
  // sem a coluna de emoji no banco (supabase/reacoes-2026-12-10.sql), fica só o coração
  const buscar = async () => {
    const r = await db().from("curtidas").select("atividade_id,autor,emoji").in("atividade_id", ids);
    return r.error ? { ...(await db().from("curtidas").select("atividade_id,autor").in("atividade_id", ids)), comEmoji: false } : { ...r, comEmoji: true };
  };
  const [curtidas, respostas] = await Promise.all([
    buscar(),
    db().from("comentarios").select("id,atividade_id,autor,texto,criado_em,resposta_a").in("atividade_id", ids).order("criado_em"),
  ]);
  if (curtidas.error) throw curtidas.error;
  if (respostas.error) throw respostas.error;
  return { curtidas: curtidas.data ?? [], respostas: respostas.data ?? [], comEmoji: curtidas.comEmoji };
}

export type NumerosDaConversa = { curtidas: number; curti: boolean; comentarios: number };
let semConversaDoFeed = false;
/** o que cada publicação do feed mostra: os números e os dois últimos comentários */
export async function conversaDoFeed(ids: string[]): Promise<{ numeros: Record<string, NumerosDaConversa>; respostas: Comentario[] }> {
  if (!ids.length) return { numeros: {}, respostas: [] };
  if (!semConversaDoFeed) {
    const { data, error } = await db().rpc("conversa_do_feed", { p_ids: ids });
    if (!error) {
      const linhas = (data ?? []) as (NumerosDaConversa & { atividade_id: string; ultimos: Comentario[] | null })[];
      return {
        numeros: Object.fromEntries(linhas.map((l) => [l.atividade_id, { curtidas: l.curtidas, curti: l.curti, comentarios: l.comentarios }])),
        respostas: linhas.flatMap((l) => l.ultimos ?? []),
      };
    }
    // sem a função no banco (supabase/feed-leve-2026-12-29.sql), conta aqui; outro erro segue adiante
    if (!/PGRST202|42883/.test(error.code ?? "")) throw error;
    semConversaDoFeed = true;
  }
  const { curtidas, respostas } = await reacoesDe(ids);
  const eu = meuId();
  const numeros: Record<string, NumerosDaConversa> = Object.fromEntries(ids.map((id) => [id, { curtidas: 0, curti: false, comentarios: 0 }]));
  for (const c of curtidas) { numeros[c.atividade_id].curtidas++; if (c.autor === eu) numeros[c.atividade_id].curti = true; }
  const ultimos = new Map<string, Comentario[]>();
  for (const r of respostas) { numeros[r.atividade_id].comentarios++; ultimos.set(r.atividade_id, [...(ultimos.get(r.atividade_id) ?? []).slice(-1), r]); }
  return { numeros, respostas: [...ultimos.values()].flat() };
}

export type ConversaDaResenha = NumerosDaConversa & { id: string; quando: string };
/** a publicação de cada avaliação deste livro, por pessoa, com as curtidas e os comentários dela */
export async function conversasDasResenhas(edicoes: { id: string; titulo: string }[]): Promise<Map<string, ConversaDaResenha>> {
  const buscar = (campo: string, valores: string[]) =>
    db().from("atividades").select("id,autor,criado_em").eq("tipo", "avaliou").is("clube_id", null).in(campo, [...new Set(valores)]).order("criado_em", { ascending: false }).limit(120);
  // a mesma obra pode ter outro código na estante de outra pessoa: vale também o título
  const [porId, porTitulo] = await Promise.all([buscar("livro->>id", edicoes.map((e) => e.id)), buscar("livro->>titulo", edicoes.map((e) => e.titulo))]);
  if (porId.error) throw porId.error;
  const linhas = new Map([...(porId.data ?? []), ...(porTitulo.data ?? [])].map((a) => [a.id as string, a]));
  const ids = [...linhas.keys()];
  const levas = await Promise.all(Array.from({ length: Math.ceil(ids.length / 60) }, (_, i) => conversaDoFeed(ids.slice(i * 60, i * 60 + 60))));
  const numeros = Object.assign({}, ...levas.map((l) => l.numeros)) as Record<string, NumerosDaConversa>;
  const porPessoa = new Map<string, ConversaDaResenha>();
  for (const a of linhas.values()) {
    const nova = { id: a.id as string, quando: a.criado_em as string, ...(numeros[a.id] ?? { curtidas: 0, curti: false, comentarios: 0 }) };
    const ja = porPessoa.get(a.autor);
    // quem avaliou mais de uma vez: vale a publicação com mais curtidas e, no empate, a mais nova
    if (!ja || nova.curtidas > ja.curtidas || (nova.curtidas === ja.curtidas && nova.quando > ja.quando)) porPessoa.set(a.autor, nova);
  }
  return porPessoa;
}

export async function comentar(atividadeId: string, texto: string, respostaA?: string | null): Promise<Comentario> {
  const eu = meuId();
  if (!eu) throw new Error("entre na sua conta para comentar");
  const inserir = () => db()
    .from("comentarios")
    .insert({ atividade_id: atividadeId, autor: eu, texto: texto.trim(), ...(respostaA ? { resposta_a: respostaA } : {}) })
    .select("id,atividade_id,autor,texto,criado_em,resposta_a")
    .single();
  let { data, error } = await inserir();
  // sessão vencida (app aberto há muito tempo): renova o acesso e tenta mais uma vez
  if (error && /jwt|401|42501|row-level security|permission/i.test(`${error.code} ${error.message}`)) {
    await db().auth.refreshSession().catch(() => null);
    ({ data, error } = await inserir());
  }
  if (error) throw error;
  return data as Comentario;
}

export type CurtidaComentario = { comentario_id: string; autor: string };
export async function curtidasComentarios(ids: string[]): Promise<CurtidaComentario[]> {
  if (!ids.length) return [];
  const { data, error } = await db().from("curtidas_comentarios").select("comentario_id,autor").in("comentario_id", ids);
  if (error) throw error;
  return data ?? [];
}
export async function curtirComentario(id: string, sim: boolean) {
  const eu = meuId();
  if (!eu) throw new Error("entre na sua conta");
  const { error } = sim
    ? await db().from("curtidas_comentarios").insert({ comentario_id: id, autor: eu })
    : await db().from("curtidas_comentarios").delete().eq("comentario_id", id).eq("autor", eu);
  if (error) throw error;
}
export async function apagarComentario(id: string) {
  const { error } = await db().from("comentarios").delete().eq("id", id);
  if (error) throw error;
}

/** Publica uma atividade no feed (usado pela estante e pelo clube). */
/** o trecho publicado é curto, para a comunidade não virar página inteira; a citação guardada no livro continua completa */
export const LIMITE_DO_TRECHO = 280;
export function trechoCurto(texto: string) {
  const t = texto.trim();
  if (t.length <= LIMITE_DO_TRECHO) return t;
  const corte = t.slice(0, LIMITE_DO_TRECHO - 1);
  return `${corte.slice(0, Math.max(corte.lastIndexOf(" "), LIMITE_DO_TRECHO - 60)).replace(/[\s,;:.–—-]+$/, "")}…`;
}

export async function publicarAtividade(a: {
  tipo: TipoAtividade;
  livro: LivroAtividade;
  nota?: number | null;
  texto?: string | null;
  clube_id?: string | null;
  /** a pessoa mandou publicar (botão "publicar"): vale mesmo com o feed desligado */
  explicito?: boolean;
  /** conversa do clube: até que página do livro a mensagem fala */
  pagina?: number | null;
  /** conversa do clube: o sorteio que escolheu a leitura */
  sorteio?: { ids: string[]; escolhido: string } | null;
}) {
  const eu = meuId();
  if (!supabase || !eu) return null;
  // configurações → privacidade: as leituras não vão sozinhas para o feed
  if (
    !a.explicito &&
    !a.clube_id &&
    usePerfil.getState().publicarNoFeed === false
  )
    return null;
  // livro oculto não vai sozinho para o feed
  if (!a.explicito && !a.clube_id && usePerfil.getState().livros.some((l) => l.oculto && l.id === a.livro.id)) return null;
  // capas enviadas pela pessoa (data URL) ficam só no perfil, não no feed
  const capa = a.livro.capa?.startsWith("data:") ? undefined : a.livro.capa;
  const base = {
    autor: eu,
    tipo: a.tipo,
    livro: {
      id: a.livro.id,
      titulo: a.livro.titulo,
      autor: a.livro.autor,
      capa,
      ...(a.livro.pedido ? { pedido: a.livro.pedido } : {}),
      ...(a.livro.opcoes ? { opcoes: a.livro.opcoes } : {}),
      ...(a.livro.spoiler ? { spoiler: true } : {}),
      ...(a.livro.valendo ? { valendo: a.livro.valendo } : {}),
      ...(a.livro.ponto ? { ponto: a.livro.ponto } : {}),
      ...(a.livro.abandonou ? { abandonou: true } : {}),
    },
    nota: a.nota ?? null,
    texto: (a.tipo === "trecho" && a.texto ? trechoCurto(a.texto) : a.texto?.trim()) || null,
    clube_id: a.clube_id ?? null,
  };
  const extras = { ...(a.pagina ? { pagina: Math.round(a.pagina) } : {}), ...(a.sorteio ? { sorteio: a.sorteio } : {}) };
  let r = await supabase.from("atividades").insert({ ...base, ...extras }).select("id").single();
  // banco ainda sem as colunas da conversa: guarda como marcação no começo do texto
  if (r.error && Object.keys(extras).length && (r.error.code === "42703" || r.error.code === "PGRST204")) {
    const { comPagina, doSorteio } = await import("@/lib/conversa");
    const texto = a.sorteio ? doSorteio(a.sorteio.ids, a.sorteio.escolhido) : comPagina(base.texto ?? "", a.pagina);
    r = await supabase.from("atividades").insert({ ...base, texto }).select("id").single();
  }
  if (r.error) throw r.error;
  return r.data.id as string;
}

/**
 * A avaliação de um livro é uma publicação só: mudar a nota ou escrever a resenha depois atualiza a que já existe,
 * com as curtidas e os comentários dela. Uma releitura é uma avaliação nova.
 */
async function publicarAvaliacao(l: LivroSalvo, releitura: boolean) {
  const eu = meuId();
  if (!supabase || !eu || usePerfil.getState().publicarNoFeed === false || l.oculto) return;
  const nota = l.nota ?? null;
  const texto = (l.resenha ?? l.anotacao)?.trim().slice(0, 4000) || null;
  const marcas = { ...(l.resenha && l.resenhaSpoiler ? { spoiler: true } : {}), ...(l.status === "abandonado" ? { abandonou: true } : {}) };
  const nova = () => publicarAtividade({ tipo: "avaliou", livro: { ...l, ...marcas }, nota, texto });
  if (releitura) return void (await nova());
  const { data, error } = await supabase.from("atividades").select("id,criado_em,texto,curtidas(autor),comentarios(count)")
    .eq("autor", eu).eq("tipo", "avaliou").is("clube_id", null).eq("livro->>id", l.id).order("criado_em", { ascending: false });
  if (error) throw error;
  type Linha = { id: string; criado_em: string; texto: string | null; curtidas: unknown[]; comentarios: { count: number }[] };
  const minhas = (data ?? []) as Linha[];
  if (!minhas.length) return void (await nova());
  const temConversa = (a: Linha) => a.curtidas.length > 0 || (a.comentarios[0]?.count ?? 0) > 0;
  const atual = minhas.find(temConversa) ?? minhas[0];
  const livro = { id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa?.startsWith("data:") ? undefined : l.capa, ...marcas };
  // a primeira resenha é novidade e sobe; corrigir a nota ou uma palavra fica onde está
  const criado_em = texto && !atual.texto ? new Date().toISOString() : atual.criado_em;
  const mudou = await supabase.from("atividades").update({ nota, texto, livro, criado_em }).eq("id", atual.id).select("id");
  let certa = atual.id;
  if (mudou.error || !mudou.data?.length) {
    // banco ainda sem a permissão de editar: entra uma no lugar da outra
    const r = await supabase.from("atividades").insert({ autor: eu, tipo: "avaliou", livro, nota, texto, clube_id: null, criado_em }).select("id").single();
    if (r.error) throw r.error;
    certa = r.data.id as string;
  }
  const sobram = minhas.filter((a) => a.id !== certa && !temConversa(a)).map((a) => a.id);
  if (sobram.length) await supabase.from("atividades").delete().in("id", sobram).eq("autor", eu);
}

const prioridade: Record<TipoAtividade, number> = {
  quer: 1,
  comecou: 2,
  terminou: 3,
  avaliou: 4,
  ficha: 5,
  progresso: 0,
  trecho: 0,
  clube: 0,
  post: 0,
};

/**
 * Observa a estante e publica no feed o que a pessoa faz: começou, terminou,
 * quer ler, avaliou. Junta mudanças seguidas do mesmo livro (ex.: terminou e
 * já avaliou) e publica só a mais importante. Devolve a função de desligar.
 */
let silencio = false;

/** Faz mudanças na estante sem publicar no feed (ex.: importar uma lista antiga). */
export function semPublicar(fazer: () => void) {
  silencio = true;
  try {
    fazer();
  } finally {
    silencio = false;
  }
}

export function iniciarAtividades() {
  if (!supabase) return () => {};
  const pendentes = new Map<string, TipoAtividade>();
  /** livros com progresso novo e com trecho novo (publicados à parte) */
  const progresso = new Set<string>();
  const trechos = new Set<string>();
  /** livros com uma releitura recém-concluída */
  const releituras = new Set<string>();
  let espera: ReturnType<typeof setTimeout> | undefined;

  /** um só cartão de progresso/trecho por livro: o novo substitui o anterior */
  async function trocar(tipo: "progresso" | "trecho", livroId: string) {
    const eu = meuId();
    if (!eu) return;
    await db()
      .from("atividades")
      .delete()
      .eq("autor", eu)
      .eq("tipo", tipo)
      .is("clube_id", null)
      .eq("livro->>id", livroId);
  }

  async function enviar() {
    const livros = usePerfil.getState().livros;
    for (const id of [...progresso]) {
      progresso.delete(id);
      const l = livros.find((x) => x.id === id);
      // terminou junto: o "terminou" já conta a história
      if (
        !l ||
        l.status !== "lendo" ||
        !l.paginas ||
        !l.paginaAtual ||
        pendentes.has(id)
      )
        continue;
      try {
        await trocar("progresso", id);
        await publicarAtividade({
          tipo: "progresso",
          livro: l,
          texto: `${l.paginaAtual}/${l.paginas}`,
        });
      } catch {
        /* sem internet: o feed só não recebe esta */
      }
    }
    for (const id of [...trechos]) {
      trechos.delete(id);
      const l = livros.find((x) => x.id === id);
      if (!l?.citacao?.trim()) continue;
      try {
        await trocar("trecho", id);
        await publicarAtividade({ tipo: "trecho", livro: l, texto: l.citacao });
      } catch {
        /* sem internet */
      }
    }
    const lote = [...pendentes];
    pendentes.clear();
    for (const [id, tipo] of lote) {
      const l = livros.find((x) => x.id === id);
      if (!l) continue;
      try {
        if (tipo === "avaliou") await publicarAvaliacao(l, releituras.delete(id));
        else await publicarAtividade({ tipo, livro: l });
      } catch {
        /* sem tabela social ou sem internet: o feed só não recebe esta */
      }
    }
  }

  const apagar = new Map<string, ReturnType<typeof setTimeout>>();

  // fechou ou trocou de app antes dos 4 segundos: publica já, para a resenha não ficar para trás
  const aoSair = () => {
    if (document.visibilityState !== "hidden" || !(pendentes.size || progresso.size || trechos.size)) return;
    clearTimeout(espera);
    void enviar();
  };
  document.addEventListener("visibilitychange", aoSair);

  const desligar = usePerfil.subscribe((s, antes) => {
    if (
      silencio ||
      !nuvemPronta() ||
      !meuId() ||
      !s.onboardingConcluido ||
      s.livros === antes.livros
    )
      return;
    // livro tirado da estante: some do feed. Espera 15s por causa do "desfazer".
    for (const a of antes.livros) {
      if (s.livros.some((l) => l.id === a.id) || apagar.has(a.id)) continue;
      apagar.set(
        a.id,
        setTimeout(() => {
          apagar.delete(a.id);
          if (!usePerfil.getState().livros.some((l) => l.id === a.id))
            void apagarAtividadesDoLivro(a.id).catch(() => {});
        }, 15000),
      );
    }
    for (const l of s.livros) {
      const a = antes.livros.find((x) => x.id === l.id);
      // acabou de ocultar: o que já estava no feed sai
      if (l.oculto && a && !a.oculto) void apagarAtividadesDoLivro(l.id).catch(() => {});
      // andou no livro (de pelo menos 5% ou 20 páginas desde a última vez)
      if (
        a &&
        l.status === "lendo" &&
        l.paginas &&
        l.paginaAtual &&
        l.paginaAtual !== a.paginaAtual
      ) {
        const andou = l.paginaAtual - (a.paginaAtual ?? 0);
        if (Math.abs(andou) >= Math.min(20, l.paginas * 0.05))
          progresso.add(l.id);
      }
      if ((l.citacao ?? "").trim() && (l.citacao ?? "") !== (a?.citacao ?? ""))
        trechos.add(l.id);
      if (a && l.status === "lido" && (l.releituras?.length ?? 0) > (a.releituras?.length ?? 0)) releituras.add(l.id);
      let tipo: TipoAtividade | null = null;
      if (
        l.nota &&
        (a?.nota !== l.nota || (a?.resenha ?? "") !== (l.resenha ?? ""))
      )
        tipo = "avaliou";
      else if (l.status !== a?.status)
        tipo =
          l.status === "lido"
            ? "terminou"
            : l.status === "lendo"
              ? "comecou"
              : l.status === "quero"
                ? "quer"
                : null;
      if (!tipo) continue;
      const atual = pendentes.get(l.id);
      if (!atual || prioridade[tipo] >= prioridade[atual])
        pendentes.set(l.id, tipo);
    }
    if (!pendentes.size && !progresso.size && !trechos.size) return;
    clearTimeout(espera);
    espera = setTimeout(() => void enviar(), 4000);
  });
  return () => {
    document.removeEventListener("visibilitychange", aoSair);
    desligar();
  };
}

// ───────── novidades ─────────

export type Novidade = {
  id: string;
  quando: string;
  pessoa: PessoaResumo | null;
  texto: string;
  citacao?: string;
  etiqueta: string;
  href: string;
  contexto?: "juntos";
  /** aviso de spoiler na minha resenha: o livro dela na estante */
  spoilerEm?: string;
  /** o livro de que o aviso fala, para mostrar a capa */
  livro?: LivroAtividade;
  /** o que foi curtido ("sua leitura de Hamnet"): curtidas no mesmo lugar viram um aviso só */
  curtido?: string;
  /** o comentário que dá para responder sem sair da tela */
  responder?: { atividade: string; comentario: string };
  /** convite para ler junto: a leitura que espera resposta */
  convite?: string;
};

/** minhas resenhas que um leitor avisou ter spoiler e que ainda não marquei (o banco nunca diz quem avisou) */
async function avisosNasMinhasResenhas() {
  const { data, error } = await db().rpc("avisos_nas_minhas_resenhas");
  // banco sem a função, ou sem rede: nada a avisar
  if (error) return [];
  const { livros } = usePerfil.getState();
  return ((data ?? []) as { livro_id: string; quando: string }[]).flatMap((a) => {
    const livro = livros.find((l) => l.id === a.livro_id);
    return livro?.resenha?.trim() && !livro.resenhaSpoiler ? [{ livro, quando: a.quando }] : [];
  });
}

/** convites do ler junto esperando a minha resposta (os de clube chegam por código) */
export async function convitesPendentes(): Promise<{ leitura_id: string; convidada_por: string | null; entrou_em: string }[]> {
  const eu = meuId();
  if (!eu || !supabase) return [];
  const { data, error } = await db()
    .from("leitura_junta_pessoas")
    .select("leitura_id,convidada_por,entrou_em")
    .eq("usuario_id", eu)
    .eq("estado", "convidada");
  // banco sem as colunas do convite, ou sem rede: nada a avisar
  return error ? [] : (data ?? []);
}

export async function novidades(): Promise<Novidade[]> {
  const eu = meuId();
  if (!eu) return [];
  const [bl, convites] = await Promise.all([bloqueados(), convitesPendentes()]);
  const curtidasEmMim = (campos: string) =>
    db()
      .from("curtidas")
      .select(campos)
      .eq("atividade.autor", eu)
      .neq("autor", eu)
      .order("criado_em", { ascending: false })
      .limit(30);
  const base = "criado_em,autor,atividade:atividades!inner(id,livro,autor,clube_id)";
  const [curt, coment, seg, enc] = await Promise.all([
    // sem a coluna de emoji no banco, a reação aparece como curtida
    (async () => {
      const r = await curtidasEmMim(`emoji,${base}`);
      return r.error ? curtidasEmMim(base) : r;
    })(),
    db()
      .from("comentarios")
      .select(
        "id,criado_em,autor,texto,atividade:atividades!inner(id,livro,autor,clube_id)",
      )
      .eq("atividade.autor", eu)
      .neq("autor", eu)
      .order("criado_em", { ascending: false })
      .limit(30),
    db()
      .from("seguidores")
      .select("seguidor,criado_em")
      .eq("seguido", eu)
      .order("criado_em", { ascending: false })
      .limit(30),
    db()
      .from("encontros")
      .select(
        "id,clube_id,titulo,quando,criado_por,criado_em,clube:clubes(nome)",
      )
      .neq("criado_por", eu)
      .order("criado_em", { ascending: false })
      .limit(20),
  ]);
  for (const r of [curt, coment, seg, enc]) if (r.error) throw r.error;
  // banco sem a tabela das leituras: essas reações só não aparecem
  const leituras = await db().from("reacoes_leituras").select("criado_em,autor,livro,titulo,emoji").eq("dono", eu).order("criado_em", { ascending: false }).limit(30);

  type AtivMin = {
    id: string;
    livro: LivroAtividade;
    clube_id?: string | null;
  };
  const um = <T>(v: T | T[]) => (Array.isArray(v) ? v[0] : v);
  const lista: (Omit<Novidade, "pessoa"> & { autor: string | null })[] = [];
  for (const c of convites)
    lista.push({
      id: `j-${c.leitura_id}`,
      quando: c.entrou_em,
      autor: c.convidada_por,
      texto: "te chamou pra ler junto",
      etiqueta: "convite",
      href: `/co-read/${c.leitura_id}`,
      convite: c.leitura_id,
    });
  const capaDe = (l?: LivroAtividade | null) => (l && !ehSolto(l) ? l : undefined);
  type CurtidaMin = { criado_em: string; autor: string; emoji?: string; atividade: AtivMin | AtivMin[] };
  for (const c of (curt.data ?? []) as unknown as CurtidaMin[]) {
    const a = um(c.atividade) as AtivMin;
    const curtido = ehSolto(a.livro) ? "sua publicação" : `sua ${a.clube_id ? "ficha" : "leitura"} de ${tituloLimpo(a.livro.titulo)}`;
    lista.push({
      id: `c-${a.id}-${c.autor}`,
      curtido,
      livro: capaDe(a.livro),
      quando: c.criado_em,
      autor: c.autor,
      texto: `${c.emoji && c.emoji !== "♥" ? `reagiu ${c.emoji} à` : "curtiu"} ${curtido}`,
      etiqueta: "curtida",
      contexto: a.clube_id ? "juntos" : undefined,
      href: `/atividade/${a.id}`,
    });
  }
  const naEstante = new Map(usePerfil.getState().livros.map((l) => [l.id, l]));
  for (const r of leituras.data ?? []) {
    lista.push({
      curtido: `sua leitura de ${tituloLimpo(r.titulo)}`,
      livro: naEstante.get(r.livro) ?? { id: r.livro, titulo: r.titulo, autor: "" },
      id: `l-${r.livro}-${r.autor}`,
      quando: r.criado_em,
      autor: r.autor,
      texto: `${r.emoji === "♥" ? "curtiu" : `reagiu ${r.emoji} à`} sua leitura de ${tituloLimpo(r.titulo)}`,
      etiqueta: "curtida",
      href: `/livro/${encodeURIComponent(r.livro)}`,
    });
  }
  for (const c of coment.data ?? []) {
    const a = um(c.atividade) as AtivMin;
    lista.push({
      id: `m-${c.id}`,
      quando: c.criado_em,
      autor: c.autor,
      texto: ehSolto(a.livro) ? "comentou na sua publicação" : `comentou em ${tituloLimpo(a.livro.titulo)}`,
      livro: capaDe(a.livro),
      responder: a.clube_id ? undefined : { atividade: a.id, comentario: c.id },
      citacao: a.clube_id ? undefined : /^\[p:/i.test(c.texto) ? "comentário com spoiler" : c.texto,
      etiqueta: "comentário",
      href: `${a.clube_id ? "/clubes/" + a.clube_id : "/atividade/" + a.id}#comentario-${c.id}`,
    });
  }
  for (const s of seg.data ?? []) {
    lista.push({
      id: `s-${s.seguidor}`,
      quando: s.criado_em,
      autor: s.seguidor,
      texto: "começou a seguir você",
      etiqueta: "pessoas",
      href: "",
    });
  }
  for (const e of enc.data ?? []) {
    const clube = um(e.clube) as { nome: string } | null;
    lista.push({
      id: `e-${e.id}`,
      quando: e.criado_em,
      autor: e.criado_por,
      texto: `marcou "${e.titulo}" para ${new Date(e.quando).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}`,
      etiqueta: clube?.nome ?? "clube",
      href: `/clubes/${e.clube_id}`,
    });
  }
  for (const { livro, quando } of await avisosNasMinhasResenhas())
    lista.push({
      id: `p-${livro.id}`,
      quando,
      autor: null,
      texto: `um leitor avisou que sua resenha de ${tituloLimpo(livro.titulo)} tem spoiler`,
      etiqueta: "spoiler",
      href: `/livro/${encodeURIComponent(livro.id)}`,
      spoilerEm: livro.id,
      livro,
    });
  const desde = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [conversa, coread] = await Promise.all([db().rpc("novidades_conversa", { desde, limite: 60 }), db().rpc("novidades_coread", { desde, limite: 60 })]);
  const idsConversa: string[] = (conversa.data ?? []).map((c: { atividade_id: string }) => c.atividade_id);
  const metas = idsConversa.length ? await db().from("atividades").select("id,clube_id,livro").in("id", idsConversa) : { data: [] };
  const clubes = new Map((metas.data ?? []).map(c => [c.id, c.clube_id]));
  const livrosDasMetas = new Map((metas.data ?? []).map(c => [c.id, capaDe(c.livro as LivroAtividade)]));
  for (const c of (conversa.data ?? []) as { id: string; criado_em: string; autor: string; tipo: string; atividade_id: string; comentario_id: string | null }[]) {
    lista.push({ id: c.id, quando: c.criado_em, autor: c.autor, livro: livrosDasMetas.get(c.atividade_id),
      curtido: c.tipo === "curtida" ? "sua resposta" : undefined,
      responder: c.tipo !== "curtida" && c.comentario_id && !clubes.get(c.atividade_id) ? { atividade: c.atividade_id, comentario: c.comentario_id } : undefined,
      texto: c.tipo === "curtida" ? "curtiu sua resposta" : c.tipo === "resposta" ? "respondeu seu comentário" : "mencionou você",
      etiqueta: c.tipo === "curtida" ? "curtida" : c.tipo === "resposta" ? "resposta" : "menção",
      href: clubes.get(c.atividade_id) ? `/clubes/${clubes.get(c.atividade_id)}#${c.comentario_id ? "comentario-" + c.comentario_id : "atividade-" + c.atividade_id}` : `/atividade/${c.atividade_id}${c.comentario_id ? "#comentario-" + c.comentario_id : ""}` });
  }
  for (const c of (coread.data ?? []) as { id: string; criado_em: string; autor: string; tipo: string; leitura_id: string; recado_id: string }[]) {
    lista.push({ id: c.id, quando: c.criado_em, autor: c.autor, curtido: c.tipo === "curtida" ? "seu recado no ler junto" : undefined,
      texto: c.tipo === "curtida" ? "curtiu seu recado no ler junto" : c.tipo === "resposta" ? "respondeu seu recado no ler junto" : "mencionou você no ler junto",
      etiqueta: "ler junto", href: `/co-read/${c.leitura_id}#recado-${c.recado_id}` });
  }
  const pessoas = await pessoasPorId(
    lista.map((n) => n.autor).filter((a): a is string => !!a),
  );
  return lista
    .map(({ autor, ...n }) => {
      const pessoa = autor ? (pessoas.get(autor) ?? null) : null;
      return {
        ...n,
        pessoa,
        href: n.href || (pessoa?.usuario ? `/u/${pessoa.usuario}` : ""),
      };
    })
    .sort((a, b) => b.quando.localeCompare(a.quando))
    .filter((n) => !(n.pessoa && bl.has(n.pessoa.id)));
}

/**
 * Quantas novidades chegaram depois de `desde` (curtidas, comentários,
 * seguidores e encontros dos clubes). Só conta, sem trazer os itens:
 * é o que acende o sininho no app e o número na aba do navegador.
 */
export async function contarNovidades(desde: string | null): Promise<number> {
  const eu = meuId();
  if (!eu || !supabase) return 0;
  const corte = desde ?? new Date(Date.now() - 14 * 86_400_000).toISOString();
  const conta = { count: "exact" as const, head: true };
  const [curt, coment, seg, enc] = await Promise.all([
    db()
      .from("curtidas")
      .select("autor,atividade:atividades!inner(autor)", conta)
      .eq("atividade.autor", eu)
      .neq("autor", eu)
      .gt("criado_em", corte),
    db()
      .from("comentarios")
      .select("autor,atividade:atividades!inner(autor)", conta)
      .eq("atividade.autor", eu)
      .neq("autor", eu)
      .gt("criado_em", corte),
    db()
      .from("seguidores")
      .select("seguidor", conta)
      .eq("seguido", eu)
      .gt("criado_em", corte),
    db()
      .from("encontros")
      .select("id", conta)
      .neq("criado_por", eu)
      .gt("criado_em", corte),
  ]);
  const leituras = await db().from("reacoes_leituras").select("autor", conta).eq("dono", eu).gt("criado_em", corte);
  // convite sem resposta continua contando, mesmo depois de visto
  const convites = (await convitesPendentes()).length;
  const [conversa, coread] = await Promise.all([db().rpc("novidades_conversa", { desde: corte, limite: 1000 }), db().rpc("novidades_coread", { desde: corte, limite: 1000 })]);
  const avisos = (await avisosNasMinhasResenhas()).filter((a) => Date.parse(a.quando) > Date.parse(corte)).length;
  return [curt, coment, seg, enc, leituras].reduce((t, r) => t + (r.count ?? 0), avisos + convites + (conversa.data?.length ?? 0) + (coread.data?.length ?? 0));
}

// ───────── utilidades de tela ─────────

/** Carrega dados assíncronos com estados de carregando/erro e um "tentar de novo". */
/**
 * O que já foi carregado nesta visita (por pessoa, consulta e parâmetros).
 * Voltar a uma tela mostra na hora o que ela tinha e atualiza por trás,
 * sem tela de carregamento.
 */
const consultas = new Map<string, unknown>();
const chaveDaConsulta = (buscar: () => unknown, deps: unknown[]) => {
  try {
    return `${meuId() ?? ""}|${buscar.toString()}|${JSON.stringify(deps)}`;
  } catch {
    return null;
  }
};

export function useConsulta<T>(buscar: () => Promise<T>, deps: unknown[]) {
  const conta = useMeuId();
  const chave = chaveDaConsulta(buscar, deps);
  const [estado, setEstado] = useState<{
    dados?: T;
    carregando: boolean;
    erro: unknown;
    conta: string | null;
  }>(() =>
    chave && consultas.has(chave)
      ? { dados: consultas.get(chave) as T, carregando: true, erro: null, conta }
      : { carregando: true, erro: null, conta },
  );
  const [versao, setVersao] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fn = useCallback(buscar, [...deps, conta]);
  useEffect(() => {
    let vivo = true;
    // troca de parâmetros: mostra o que já tinha guardado para eles (se tiver)
    setEstado((e) =>
      chave && consultas.has(chave)
        ? { dados: consultas.get(chave) as T, carregando: true, erro: null, conta }
        : { ...(e.conta === conta ? e : {}), carregando: true, erro: null, conta },
    );
    fn()
      .then((dados) => {
        if (meuId() !== conta) return;
        if (chave) consultas.set(chave, dados);
        if (vivo) setEstado({ dados, carregando: false, erro: null, conta });
      })
      .catch(
        (erro: unknown) =>
          vivo && meuId() === conta && setEstado((e) => ({ ...e, carregando: false, erro, conta })),
      );
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fn, versao]);
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  return {
    ...(estado.conta === conta ? estado : { dados: undefined, carregando: true, erro: null }),
    recarregar,
    /** troca os dados na hora (para respostas otimistas) */
    definir: (d: T) => {
      if (meuId() !== conta) return;
      if (chave) consultas.set(chave, d);
      setEstado({ dados: d, carregando: false, erro: null, conta });
    },
  };
}

/** "há 2 horas", "ontem", "12 out" */
export function quandoFoi(iso: string) {
  const d = new Date(iso);
  const min = Math.round((Date.now() - d.getTime()) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} ${h === 1 ? "hora" : "horas"}`;
  const dias = Math.round(h / 24);
  if (dias === 1) return "ontem";
  if (dias < 7)
    return d
      .toLocaleDateString("pt-BR", { weekday: "long" })
      .replace("-feira", "");
  return d
    .toLocaleDateString("pt-BR", { day: "numeric", month: "short" })
    .replace(".", "");
}

export function nomeDe(p: PessoaResumo | null | undefined) {
  return p?.nome || (p?.usuario ? `@${p.usuario}` : "alguém");
}

/* enquetes do feed (supabase/falta-rodar-2026-12-11.sql). banco sem a tabela: devolve null */
export async function votosDaEnquete(atividadeId: string): Promise<{ autor: string; opcao: number }[] | null> {
  const { data, error } = await db().from("enquete_votos").select("autor,opcao").eq("atividade_id", atividadeId);
  return error ? null : (data ?? []);
}

export async function enquetesProntas() {
  const { error } = await db().from("enquete_votos").select("opcao").limit(1);
  return !error;
}

export async function votar(atividadeId: string, opcao: number) {
  const eu = meuId();
  if (!eu) return;
  const { error } = await db().from("enquete_votos").upsert({ atividade_id: atividadeId, autor: eu, opcao }, { onConflict: "atividade_id,autor" });
  if (error) throw error;
}
