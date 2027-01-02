"use client";

import type { LivroSalvo } from "@/lib/perfil-store";
import { useParaComecar } from "@/lib/comecar-no-clube";
import { dadosDaEntrada, mesmaObra, paginaNaEdicao } from "@/lib/jornada-leitura";
import { livrosDe } from "@/lib/estantes-publicas";
import { identidadeParaGravar } from "@/lib/identidade";
import { pausarCelebracoes } from "@/lib/celebrar";
import { semEmbutidas, subirImagem, temEmbutida } from "@/lib/armazenamento";
import { nuvemPronta } from "@/lib/nuvem";
import { usePerfil } from "@/lib/perfil-store";
import {
  meuId,
  pessoasPorId,
  publicarAtividade,
  semPublicar,
  type PessoaResumo,
} from "@/lib/social";
import { supabase } from "@/lib/supabase";

/**
 * Clubes de leitura: o clube, membros, livros (sugestões → leitura da vez → lidos),
 * votos, fichas e agenda. Tabelas em supabase/social.sql.
 */

export type Clube = {
  id: string;
  nome: string;
  descricao: string | null;
  codigo: string;
  capa: string | null;
  /** a foto redonda do clube */
  foto?: string | null;
  criado_por: string;
  criado_em: string;
  /** sugestões por pessoa por mês (null = sem limite) */
  limite_sugestoes: number | null;
  /** "o que a gente amou" escolhido à mão (ids dos livros do clube); vazio = automático */
  favoritos?: string[] | null;
  /** máximo de pessoas no clube (null = sem limite) */
  max_membros: number | null;
  /** o código de convite vale até aqui */
  codigo_expira_em: string | null;
  /** id do tema (mesmas opções de @/lib/dados → temas) */
  tema: string | null;
  /** até 3 perguntas próprias do clube, que entram na ficha */
  perguntas?: string[] | null;
  /** a ficha que o clube pede no fim da leitura (null = rápida) */
  ficha?: "rapida" | "completa" | null;
  /** como o clube escolhe os livros (ver modosDeEscolha) */
  escolha?: ModoEscolha | null;
  /** club studio: identidade visual completa (ver @/lib/identidade); null = só o tema antigo */
  identidade?: unknown;
  /** metas anuais do clube: { "2026": 12 } */
  metas?: unknown;
};

export type ModoEscolha = "fila" | "votacao" | "rodizio" | "moderadora" | "sorteio";

/** os jeitos de um clube escolher o próximo livro (o app se adapta a cada um) */
export const modosDeEscolha: { id: ModoEscolha; nome: string; descricao: string }[] = [
  { id: "fila", nome: "fila de sugestões", descricao: "cada pessoa sugere e todos os livros são lidos, na ordem em que foram sugeridos" },
  { id: "votacao", nome: "votação", descricao: "cada pessoa sugere e o clube vota: a mais votada vira a próxima leitura" },
  { id: "rodizio", nome: "rodízio", descricao: "cada vez uma pessoa escolhe o livro, na ordem de quem entrou no clube" },
  { id: "moderadora", nome: "quem modera escolhe", descricao: "a moderação escolhe a próxima leitura (as sugestões são ideias)" },
  { id: "sorteio", nome: "sorteio", descricao: "o app sorteia a próxima leitura entre as sugestões" },
];

/**
 * "sugestão de irla" / "escolhido por wane" / "escolha da moderação · ideia de wane" — adapta a
 * frase ao jeito do clube de escolher o próximo livro (nada para livros do histórico):
 * - rodízio: é sempre a vez de alguém, nunca uma "sugestão" → "escolhido por X"
 * - quem modera escolhe: se veio de uma sugestão que ficou esperando, credita quem sugeriu;
 *   se a moderação escolheu direto (sem sugestão parada), só "escolhido pela moderação"
 * - sorteio: quem sugeriu continua sendo quem sugeriu, mas marca quando passou pela roleta de fato
 * - votação: soma quantos votos a sugestão teve, se teve
 * - fila de sugestões: só "sugestão de X"
 */
export function quemTrouxe(l: LivroDoClube, membros: Membro[], eu: string | null, modo: ModoEscolha): string | null {
  if (l.livro.historico) return null;
  const nome = (id: string | null) =>
    id === eu
      ? "você"
      : (membros.find((m) => m.usuario_id === id)?.pessoa?.nome ??
        membros.find((m) => m.usuario_id === id)?.pessoa?.usuario ??
        "alguém");
  // virou leitura quase assim que foi criado, sem ficar esperando como sugestão (indica escolha/sorteio direto)
  const direto =
    !!l.sugerido_por &&
    l.estado !== "sugerido" &&
    !!l.iniciado_em &&
    Math.abs(new Date(l.iniciado_em).getTime() - new Date(l.criado_em).getTime()) < 15 * 60e3;
  if (modo === "rodizio") return l.sugerido_por ? `escolhido por ${nome(l.sugerido_por)}` : null;
  if (modo === "moderadora") return direto || !l.sugerido_por ? "escolhido pela moderação" : `escolha da moderação · ideia de ${nome(l.sugerido_por)}`;
  if (!l.sugerido_por) return null;
  if (modo === "sorteio") return `sugestão de ${nome(l.sugerido_por)}${direto ? "" : " · sorteado"}`;
  if (modo === "votacao" && l.votos.length > 0) return `sugestão de ${nome(l.sugerido_por)} · ${l.votos.length} ${l.votos.length === 1 ? "voto" : "votos"}`;
  return `sugestão de ${nome(l.sugerido_por)}`;
}

export const modoDe = (c: Pick<Clube, "escolha">): ModoEscolha => c.escolha ?? "fila";

/** rodízio: de quem é a vez de escolher (a pessoa seguinte a quem escolheu a última leitura) */
export function vezDe(livros: LivroDoClube[], membros: Membro[]): Membro | null {
  if (!membros.length) return null;
  const ultima = [...livros]
    .filter((l) => l.estado !== "sugerido")
    .sort((a, b) => (b.iniciado_em ?? b.criado_em).localeCompare(a.iniciado_em ?? a.criado_em))[0];
  const i = ultima ? membros.findIndex((m) => m.usuario_id === ultima.sugerido_por) : -1;
  return membros[(i + 1) % membros.length];
}
export type Papel = "moderadora" | "organizadora" | "membro";

/** os cargos do clube e o que cada um pode */
export const cargos: { id: Papel; nome: string; descricao: string }[] = [
  { id: "moderadora", nome: "moderador", descricao: "cuida de tudo: informações do clube, cargos, leituras e membros" },
  { id: "organizadora", nome: "organizador", descricao: "escolhe e encerra leituras, marca encontros, convida e tira membros" },
  { id: "membro", nome: "membro", descricao: "lê, sugere, vota e escreve fichas" },
];

/** pode cuidar da leitura, da agenda, dos convites e das membros */
export const organiza = (p: Papel | null | undefined) =>
  p === "moderadora" || p === "organizadora";

/** escolhe os favoritos do clube ("o que a gente amou"); [] volta ao automático */
export async function definirFavoritosDoClube(clubeId: string, ids: string[]) {
  const { error } = await db().rpc("definir_favoritos_do_clube", {
    p_clube: clubeId,
    p_ids: ids,
  });
  if (error) throw error;
}

/** muda o cargo de alguém (só quem modera; o clube nunca fica sem moderadora) */
export async function mudarPapel(clubeId: string, usuarioId: string, papel: Papel) {
  const { error } = await db().rpc("mudar_papel", {
    p_clube: clubeId,
    p_usuario: usuarioId,
    p_papel: papel,
  });
  if (error) throw error;
}
export type Membro = {
  usuario_id: string;
  papel: Papel;
  entrou_em: string;
  pessoa: PessoaResumo;
};

export type LivroDoClube = {
  id: string;
  clube_id: string;
  livro: {
    id: string;
    titulo: string;
    autor: string;
    capa?: string;
    paginas?: number;
    clima?: string[];
    /** entrou pelo histórico (importado/“já lido”): não dá para saber quem sugeriu */
    historico?: boolean;
  };
  estado: "sugerido" | "lendo" | "lido";
  sugerido_por: string | null;
  motivo: string | null;
  rodada: number | null;
  prazo: string | null;
  iniciado_em: string | null;
  encerrado_em: string | null;
  criado_em: string;
  /** ordem de preferência entre as sugestões da própria pessoa (só existe depois do SQL de 2026-12-22) */
  preferencia?: number | null;
  votos: { usuario_id: string }[];
  /** fichas de antes do app (da revista do clube), de quem ainda não escreveu a ficha aqui */
  fichas_antigas?: FichaAntiga[] | null;
};

/** uma ficha que veio de fora (ex.: a revista em PDF), com o nome da pessoa no lugar da conta */
export type FichaAntiga = {
  pessoa: string;
  nota?: number | null;
  notas?: Partial<Record<Criterio, number>>;
  personagem?: string | null;
  citacao?: string | null;
  resenha?: string | null;
  iniciadoEm?: string | null;
  lidoEm?: string | null;
};

export const primeiroNome = (t?: string | null) =>
  (t ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .split(/\s+/)[0];

/**
 * As fichas de um livro do clube: as escritas no app + as antigas de quem ainda não
 * escreveu aqui (a ficha nova de alguém substitui a antiga com o mesmo nome).
 * As antigas viram fichas com autor "antiga:<nome>".
 */
export function fichasComAntigas(
  l: LivroDoClube,
  reais: Ficha[],
  membros: Membro[],
): Ficha[] {
  // nomes parecidos são a mesma pessoa ("wane" no app e "Wanessa" na revista)
  const nomesComFicha = reais.flatMap((f) => {
    const p = membros.find((m) => m.usuario_id === f.autor)?.pessoa;
    return [primeiroNome(p?.nome), primeiroNome(p?.usuario)].filter((n) => n.length >= 3);
  });
  const mesmaPessoa = (nome: string) => {
    const n = primeiroNome(nome);
    return nomesComFicha.some(
      (x) => x === n || (x.length >= 4 && n.startsWith(x)) || (n.length >= 4 && x.startsWith(n)),
    );
  };
  const antigas = (l.fichas_antigas ?? [])
    .filter((a) => a.pessoa && !mesmaPessoa(a.pessoa))
    .map(
      (a, i): Ficha => ({
        id: `antiga-${l.id}-${i}`,
        clube_livro_id: l.id,
        autor: `antiga:${a.pessoa}`,
        notas: a.notas ?? {},
        nota: a.nota ?? null,
        personagem: a.personagem ?? null,
        citacao: a.citacao ?? null,
        texto: a.resenha ?? null,
        spoiler: false,
        criado_em: a.lidoEm ?? l.encerrado_em ?? l.criado_em,
      }),
    );
  return [...reais, ...antigas];
}

/** a pessoa de uma ficha: da conta, ou só o nome (fichas antigas) */
export function pessoaDaFicha(
  autor: string,
  membros: Membro[],
): PessoaResumo | null {
  if (autor.startsWith("antiga:"))
    return {
      id: autor,
      usuario: null,
      nome: autor.slice(7),
      foto: null,
    } as PessoaResumo;
  return membros.find((m) => m.usuario_id === autor)?.pessoa ?? null;
}

export const criterios = ["personagens", "plot", "escrita", "final"] as const;
export type Criterio = (typeof criterios)[number];

export type Ficha = {
  id: string;
  clube_livro_id: string;
  autor: string;
  notas: Partial<Record<Criterio, number>>;
  nota: number | null;
  personagem: string | null;
  citacao: string | null;
  texto: string | null;
  spoiler: boolean;
  /** respostas às perguntas do clube (o texto da pergunta vai junto, para não se perder se ela mudar) */
  respostas?: RespostaDaFicha[] | null;
  criado_em: string;
};
export type RespostaDaFicha = { pergunta: string; resposta: string };

export const statusLeitura = ["nao_comecei", "lendo", "terminei"] as const;
export type StatusLeitura = (typeof statusLeitura)[number];
export const unidadesMarca = ["pagina", "capitulo"] as const;
export type UnidadeMarca = (typeof unidadesMarca)[number];
export type Progresso = {
  clube_livro_id: string;
  usuario_id: string;
  status: StatusLeitura;
  unidade: UnidadeMarca | null;
  numero: number | null;
  atualizado_em: string;
};

export type Encontro = {
  id: string;
  clube_id: string;
  titulo: string;
  quando: string;
  local: string | null;
  criado_por: string | null;
  criado_em: string;
};

function db() {
  if (!supabase) throw new Error("sem nuvem");
  return supabase;
}

// "*": colunas novas (ex.: fichas_antigas) aparecem quando o banco for atualizado, sem quebrar antes
const CAMPOS_LIVRO = "*,votos(usuario_id)";

// ───────── clubes ─────────

export type ResumoClube = Clube & {
  membros: string[];
  lendo: LivroDoClube | null;
  sugestoes: number;
  /** as sugestões abertas, para o card mostrar as capas */
  sugeridos: LivroDoClube[];
  votaram: number;
};

export async function meusClubes(): Promise<ResumoClube[]> {
  const eu = meuId();
  if (!eu) return [];
  const { data: minhas, error } = await db()
    .from("membros")
    .select("clube_id")
    .eq("usuario_id", eu);
  if (error) throw error;
  const ids = (minhas ?? []).map((m) => m.clube_id);
  if (!ids.length) return [];
  const [clubes, membros, livros] = await Promise.all([
    db()
      .from("clubes")
      .select("*")
      .in("id", ids)
      .order("criado_em", { ascending: false }),
    db().from("membros").select("clube_id,usuario_id").in("clube_id", ids),
    db()
      .from("clube_livros")
      .select(CAMPOS_LIVRO)
      .in("clube_id", ids)
      .in("estado", ["lendo", "sugerido"]),
  ]);
  for (const r of [clubes, membros, livros]) if (r.error) throw r.error;
  return (clubes.data as Clube[]).map((c) => {
    const ls = (livros.data as LivroDoClube[]).filter(
      (l) => l.clube_id === c.id,
    );
    const sug = ls.filter((l) => l.estado === "sugerido");
    return {
      ...c,
      membros: (membros.data ?? [])
        .filter((m) => m.clube_id === c.id)
        .map((m) => m.usuario_id),
      lendo: ls.find((l) => l.estado === "lendo") ?? null,
      sugestoes: sug.length,
      sugeridos: sug,
      votaram: new Set(sug.flatMap((l) => l.votos.map((v) => v.usuario_id)))
        .size,
    };
  });
}

export async function clube(id: string): Promise<Clube | null> {
  const { data, error } = await db()
    .from("clubes")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data as Clube | null;
}

export async function membrosDe(clubeId: string): Promise<Membro[]> {
  const { data, error } = await db()
    .from("membros")
    .select("usuario_id,papel,entrou_em")
    .eq("clube_id", clubeId)
    .order("entrou_em");
  if (error) throw error;
  const pessoas = await pessoasPorId((data ?? []).map((m) => m.usuario_id));
  return (data ?? []).map((m) => ({
    ...(m as Omit<Membro, "pessoa">),
    pessoa: pessoas.get(m.usuario_id)!,
  }));
}

export async function criarClube(
  nome: string,
  descricao: string,
  capa: string | null,
): Promise<string> {
  const { data, error } = await db().rpc("criar_clube", {
    p_nome: nome,
    p_descricao: descricao,
  });
  if (error) throw error;
  const id = data as string;
  if (capa) await db().from("clubes").update({ capa: (await subirImagem(capa)) ?? capa }).eq("id", id);
  return id;
}

export class ConviteInvalido extends Error {}

/** Entra pelo código. Convite vencido ou clube cheio viram ConviteInvalido com a explicação. */
export async function entrarNoClube(codigo: string): Promise<string | null> {
  const { data, error } = await db().rpc("entrar_no_clube", {
    p_codigo: codigo,
  });
  if (error) {
    if (/expirado/i.test(error.message))
      throw new ConviteInvalido(
        "esse convite venceu. peça um código novo para quem te chamou.",
      );
    if (/cheio/i.test(error.message))
      throw new ConviteInvalido(
        "esse clube já está com todas as vagas preenchidas.",
      );
    throw error;
  }
  if (data) await sincronizarMinhaEstante(true, data as string);
  return (data as string | null) ?? null;
}

/** Gera um código novo (o antigo para de valer) — só moderadora. */
export async function novoCodigo(clubeId: string): Promise<string> {
  const { data, error } = await db().rpc("novo_codigo", { p_clube: clubeId });
  if (error) throw error;
  return data as string;
}

export function conviteVencido(c: Clube) {
  return (
    !!c.codigo_expira_em && new Date(c.codigo_expira_em).getTime() < Date.now()
  );
}

/** Quantas sugestões você já fez neste clube no mês corrente. */
export async function minhasSugestoesNoMes(clubeId: string): Promise<number> {
  const eu = meuId();
  if (!eu) return 0;
  const inicio = new Date();
  inicio.setDate(1);
  inicio.setHours(0, 0, 0, 0);
  const { count, error } = await db()
    .from("clube_livros")
    .select("*", { count: "exact", head: true })
    .eq("clube_id", clubeId)
    .eq("sugerido_por", eu)
    .gte("criado_em", inicio.toISOString());
  if (error) throw error;
  return count ?? 0;
}

export async function editarClube(
  id: string,
  dados: Partial<
    Pick<
      Clube,
      | "nome"
      | "descricao"
      | "capa"
      | "foto"
      | "limite_sugestoes"
      | "max_membros"
      | "tema"
      | "escolha"
      | "ficha"
      | "perguntas"
      | "identidade"
      | "metas"
    >
  >,
) {
  // foto, capa e imagens da identidade vão para o Storage; o clube guarda só os links
  const limpos = temEmbutida(dados) ? await semEmbutidas(dados) : dados;
  const { error } = await db().from("clubes").update(limpos.identidade ? { ...limpos, identidade: identidadeParaGravar(limpos.identidade) } : limpos).eq("id", id);
  if (error) throw error;
}

/** clube antigo com imagens dentro dos dados: quem organiza leva para o Storage ao abrir */
export async function tirarImagensDoClube(c: Pick<Clube, "id" | "foto" | "capa" | "identidade">) {
  const dados = { foto: c.foto, capa: c.capa, identidade: c.identidade };
  if (!temEmbutida(dados)) return false;
  const limpos = await semEmbutidas(dados);
  if (temEmbutida(limpos)) return false;
  const { error } = await db().from("clubes").update(limpos).eq("id", c.id);
  return !error;
}

export async function apagarClube(id: string) {
  const { error } = await db().from("clubes").delete().eq("id", id);
  if (error) throw error;
}

export async function tirarMembro(clubeId: string, usuarioId: string) {
  const { error } = await db()
    .from("membros")
    .delete()
    .eq("clube_id", clubeId)
    .eq("usuario_id", usuarioId);
  if (error) throw error;
}

// ───────── livros do clube ─────────

export async function livrosDoClube(clubeId: string): Promise<LivroDoClube[]> {
  const { data, error } = await db()
    .from("clube_livros")
    .select(CAMPOS_LIVRO)
    .eq("clube_id", clubeId)
    .order("criado_em", { ascending: false });
  if (error) throw error;
  return (data ?? []) as LivroDoClube[];
}

export async function livroDoClube(id: string): Promise<LivroDoClube | null> {
  const { data, error } = await db()
    .from("clube_livros")
    .select(CAMPOS_LIVRO)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data as LivroDoClube | null;
}

export async function sugerir(
  clubeId: string,
  livro: LivroDoClube["livro"],
  motivo: string,
) {
  const eu = meuId();
  const { error } = await db()
    .from("clube_livros")
    .insert({
      clube_id: clubeId,
      livro,
      motivo: motivo.trim() || null,
      sugerido_por: eu,
      estado: "sugerido",
    });
  if (error) throw error;
}

/** as sugestões de uma pessoa na ordem que ela prefere; as ainda sem ordem vêm depois, da mais antiga à mais nova */
export const porPreferencia = (a: LivroDoClube, b: LivroDoClube) =>
  (a.preferencia ?? Number.MAX_SAFE_INTEGER) - (b.preferencia ?? Number.MAX_SAFE_INTEGER) || a.criado_em.localeCompare(b.criado_em);

export async function ordenarMinhasSugestoes(clubeId: string, ids: string[]) {
  const { error } = await db().rpc("ordenar_minhas_sugestoes", { p_clube: clubeId, p_ids: ids });
  if (error) throw error;
}

/** Moderadora escolhe um livro direto (sem passar pela votação) e já começa a leitura. */
export async function escolherLivroDaVez(
  clubeId: string,
  livro: LivroDoClube["livro"],
  prazo: string | null,
  inicio?: string,
) {
  const eu = meuId();
  const { data, error } = await db()
    .from("clube_livros")
    .insert({
      clube_id: clubeId,
      livro,
      sugerido_por: eu,
      estado: "sugerido",
      motivo: null,
    })
    .select("id")
    .single();
  if (error) throw error;
  await comecarLeitura(clubeId, data.id as string, prazo, inicio);
}

/** Tira um livro da estante do clube, seja sugestão, leitura da vez ou já lido. */
export async function apagarLivroDoClube(id: string) {
  const { error } = await db().from("clube_livros").delete().eq("id", id);
  if (error) throw error;
}

export async function trocarMinhaSugestao(id: string, livro: LivroDoClube["livro"]) {
  const { data, error } = await db().rpc("trocar_minha_sugestao", { p_id: id, p_livro: livro });
  if (error || !data) throw error ?? new Error("sugestão não encontrada");
}

export async function votar(livroId: string, sim: boolean) {
  const eu = meuId();
  if (!eu) return;
  const r = sim
    ? await db()
        .from("votos")
        .upsert({ clube_livro_id: livroId, usuario_id: eu })
    : await db()
        .from("votos")
        .delete()
        .eq("clube_livro_id", livroId)
        .eq("usuario_id", eu);
  if (r.error) throw r.error;
}

/** Começa a leitura da vez (só moderadora): encerra a anterior, numera a rodada e marca o prazo. */
export async function comecarLeitura(
  clubeId: string,
  livroId: string,
  prazo: string | null,
  inicio?: string,
) {
  const livros = await livrosDoClube(clubeId);
  const atual = livros.find((l) => l.estado === "lendo");
  if (atual) await encerrarLeitura(atual.id);
  const rodada = Math.max(0, ...livros.map((l) => l.rodada ?? 0)) + 1;
  const iniciado_em = inicio
    ? new Date(`${inicio}T12:00:00`).toISOString()
    : new Date().toISOString();
  const { error } = await db()
    .from("clube_livros")
    .update({ estado: "lendo", rodada, prazo, iniciado_em })
    .eq("id", livroId);
  if (error) throw error;
  // quem escolheu também responde se começa agora ou depois
  void sincronizarMinhaEstante(true);
  // aparece no feed de quem é do clube
  const livro = livros.find((l) => l.id === livroId)?.livro;
  if (livro)
    await publicarAtividade({
      tipo: "clube",
      livro,
      texto: `começou a leitura nº ${rodada}`,
      clube_id: clubeId,
    }).catch(() => {});
}

/** Muda até quando o clube lê o livro da vez (null = sem data para terminar). */
export async function mudarPrazo(livroId: string, prazo: string | null) {
  const { data, error } = await db().from("clube_livros").update({ prazo }).eq("id", livroId).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("sem permissão");
}

/** quando o clube terminou: o dia da última pessoa a terminar; sem isso, o prazo que já passou ou hoje ("aaaa-mm-dd") */
export function fimDaLeitura(l: Pick<LivroDoClube, "id" | "prazo" | "iniciado_em">, progresso: Pick<Progresso, "clube_livro_id" | "status" | "atualizado_em">[], agora = new Date()): string {
  const dia = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const hoje = dia(agora);
  const fins = progresso.filter((p) => p.clube_livro_id === l.id && p.status === "terminei").map((p) => dia(new Date(p.atualizado_em))).sort();
  const fim = fins.at(-1) ?? (l.prazo && l.prazo.slice(0, 10) < hoje ? l.prazo.slice(0, 10) : hoje);
  const inicio = l.iniciado_em ? dia(new Date(l.iniciado_em)) : "";
  return fim > hoje ? hoje : fim < inicio ? (inicio > hoje ? hoje : inicio) : fim;
}
const meioDia = (dia: string) => new Date(`${dia}T12:00:00`).toISOString();

export async function encerrarLeitura(livroId: string, dia?: string) {
  const quando = dia ?? await Promise.all([livroDoClube(livroId), progressoDe(livroId)]).then(([l, p]) => (l ? fimDaLeitura(l, p) : undefined)).catch(() => undefined);
  const { error } = await db()
    .from("clube_livros")
    .update({ estado: "lido", encerrado_em: quando ? meioDia(quando) : new Date().toISOString() })
    .eq("id", livroId);
  if (error) throw error;
}

/** corrige quando o clube começou e terminou um livro já lido */
export async function mudarDatasDaLeitura(livroId: string, inicio: string | null, fim: string) {
  const { data, error } = await db().from("clube_livros").update({ encerrado_em: meioDia(fim), ...(inicio ? { iniciado_em: meioDia(inicio) } : {}) }).eq("id", livroId).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("sem permissão");
}

/** O clube nem começou o livro da vez: ele volta para as sugestões, sem rodada, prazo nem data de início. */
export async function voltarParaSugestoes(livroId: string) {
  const { data, error } = await db()
    .from("clube_livros")
    .update({ estado: "sugerido", rodada: null, prazo: null, iniciado_em: null, encerrado_em: null })
    .eq("id", livroId)
    .select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("sem permissão");
}

/** Dia da leitura: "dia 12 de 20" e quantos faltam. */
export function andamento(l: LivroDoClube) {
  if (!l.iniciado_em || !l.prazo) return null;
  const inicio = new Date(l.iniciado_em);
  inicio.setHours(0, 0, 0, 0);
  const fim = new Date(`${l.prazo}T23:59:59`);
  const dia = 864e5;
  const total = Math.max(
    1,
    Math.round((fim.getTime() - inicio.getTime()) / dia),
  );
  const hoje = Math.min(
    total,
    Math.max(1, Math.ceil((Date.now() - inicio.getTime()) / dia)),
  );
  const faltam = Math.max(0, Math.ceil((fim.getTime() - Date.now()) / dia));
  return { dia: hoje, total, faltam, inicio, fim };
}

// ───────── fichas ─────────

export async function fichasDe(livroId: string): Promise<Ficha[]> {
  const { data, error } = await db()
    .from("fichas")
    .select(
      "id,clube_livro_id,autor,notas,nota,personagem,citacao,texto,spoiler,respostas,criado_em",
    )
    .eq("clube_livro_id", livroId)
    .order("criado_em", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Ficha[];
}

// ───────── progresso de leitura ─────────

export async function progressoDe(livroId: string): Promise<Progresso[]> {
  const { data, error } = await db()
    .from("progresso_leitura")
    .select("clube_livro_id,usuario_id,status,unidade,numero,atualizado_em")
    .eq("clube_livro_id", livroId);
  if (error) throw error;
  return (data ?? []) as Progresso[];
}

/** o progresso de todo mundo em várias leituras do clube (para o ranking e a matriz) */
export async function progressoDoClube(livroIds: string[]): Promise<Progresso[]> {
  if (!livroIds.length) return [];
  const { data, error } = await db()
    .from("progresso_leitura")
    .select("clube_livro_id,usuario_id,status,unidade,numero,atualizado_em")
    .in("clube_livro_id", livroIds);
  if (error) throw error;
  return (data ?? []) as Progresso[];
}

export async function marcarProgresso(livroId: string, status: StatusLeitura, limparMarca=false) {
  const eu = meuId();
  if (!eu) return;
  const { error } = await db().from("progresso_leitura").upsert(
    {
      clube_livro_id: livroId,
      usuario_id: eu,
      status,
      ...(limparMarca?{unidade:null,numero:null}:{}),
      atualizado_em: new Date().toISOString(),
    },
    { onConflict: "clube_livro_id,usuario_id" },
  );
  if (error) throw error;
}

/** Marca em que página ou capítulo a pessoa está (e deixa o status como "lendo"). */
export async function marcarMarca(livroId: string, unidade: UnidadeMarca, numero: number) {
  const eu = meuId();
  if (!eu) return;
  const { error } = await db()
    .from("progresso_leitura")
    .upsert(
      { clube_livro_id: livroId, usuario_id: eu, status: "lendo", unidade, numero, atualizado_em: new Date().toISOString() },
      { onConflict: "clube_livro_id,usuario_id" },
    );
  if (error) throw error;
}

/**
 * O progresso é um só: quando a pessoa atualiza a página (ou termina) um livro
 * na estante dela, a leitura do mesmo livro nos clubes acompanha.
 */
export async function sincronizarProgressoNosClubes(livro: { id: string; titulo: string; autor?: string; paginas?: number; idsAlternativos?: string[] }, pagina: number, terminou: boolean, unidade: UnidadeMarca|"tempo"="pagina", percentual?: number | null) {
  try {
    const eu = meuId();
    if (!eu) return;
    const clubes = await meusClubes();
    const ativos = clubes.flatMap((c) => c.lendo && mesmaObra(c.lendo.livro, livro) ? [c.lendo] : []);
    const marcas = await progressoDoClube(ativos.map((l) => l.id));
    await Promise.all(ativos.map(async (l) => {
      const minha = marcas.find((m) => m.clube_livro_id === l.id && m.usuario_id === eu);
      if (minha?.status === "terminei") return;
      if (terminou) return marcarProgresso(l.id, "terminei");
      if (unidade === "tempo" && (percentual == null || !l.livro.paginas)) {
        if (!minha) await marcarProgresso(l.id, "lendo");
        return;
      }
      const u = unidade === "tempo" ? "pagina" : unidade;
      const n = unidade === "tempo" ? paginaNaEdicao(percentual!, 100, l.livro.paginas) : unidade === "pagina" ? paginaNaEdicao(pagina, livro.paginas, l.livro.paginas) : pagina;
      if (minha?.status === "lendo" && minha.unidade === u && minha.numero === n) return;
      await marcarMarca(l.id, u, n);
    }));
  } catch { /* registro pessoal permanece salvo */ }
}

let chegadas: { id: string; titulo: string; autor?: string }[] = [];

/** terminou um livro por qualquer tela: a leitura da vez dos clubes fica sabendo. Junta vários de uma vez (importação). */
export function avisarChegada(livro: { id: string; titulo: string; autor?: string }) {
  if (!meuId()) return;
  chegadas.push({ id: livro.id, titulo: livro.titulo, autor: livro.autor });
  if (chegadas.length > 1) return;
  setTimeout(async () => {
    const lote = chegadas;
    chegadas = [];
    try {
      const { data: minhas, error } = await db().from("membros").select("clube_id").eq("usuario_id", meuId()!);
      if (error || !minhas?.length) return;
      const { data: lendo } = await db().from("clube_livros").select("id,livro").in("clube_id", minhas.map((m) => m.clube_id as string)).eq("estado", "lendo");
      await Promise.all(
        ((lendo ?? []) as Pick<LivroDoClube, "id" | "livro">[])
          .filter((l) => lote.some((x) => mesmaObra(x, l.livro)))
          .map((l) => marcarProgresso(l.id, "terminei")),
      );
    } catch {
      /* sem rede: dá para marcar na tela do clube */
    }
  }, 300);
}

export async function fichasDoClube(livroIds: string[]): Promise<Ficha[]> {
  if (!livroIds.length) return [];
  const { data, error } = await db()
    .from("fichas")
    .select(
      "id,clube_livro_id,autor,notas,nota,personagem,citacao,texto,spoiler,respostas,criado_em",
    )
    .in("clube_livro_id", livroIds)
    .order("criado_em", { ascending: false })
    .limit(60);
  if (error) throw error;
  return (data ?? []) as Ficha[];
}

export async function salvarFicha(
  l: LivroDoClube,
  f: Omit<Ficha, "id" | "clube_livro_id" | "autor" | "criado_em">,
  jaExistia: boolean,
) {
  const eu = meuId();
  if (!eu) return;
  const { error } = await db()
    .from("fichas")
    .upsert(
      { ...f, clube_livro_id: l.id, autor: eu },
      { onConflict: "clube_livro_id,autor" },
    );
  if (error) throw error;
  if (!jaExistia) {
    try {
      await publicarAtividade({
        tipo: "ficha",
        livro: l.livro,
        nota: f.nota,
        texto: f.spoiler ? "Publicou uma avaliação com spoilers. Abra a ficha para ler." : f.citacao || f.texto,
        clube_id: l.clube_id,
      });
    } catch {
      /* a ficha está salva; só o aviso no feed do clube falhou */
    }
  }
}

/** Apaga a minha ficha de um livro do clube (e o aviso dela no feed do clube). */
export async function apagarFicha(l: LivroDoClube) {
  const eu = meuId();
  if (!eu) return;
  const { error } = await db()
    .from("fichas")
    .delete()
    .eq("clube_livro_id", l.id)
    .eq("autor", eu);
  if (error) throw error;
  await db()
    .from("atividades")
    .delete()
    .eq("autor", eu)
    .eq("tipo", "ficha")
    .eq("clube_id", l.clube_id)
    .eq("livro->>id", l.livro.id)
    .then(
      () => {},
      () => {},
    );
}

export function media(nums: (number | null | undefined)[]) {
  const v = nums.filter((n): n is number => typeof n === "number" && n > 0);
  return v.length ? v.reduce((a, b) => a + Number(b), 0) / v.length : null;
}

export const virgula = (n: number | null, casas = 1) =>
  n === null ? "—" : n.toFixed(casas).replace(".", ",");

// ───────── agenda ─────────

export async function encontrosDe(clubeId: string): Promise<Encontro[]> {
  const { data, error } = await db()
    .from("encontros")
    .select("*")
    .eq("clube_id", clubeId)
    .order("quando");
  if (error) throw error;
  return (data ?? []) as Encontro[];
}

export async function marcarEncontro(
  clubeId: string,
  e: { titulo: string; quando: string; local: string },
) {
  const { error } = await db()
    .from("encontros")
    .insert({
      clube_id: clubeId,
      titulo: e.titulo.trim(),
      quando: e.quando,
      local: e.local.trim() || null,
      criado_por: meuId(),
    });
  if (error) throw error;
  // aparece no feed de quem é do clube, com o livro da vez (se tiver)
  const lendo = (await livrosDoClube(clubeId).catch(() => [])).find(
    (l) => l.estado === "lendo",
  );
  const dia = new Date(e.quando).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const hora = new Date(e.quando).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  await publicarAtividade({
    tipo: "clube",
    livro: lendo?.livro ?? {
      id: `encontro-${clubeId}`,
      titulo: e.titulo.trim(),
      autor: "",
    },
    texto: `marcou um encontro: ${e.titulo.trim()} · ${dia} às ${hora}${e.local.trim() ? ` · ${e.local.trim()}` : ""}`,
    clube_id: clubeId,
  }).catch(() => {});
}

/** muda o dia ou o lugar de um encontro já marcado; o clube recebe um aviso só */
export async function mudarEncontro(clubeId: string, id: string, e: { titulo: string; quando: string; local: string }) {
  const { data, error } = await db().rpc("mudar_encontro", { p_id: id, p_titulo: e.titulo.trim(), p_quando: e.quando, p_local: e.local.trim() });
  if (!error && data) return;
  if (!error) throw new Error("sem permissão");
  // banco ainda sem a função: do jeito antigo, desmarca e marca de novo
  if (error.code !== "PGRST202" && error.code !== "42883") throw error;
  await desmarcarEncontro(id);
  await marcarEncontro(clubeId, e);
}

// ───────── presença nos encontros ─────────

export type RespostaPresenca = "vou" | "talvez" | "nao";
export type Presenca = { encontro_id: string; usuario_id: string; resposta: RespostaPresenca; atualizado_em: string };

/** respostas de um encontro; null = o banco ainda não tem a tabela (some da tela sem erro) */
export async function presencasDe(encontroId: string): Promise<Presenca[] | null> {
  const { data, error } = await db().from("presencas").select("encontro_id,usuario_id,resposta,atualizado_em").eq("encontro_id", encontroId);
  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205" || /presencas/.test(error.message ?? "")) return null;
    throw error;
  }
  return (data ?? []) as Presenca[];
}

export async function responderPresenca(encontroId: string, resposta: RespostaPresenca) {
  const eu = meuId();
  if (!eu) return;
  const { error } = await db()
    .from("presencas")
    .upsert({ encontro_id: encontroId, usuario_id: eu, resposta, atualizado_em: new Date().toISOString() }, { onConflict: "encontro_id,usuario_id" });
  if (error) throw error;
}

export async function desmarcarEncontro(id: string) {
  const { error } = await db().from("encontros").delete().eq("id", id);
  if (error) throw error;
}

/** Link de convite: abre a tela de entrar já com o código preenchido. */
export function linkDeConvite(codigo: string) {
  return `${window.location.origin}/clubes/entrar?codigo=${codigo}`;
}

// ───────── histórico e estante pessoal ─────────

/** Inclui no clube um livro que ele já leu (só quem modera): monta o histórico. */
export async function adicionarLidoAoClube(
  clubeId: string,
  livro: LivroDoClube["livro"],
  terminouEm: string,
  extra: { iniciadoEm?: string; rodada?: number; fichasAntigas?: FichaAntiga[] } = {},
) {
  const eu = meuId();
  const { data, error } = await db()
    .from("clube_livros")
    .insert({
      clube_id: clubeId,
      livro: { ...livro, historico: true },
      sugerido_por: eu,
      estado: "lido",
      motivo: null,
      encerrado_em: terminouEm,
      ...(extra.iniciadoEm ? { iniciado_em: extra.iniciadoEm } : {}),
      ...(extra.rodada ? { rodada: extra.rodada } : {}),
      // só manda quando tem (bancos sem a coluna nova continuam importando o resto)
      ...(extra.fichasAntigas?.length ? { fichas_antigas: extra.fichasAntigas } : {}),
    })
    .select("id")
    .single();
  if (error) throw semColunaNova(error);
  return data.id as string;
}

export type AndamentoMembro = {
  estado: "terminou" | "lendo" | "nao";
  /** 0–100, quando a pessoa marcou a página */
  pct?: number;
  unidade?: UnidadeMarca | "tempo";
  numero?: number;
};

/**
 * Como cada pessoa do clube está na leitura da vez: quem terminou (ficha ou
 * marcou como lido na estante), quem está lendo (e em que página) e quem não começou.
 */
export async function andamentoDasMembros(
  l: LivroDoClube,
  membros: Membro[],
  fichas: Ficha[],
  registros?: Progresso[],
): Promise<Map<string, AndamentoMembro>> {
  const res = new Map<string, AndamentoMembro>();
  const marcas=registros??await progressoDe(l.id).catch(()=>[] as Progresso[]);
  const estantes = await livrosDe(membros.map((m) => m.usuario_id), {
    campos: ["id", "titulo", "autor", "status", "paginas", "paginaAtual", "unidadeProgresso", "minutosOuvidos", "duracaoAudio", "capituloAtual", "totalCapitulos"],
    livros: [l.livro],
  }).catch(() => new Map<string, LivroSalvo[]>());
  const chave = chaveLivro(l.livro.titulo);
  for (const m of membros) {
    if (fichas.some((f) => f.clube_livro_id === l.id && f.autor === m.usuario_id)) {
      res.set(m.usuario_id, { estado: "terminou" });
      continue;
    }
    const meu = (m.usuario_id===meuId()?livroPessoalDoClube(usePerfil.getState().livros,l.livro):undefined) ?? (estantes.get(m.usuario_id) ?? []).find(
      (x) => x.id === l.livro.id || chaveLivro(x.titulo ?? "") === chave,
    );
    const marca=marcas.find(p=>p.usuario_id===m.usuario_id);
    if(meu?.unidadeProgresso==="tempo"&&meu.status==="lendo"&&(!marca||marca.status==="lendo"&&!marca.unidade)){res.set(m.usuario_id,{estado:"lendo",unidade:"tempo",numero:meu.minutosOuvidos??0,pct:meu.duracaoAudio?Math.min(100,Math.round((meu.minutosOuvidos??0)/meu.duracaoAudio*100)):undefined});continue}
    if(marca){if(marca.status==="terminei")res.set(m.usuario_id,{estado:"terminou",pct:100});else if(marca.status==="nao_comecei")res.set(m.usuario_id,{estado:"nao",pct:0});else{const total=meu?.paginas??l.livro.paginas;res.set(m.usuario_id,{estado:"lendo",unidade:marca.unidade??undefined,numero:marca.numero??undefined,pct:marca.unidade==="pagina"&&marca.numero!=null&&total?Math.min(100,Math.round(marca.numero/total*100)):undefined})}continue}
    if (meu?.status === "lido") res.set(m.usuario_id, { estado: "terminou" });
    else if (meu?.status === "lendo" || meu?.paginaAtual) {
      const total = meu.paginas ?? l.livro.paginas;
      res.set(m.usuario_id, {
        estado: meu.paginaAtual ? "lendo" : "nao",
        pct:
          total && meu.paginaAtual
            ? Math.min(100, Math.round((meu.paginaAtual / total) * 100))
            : undefined,
      });
    } else res.set(m.usuario_id, { estado: "nao" });
  }
  return res;
}

/** o banco ainda não tem as colunas novas (falta rodar o social.sql de novo) */
export class FaltaAtualizarBanco extends Error {}
function semColunaNova(e: { code?: string; message?: string }) {
  return e?.code === "PGRST204" ||
    e?.code === "42703" ||
    /fichas_antigas|escolha|schema cache/i.test(e?.message ?? "")
    ? new FaltaAtualizarBanco(e.message)
    : e;
}

/**
 * Um livro que já estava no clube: o importador completa o que faltava
 * (as fichas da revista, a rodada e as datas) em vez de pular.
 */
export async function completarLivroDoClube(
  id: string,
  dados: {
    fichasAntigas?: FichaAntiga[];
    rodada?: number;
    iniciadoEm?: string;
    encerradoEm?: string;
  },
) {
  const mudar: Record<string, unknown> = {};
  if (dados.fichasAntigas?.length) mudar.fichas_antigas = dados.fichasAntigas;
  if (dados.rodada) mudar.rodada = dados.rodada;
  if (dados.iniciadoEm) mudar.iniciado_em = dados.iniciadoEm;
  if (dados.encerradoEm) mudar.encerrado_em = dados.encerradoEm;
  if (!Object.keys(mudar).length) return;
  const { error } = await db().from("clube_livros").update(mudar).eq("id", id);
  if (error) throw semColunaNova(error);
}

/** troca a capa de um livro do clube (vale para todo mundo no clube) */
export async function trocarCapaNoClube(l: LivroDoClube, capa: string) {
  // imagem enviada vai para o Storage; o clube guarda só o link
  const link = capa.startsWith("data:") ? (await subirImagem(capa)) ?? capa : capa;
  const { error } = await db().from("clube_livros").update({ livro: { ...l.livro, capa: link } }).eq("id", l.id);
  if (error) throw error;
}

const SINCRONIZADOS = "bookside-clube-na-estante";
/** leituras do clube que entraram na estante como "lendo": id do livro no clube → clube e livro */
const LENDO_PELO_CLUBE = "bookside-clube-lendo";
const chaveLivro = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
/** Resolve a mesma edição primeiro. Um vínculo por obra exige título e autoria e um único candidato. */
export function livroPessoalDoClube<T extends { id: string; titulo: string; autor?: string }>(
  livros: T[], obra: { id: string; titulo: string; autor?: string },
): T | undefined {
  const exato = livros.find((livro) => livro.id === obra.id || (livro as { idsAlternativos?: string[] }).idsAlternativos?.includes(obra.id));
  if (exato || !obra.autor) return exato;
  const candidatos = livros.filter((livro) => chaveLivro(livro.titulo) === chaveLivro(obra.titulo)
    && chaveLivro(livro.autor ?? "") === chaveLivro(obra.autor!));
  return candidatos.length === 1 ? candidatos[0] : undefined;
}

let ultimaSincronizacao = 0;

/**
 * O que a pessoa lê no clube aparece na estante e nos números dela:
 * - a leitura da vez só entra como "lendo" depois que a pessoa diz que começou: até lá, o app pergunta;
 * - encerrar a rodada não conclui a leitura pessoal: cada membro decide na tela do clube.
 * Cada livro do clube é levado uma vez só: se a pessoa tirar da estante depois, ele não volta.
 */
export async function sincronizarEstanteComClubes(
  estante: {
    livros: LivroSalvo[];
    removidos?: { id: string; em: string }[];
    editar: (
      base: { id: string; titulo: string; autor: string; capa?: string },
      dados: Record<string, unknown>,
    ) => void;
    remover?: (id: string) => void;
  },
  forcar = false,
  retomarClube?: string,
) {
  const eu = meuId();
  if (!supabase || !eu) return;
  if (!forcar && Date.now() - ultimaSincronizacao < 60_000) return;
  ultimaSincronizacao = Date.now();

  const { data: minhas } = await db()
    .from("membros")
    .select("clube_id")
    .eq("usuario_id", eu);
  const clubes = (minhas ?? []).map((m) => m.clube_id as string);
  const perguntar: LivroDoClube[] = [];
  if (!clubes.length) return;
  const livros = await db()
    .from("clube_livros")
    .select(CAMPOS_LIVRO)
    .in("clube_id", clubes)
    .in("estado", ["lendo", "lido"]);
  if (livros.error) return;
  // livros que o clube leu antes do app: a avaliação da estante preenche a minha ficha
  void import("@/lib/lidos-do-clube").then((m) => m.completarLidos((livros.data ?? []) as LivroDoClube[])).catch(() => {});

  let feitos: string[] = [];
  try {
    feitos = JSON.parse(localStorage.getItem(SINCRONIZADOS) ?? "[]");
  } catch {
    /* sem localStorage */
  }
  const novos: string[] = [];
  let lendoPeloClube: Record<string, { clube: string; livro: string }> = {};
  try {
    lendoPeloClube = JSON.parse(localStorage.getItem(LENDO_PELO_CLUBE) ?? "{}");
  } catch {
    /* sem localStorage */
  }
  const doClube = new Map(((livros.data ?? []) as LivroDoClube[]).map((l) => [l.id, l]));
  // o clube desfez a leitura sem ter começado (voltou para sugestões ou saiu do clube):
  // quem também não começou tem o livro de volta como estava antes, ou fora da estante
  for (const [id, info] of Object.entries(lendoPeloClube)) {
    const agora = doClube.get(id);
    if (agora?.estado === "lendo" || !clubes.includes(info.clube)) continue;
    delete lendoPeloClube[id];
    if (agora) continue; // virou "lido": cada pessoa decide na tela do clube
    const meu = estante.livros.find((x) => x.id === info.livro || x.idsAlternativos?.includes(info.livro));
    if (!meu || meu.status !== "lendo" || (meu.paginaAtual ?? 0) > 0 || meu.sessoes?.length || (meu.minutosOuvidos ?? 0) > 0) continue;
    const virouLendo = [...(meu.historicoStatus ?? [])].reverse().find((h) => h.para === "lendo");
    const antes = virouLendo?.de && virouLendo.de !== "lendo" ? virouLendo.de : null;
    if (antes) estante.editar({ id: meu.id, titulo: meu.titulo, autor: meu.autor, capa: meu.capa }, { status: antes, ...(antes === "quero" ? { paginaAtual: 0, iniciadoEm: undefined } : {}) });
    else estante.remover?.(meu.id);
  }

  for (const l of (livros.data ?? []) as LivroDoClube[]) {
    // Uma ficha não comprova que a pessoa terminou, e a data do clube não é a data pessoal.
    if (l.estado !== "lendo") continue;
    const chave = `${l.id}:lendo`;
    const meu = livroPessoalDoClube(estante.livros, l.livro);
    const base = {
      id: meu?.id ?? l.livro.id,
      titulo: meu?.titulo ?? l.livro.titulo,
      autor: l.livro.autor,
      capa: l.livro.capa,
    };
    {
      const retomar = retomarClube === l.clube_id;
      if (!meu && !retomar && feitos.includes(chave)) continue;
      const marca = (await progressoDe(l.id).catch(() => [])).find((p) => p.usuario_id === eu);
      if (marca?.status === "terminei") {
        if (!meu?.lidoEm && meu?.status !== "lido" && (!meu?.iniciadoEm || (marca.atualizado_em && meu.iniciadoEm <= marca.atualizado_em)))
          estante.editar(base, { status: "lido", lidoEm: marca.atualizado_em, paginas: meu?.paginas ?? l.livro.paginas, paginaAtual: meu?.paginas ?? l.livro.paginas });
        continue;
      }
      // escolher o livro do clube não mexe na estante de ninguém: cada pessoa diz se começa agora ou depois
      if (meu?.status !== "lendo" && marca?.status !== "lendo") {
        if (!marca && (retomar || !feitos.includes(chave)) && dadosDaEntrada(meu, l.livro, retomar)) perguntar.push(l);
        continue;
      }
      const dados = dadosDaEntrada(meu, l.livro, retomar, marca?.unidade === "pagina" ? marca.numero ?? 0 : 0, marca?.atualizado_em);
      if (dados) estante.editar(base, dados);
      const atual = livroPessoalDoClube(estante.livros, l.livro);
      if (atual?.status === "lendo" && (atual.paginaAtual ?? 0) > 0 && (!atual.unidadeProgresso || atual.unidadeProgresso === "pagina")) {
        const n = paginaNaEdicao(atual.paginaAtual ?? 0, atual.paginas, l.livro.paginas);
        if (!marca || marca.status === "nao_comecei" || (marca.unidade === "pagina" && (marca.numero ?? 0) < n)) await marcarMarca(l.id, "pagina", n).catch(() => {});
      }
    }
    novos.push(chave);
    const naEstante = livroPessoalDoClube(estante.livros, l.livro);
    if (naEstante) lendoPeloClube[l.id] = { clube: l.clube_id, livro: naEstante.id };
  }
  const nomes = perguntar.length ? (await db().from("clubes").select("id,nome").in("id", perguntar.map((l) => l.clube_id))).data ?? [] : [];
  useParaComecar.getState().definir(perguntar.map((leitura) => ({ leitura, clube: (nomes.find((c) => c.id === leitura.clube_id)?.nome as string | undefined) ?? "clube" })));
  try {
    localStorage.setItem(LENDO_PELO_CLUBE, JSON.stringify(lendoPeloClube));
  } catch {
    /* sem localStorage */
  }
  if (novos.length)
    try {
      localStorage.setItem(
        SINCRONIZADOS,
        JSON.stringify([...feitos, ...novos].slice(-500)),
      );
    } catch {
      /* sem localStorage */
    }
}

/** "quer começar agora?": agora entra em lendo; depois fica em quero ler, e a resposta vale em todos os aparelhos */
export async function responderInicio(l: LivroDoClube, agora: boolean) {
  await marcarProgresso(l.id, agora ? "lendo" : "nao_comecei");
  const perfil = usePerfil.getState();
  const meu = livroPessoalDoClube(perfil.livros, l.livro);
  const base = { id: meu?.id ?? l.livro.id, titulo: meu?.titulo ?? l.livro.titulo, autor: meu?.autor ?? l.livro.autor, capa: meu?.capa ?? l.livro.capa };
  const paginas = meu?.paginas ?? l.livro.paginas;
  if (agora) perfil.editarLivro(base, { status: "lendo", ...(paginas ? { paginas } : {}), iniciadoEm: new Date().toISOString(), ...(meu?.status === "pausado" ? { iniciadoEm: meu.iniciadoEm } : {}) });
  else if (!meu || meu.status === "tenho") perfil.editarLivro(base, { status: "quero", ...(paginas ? { paginas } : {}) });
}

/** Sincroniza a estante com os clubes usando o perfil local (sem publicar no feed: o clube já avisou). */
export function sincronizarMinhaEstante(forcar = false, retomarClube?: string) {
  if (!nuvemPronta()) return Promise.resolve();
  return sincronizarEstanteComClubes(
    {
      get livros() { return usePerfil.getState().livros; },
      get removidos() { return usePerfil.getState().removidos; },
      remover: (id) => semPublicar(() => usePerfil.getState().removerLivro(id)),
      // atualização em segundo plano (o que o clube leu): sem comemoração fora de hora
      editar: (base, dados) => {
        pausarCelebracoes(true);
        try {
          semPublicar(() => usePerfil.getState().editarLivro(base, dados));
        } finally {
          setTimeout(() => pausarCelebracoes(false), 50);
        }
      },
    },
    forcar,
    retomarClube,
  ).catch(() => {});
}

/** Começa quando a conta e a nuvem estão prontas (o app acabou de abrir). */
export function iniciarSincronizacaoClubes() {
  let tentativas = 0;
  const t = setInterval(() => {
    tentativas++;
    if (nuvemPronta() && meuId()) {
      clearInterval(t);
      void sincronizarMinhaEstante(true);
      void import("@/lib/lerjunto").then((m) => m.sincronizarInscricoesCoread()).catch(() => {});
    } else if (tentativas > 30) clearInterval(t);
  }, 2000);
  return () => clearInterval(t);
}

// ───────── o ano do clube (wrapped e revista) ─────────

export type AnoDoClube = {
  ano: number;
  clube: Clube;
  membros: Membro[];
  /** livros lidos no ano (e a leitura da vez), do mais antigo ao mais novo */
  livros: LivroDoClube[];
  fichas: Ficha[];
  encontros: Encontro[];
  /** o que cada pessoa leu no ano fora do clube (da estante dela) */
  foraDoClube: Map<
    string,
    {
      id: string;
      titulo: string;
      autor: string;
      capa?: string;
      nota?: number;
      lidoEm?: string;
    }[]
  >;
};

export async function anoDoClube(
  clubeId: string,
  ano = new Date().getFullYear(),
): Promise<AnoDoClube | null> {
  const c = await clube(clubeId);
  if (!c) return null;
  const [membros, todos, encontros] = await Promise.all([
    membrosDe(clubeId),
    livrosDoClube(clubeId),
    encontrosDe(clubeId).catch(() => [] as Encontro[]),
  ]);
  const doAno = (iso?: string | null) =>
    !!iso && new Date(iso).getFullYear() === ano;
  const livros = todos
    .filter(
      (l) =>
        (l.estado === "lido" && doAno(l.encerrado_em)) ||
        (l.estado === "lendo" &&
          (doAno(l.iniciado_em) || ano === new Date().getFullYear())),
    )
    .sort((a, b) =>
      (a.encerrado_em ?? a.iniciado_em ?? a.criado_em).localeCompare(
        b.encerrado_em ?? b.iniciado_em ?? b.criado_em,
      ),
    );
  const ids = livros.map((l) => l.id);
  const fichas = ids.length
    ? (((
        await db()
          .from("fichas")
          .select(
            "id,clube_livro_id,autor,notas,nota,personagem,citacao,texto,spoiler,respostas,criado_em",
          )
          .in("clube_livro_id", ids)
      ).data ?? []) as Ficha[])
    : [];

  // fora do clube: os lidos do ano na estante de cada uma que não são livros do clube
  const doClube = new Set(todos.map((l) => chaveLivro(l.livro.titulo)));
  const perfis = await livrosDe(membros.map((m) => m.usuario_id), { campos: ["id", "titulo", "autor", "capa", "status", "nota", "lidoEm"], status: ["lido"] }).catch(() => new Map<string, LivroSalvo[]>());
  const foraDoClube: AnoDoClube["foraDoClube"] = new Map();
  for (const [id, livros] of perfis) {
    foraDoClube.set(
      id,
      livros
        .filter(
          (l) =>
            l.status === "lido" &&
            doAno(l.lidoEm) &&
            !doClube.has(chaveLivro(l.titulo ?? "")),
        )
        .sort((a, b) => (a.lidoEm ?? "").localeCompare(b.lidoEm ?? ""))
        .map((l) => ({
          id: l.id,
          titulo: l.titulo,
          autor: l.autor,
          capa: l.capa?.startsWith("data:") ? undefined : l.capa,
          nota: l.nota,
          lidoEm: l.lidoEm,
        })),
    );
  }
  return {
    ano,
    clube: c,
    membros,
    livros,
    // as fichas do app + as antigas (da revista) de quem ainda não escreveu aqui
    fichas: livros.flatMap((l) =>
      fichasComAntigas(
        l,
        fichas.filter((f) => f.clube_livro_id === l.id),
        membros,
      ),
    ),
    encontros: encontros.filter((e) => doAno(e.quando)),
    foraDoClube,
  };
}

export type ClubeDoLivro = {
  clube: Clube;
  livro: LivroDoClube;
  membros: Membro[];
  /** média das fichas do clube para este livro (null = sem fichas) */
  media: number | null;
  avaliacoes: number;
};

/**
 * Os meus clubes que têm este livro (pelo código ou pelo mesmo título),
 * com as fichas e as pessoas — para a página do livro.
 */
export async function clubesComLivro(
  livroId: string,
  titulo: string,
): Promise<ClubeDoLivro[]> {
  const eu = meuId();
  if (!eu) return [];
  const { data: minhas, error } = await db()
    .from("membros")
    .select("clube_id")
    .eq("usuario_id", eu);
  if (error) throw error;
  const ids = (minhas ?? []).map((m) => m.clube_id as string);
  if (!ids.length) return [];
  const chave = (t: string) =>
    t
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const { data: livros, error: e2 } = await db()
    .from("clube_livros")
    .select(CAMPOS_LIVRO)
    .in("clube_id", ids)
    .in("estado", ["lendo", "lido"]);
  if (e2) throw e2;
  const doLivro = ((livros ?? []) as LivroDoClube[]).filter(
    (l) => l.livro.id === livroId || chave(l.livro.titulo) === chave(titulo),
  );
  if (!doLivro.length) return [];
  const saida = await Promise.all(
    doLivro.map(async (l) => {
      const [c, membros, fichas] = await Promise.all([
        clube(l.clube_id),
        membrosDe(l.clube_id),
        fichasDe(l.id).catch(() => [] as Ficha[]),
      ]);
      const notas = fichas.map((f) => f.nota).filter((n): n is number => !!n);
      return c
        ? {
            clube: c,
            livro: l,
            membros,
            media: media(notas),
            avaliacoes: notas.length,
          }
        : null;
    }),
  );
  return saida.filter((x): x is ClubeDoLivro => x !== null);
}

/* ───────── convite pelo app ───────── */

/** chama pessoas que já têm conta: elas veem o convite em Juntos e aceitam ou recusam */
export async function convidarParaClube(clube: string, pessoas: string[]): Promise<number> {
  const { data, error } = await db().rpc("convidar_para_clube", { p_clube: clube, p_pessoas: pessoas });
  if (error) throw error;
  return (data as number | null) ?? 0;
}

export type ConviteDeClube = { clube_id: string; nome: string; convidada_por: string | null; criado_em: string };

/** os convites de clube que chegaram para mim (vazio se o recurso ainda não está no banco) */
export async function meusConvitesDeClube(): Promise<ConviteDeClube[]> {
  const { data, error } = await db().rpc("meus_convites_de_clube");
  if (error) return [];
  return (data as ConviteDeClube[] | null) ?? [];
}

/** aceita (entra no clube) ou recusa; devolve o id do clube quando entrou */
export async function responderConviteDeClube(clube: string, aceitar: boolean): Promise<string | null> {
  const { data, error } = await db().rpc("responder_convite_clube", { p_clube: clube, p_aceitar: aceitar });
  if (error) {
    if (/cheio/i.test(error.message)) throw new ConviteInvalido("esse clube já está com todas as vagas preenchidas.");
    throw error;
  }
  if (aceitar && data) await sincronizarMinhaEstante(true, data as string);
  return (data as string | null) ?? null;
}

/** quem já foi chamada e ainda não respondeu */
export async function convitesPendentesDoClube(clube: string): Promise<string[]> {
  const { data } = await db().from("clube_convites").select("convidada").eq("clube_id", clube);
  return (data ?? []).map((x) => x.convidada as string);
}
