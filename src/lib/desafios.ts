"use client";

import { conclusaoNoPeriodo, leiturasConcluidas, registrosUnicos } from "@/lib/leituras";
import { diaDaData } from "@/lib/datas";
import { generosValidosDoLivro } from "@/lib/genero-seguro";
import { diasDeLeitura, paginasDoLivro } from "@/lib/numeros";
import type { LivroSalvo } from "@/lib/perfil-store";
import { supabase } from "@/lib/supabase";
import { meuId, pessoasPorId, type PessoaResumo } from "@/lib/social";

export type TipoDesafio =
  | "livros"
  | "paginas"
  | "minutos"
  | "pilha"
  | "bingo"
  | "dias";

/** só uma parte dos livros conta */
export type FiltroDesafio = "autor-novo" | "classico";
export type ConfigDesafio = { juntos?: boolean; filtro?: FiltroDesafio };

export type Desafio = {
  id: string;
  titulo: string;
  tipo: TipoDesafio;
  meta: number;
  inicio: string;
  fim: string;
  modelo: string | null;
  config: ConfigDesafio;
  /** quanto os outros participantes já fizeram (para os desafios em que todos somam) */
  outros?: number;
  codigo: string | null;
  clube_id: string | null;
  criado_por: string;
  criado_em: string;
};

export type Participante = {
  desafio_id: string;
  usuario_id: string;
  progresso: number;
  detalhe: { bingo?: string[] };
  concluido_em: string | null;
  pessoa?: PessoaResumo | null;
};

/* ───────── os modelos prontos ───────── */

export type Modelo = {
  id: string;
  titulo: string;
  emoji: string;
  tipo: TipoDesafio;
  meta: number;
  dias: number;
  descricao: string;
  cor: string;
  filtro?: FiltroDesafio;
};

export const modelos: Modelo[] = [
  {
    id: "maratona",
    titulo: "maratona de fim de semana",
    emoji: "🏃‍♀️",
    tipo: "paginas",
    meta: 300,
    dias: 3,
    descricao: "300 páginas em 3 dias. café, cobertor e celular longe.",
    cor: "#692536",
  },
  {
    id: "um-por-semana",
    titulo: "um por semana",
    emoji: "📅",
    tipo: "livros",
    meta: 4,
    dias: 30,
    descricao: "4 livros em 30 dias — um livro por semana.",
    cor: "#C27C8D",
  },
  {
    id: "zerar-pilha",
    titulo: "zerar a pilha",
    emoji: "📚",
    tipo: "pilha",
    meta: 3,
    dias: 60,
    descricao: "termine 3 livros que já estavam no seu quero ler.",
    cor: "#6B7A5E",
  },
  {
    id: "bingo",
    titulo: "bingo literário",
    emoji: "🎯",
    tipo: "bingo",
    meta: 9,
    dias: 90,
    descricao:
      "9 casas: um audiolivro, um tijolão, um lido em 3 dias… as casas se marcam sozinhas.",
    cor: "#C9A46A",
  },
  {
    id: "habito",
    titulo: "hábito de leitura",
    emoji: "⏱",
    tipo: "dias",
    meta: 7,
    dias: 14,
    descricao: "leia em 7 dias diferentes, em duas semanas.",
    cor: "#464052",
  },
  {
    id: "dez-horas",
    titulo: "10 horas de leitura",
    emoji: "☕",
    tipo: "minutos",
    meta: 600,
    dias: 30,
    descricao: "600 minutos no modo foco em 30 dias.",
    cor: "#2B4C7E",
  },
  {
    id: "autores-novos",
    titulo: "autores novos",
    emoji: "",
    tipo: "livros",
    meta: 5,
    dias: 90,
    descricao: "5 livros de autores que você nunca leu, em 90 dias.",
    cor: "#788B96",
    filtro: "autor-novo",
  },
  {
    id: "classicos",
    titulo: "clássicos",
    emoji: "",
    tipo: "livros",
    meta: 3,
    dias: 90,
    descricao: "3 clássicos em 90 dias.",
    cor: "#59634F",
    filtro: "classico",
  },
];

export const unidade: Record<TipoDesafio, [string, string]> = {
  livros: ["livro", "livros"],
  paginas: ["página", "páginas"],
  minutos: ["minuto", "minutos"],
  pilha: ["livro da pilha", "livros da pilha"],
  bingo: ["casa", "casas"],
  dias: ["dia", "dias"],
};

/* ───────── o bingo ───────── */

type Regra = {
  id: string;
  texto: string;
  vale: (l: LivroSalvo, todos: LivroSalvo[], inicio: string) => boolean;
  /** um livro ainda não terminado que deve servir para a casa */
  serve: (l: LivroSalvo, todos: LivroSalvo[]) => boolean;
};

const mesmoAutor = (a: LivroSalvo, b: LivroSalvo) => a.autor.trim().toLowerCase() === b.autor.trim().toLowerCase();
const outroMundo = (l: LivroSalvo) =>
  [l.genero ?? "", ...generosValidosDoLivro(l)].some((g) => /fantas|fic[cç][aã]o cient|science fiction|fantasy/i.test(g));
const autorNovo = (l: LivroSalvo, todos: LivroSalvo[], antesDe: string) =>
  !!l.autor.trim() && !todos.some((o) => o !== l && o.status === "lido" && !!o.lidoEm && o.lidoEm.slice(0, 10) < antesDe && mesmoAutor(o, l));
const classico = (l: LivroSalvo) => generosValidosDoLivro(l).some((g) => /cl[aá]ssic/i.test(g));

export const casasDoBingo: Regra[] = [
  {
    id: "tijolao",
    texto: "mais de 400 páginas",
    vale: (l) => (l.paginas ?? 0) >= 400,
    serve: (l) => (l.paginas ?? 0) >= 400,
  },
  { id: "audio", texto: "um audiolivro", vale: (l) => l.formato === "audio", serve: (l) => l.formato === "audio" },
  {
    id: "rapido",
    texto: "lido em até 3 dias",
    vale: (l) => (diasDeLeitura(l) ?? 99) <= 3,
    serve: (l) => l.status !== "lendo" && !!l.paginas && l.paginas <= 200,
  },
  {
    id: "curtinho",
    texto: "menos de 200 páginas",
    vale: (l) => !!l.paginas && l.paginas < 200,
    serve: (l) => !!l.paginas && l.paginas < 200,
  },
  { id: "livre", texto: "qualquer livro", vale: () => true, serve: () => true },
  { id: "cinco", texto: "dar 5 estrelas", vale: (l) => l.nota === 5, serve: (l, todos) => todos.some((o) => o.nota === 5 && mesmoAutor(o, l)) },
  {
    id: "esquecido",
    texto: "estava no quero ler há 3+ meses",
    vale: (l) =>
      !!l.adicionadoEm &&
      !!l.lidoEm &&
      new Date(l.lidoEm).getTime() - new Date(l.adicionadoEm).getTime() >
        90 * 864e5,
    serve: (l) => !!l.adicionadoEm && Date.now() - new Date(l.adicionadoEm).getTime() > 90 * 864e5,
  },
  {
    id: "autora-nova",
    texto: "um autor novo pra você",
    vale: autorNovo,
    serve: (l, todos) => !!l.autor.trim() && !todos.some((o) => mesmoAutor(o, l)),
  },
  {
    id: "outro-mundo",
    texto: "fantasia ou ficção científica",
    vale: outroMundo,
    serve: outroMundo,
  },
];

/* ───────── o progresso, calculado pelo que a pessoa marca no app ───────── */

const noPeriodo = (
  iso: string | undefined,
  d: Pick<Desafio, "inicio" | "fim">,
) => {
  const dia = diaDaData(iso);
  return !!dia && dia >= d.inicio && dia <= d.fim;
};

export function calcularProgresso(
  d: Pick<Desafio, "tipo" | "inicio" | "fim" | "meta"> & { config?: ConfigDesafio | null },
  livros: LivroSalvo[],
): { progresso: number; bingo?: string[]; contaram: LivroSalvo[]; casas?: Record<string, LivroSalvo> } {
  const concluiuNoPeriodo = (l: LivroSalvo) => conclusaoNoPeriodo(l, d.inicio, d.fim);
  const leituras = leiturasConcluidas(livros);
  const filtro = d.config?.filtro;
  const lidos = leituras
    .filter(concluiuNoPeriodo)
    .filter((l) => (filtro === "classico" ? classico(l) : filtro === "autor-novo" ? autorNovo(l, leituras, d.inicio) : true));
  const registros = registrosUnicos(livros);
  const sessoes = registros.flatMap((l) =>
    (l.sessoes ?? []).filter((s) => noPeriodo(s.em, d)),
  );
  switch (d.tipo) {
    case "livros":
      return { progresso: filtro === "autor-novo" ? new Set(lidos.map((l) => l.autor.trim().toLowerCase())).size : lidos.length, contaram: lidos };
    case "paginas":
      return {
        progresso:
          lidos.reduce((t, l) => t + (l.paginas ?? 0), 0) +
          // livro em andamento: tudo, se começou no período; senão, só o que foi lido no foco
          registros
            .filter((l) => !concluiuNoPeriodo(l))
            .reduce((t, l) => {
              const noFoco = (l.sessoes ?? []).filter((s) => noPeriodo(s.em, d)).reduce((x, s) => x + (s.paginas ?? 0), 0);
              return t + (l.status === "lendo" && noPeriodo(l.iniciadoEm, d) && diaHoje() <= d.fim ? Math.max(noFoco, l.paginaAtual ?? 0) : noFoco);
            }, 0),
        contaram: lidos,
      };
    case "minutos":
      return { progresso: sessoes.reduce((t, s) => t + s.minutos, 0), contaram: [] };
    case "dias":
      {
      // qualquer dia com leitura registrada, com ou sem o foco
      const dias = new Set([...sessoes.map((s) => diaLocal(new Date(s.em))), ...registros.flatMap((l) => l.diasLeitura ?? [])]);
      return { progresso: [...dias].filter((x) => x >= d.inicio && x <= d.fim).length, contaram: [] };
    }
    case "pilha":
      {
        const daPilha = lidos.filter((l) => l.adicionadoEm && l.adicionadoEm.slice(0, 10) < d.inicio);
        return { progresso: daPilha.length, contaram: daPilha };
      }
    case "bingo": {
      const casas: Record<string, LivroSalvo> = {};
      // um livro pode valer para mais de uma casa; quando dá, cada casa mostra um diferente
      for (const c of casasDoBingo) {
        const servem = lidos.filter((l) => c.vale(l, leituras, d.inicio));
        const l = servem.find((x) => !Object.values(casas).includes(x)) ?? servem[0];
        if (l) casas[c.id] = l;
      }
      const marcadas = Object.keys(casas);
      return { progresso: marcadas.length, bingo: marcadas, contaram: lidos, casas };
    }
  }
}

/** o que vale para a meta: só o meu, ou a soma de todos */
export const progressoTotal = (d: Desafio, meu: number) => meu + (d.config?.juntos ? (d.outros ?? 0) : 0);

/** livros da estante que servem para uma casa do bingo: primeiro o que já está sendo lido */
export function sugestoesPara(casa: string, livros: LivroSalvo[]) {
  const regra = casasDoBingo.find((c) => c.id === casa);
  const lidos = leiturasConcluidas(livros);
  return registrosUnicos(livros)
    .filter((l) => (l.status === "quero" || l.status === "lendo" || l.status === "pausado") && regra?.serve(l, lidos))
    .sort((a, b) => Number(b.status === "lendo") - Number(a.status === "lendo") || (a.adicionadoEm ?? "").localeCompare(b.adicionadoEm ?? ""));
}

/** livros da estante que contariam para um desafio de livros: primeiro o que já está sendo lido */
export function livrosQueServem(d: Desafio, livros: LivroSalvo[]) {
  if (d.tipo !== "livros" && d.tipo !== "pilha") return [];
  const lidos = leiturasConcluidas(livros);
  const filtro = d.config?.filtro;
  return registrosUnicos(livros)
    .filter((l) => l.status === "quero" || l.status === "lendo" || l.status === "pausado")
    .filter((l) => (filtro === "classico" ? classico(l) : filtro === "autor-novo" ? !!l.autor.trim() && !lidos.some((o) => mesmoAutor(o, l)) : true))
    .filter((l) => d.tipo !== "pilha" || (!!l.adicionadoEm && l.adicionadoEm.slice(0, 10) < d.inicio))
    .sort((a, b) => Number(b.status === "lendo") - Number(a.status === "lendo") || (a.adicionadoEm ?? "").localeCompare(b.adicionadoEm ?? ""));
}

/** quanto ler por dia para terminar a tempo (contando hoje) */
export function ritmoPara(d: Desafio, total: number, livros: LivroSalvo[]): { ritmo: string; como: string } | null {
  const falta = d.meta - total;
  const hoje = diaHoje();
  if (falta <= 0 || hoje > d.fim) return null;
  const dias = Math.round((Date.parse(`${d.fim}T12:00:00Z`) - Date.parse(`${hoje > d.inicio ? hoje : d.inicio}T12:00:00Z`)) / 864e5) + 1;
  const porDia = (n: number, um: string, varios: string) => {
    const v = Math.ceil(n / dias);
    return `${v.toLocaleString("pt-BR")} ${v === 1 ? um : varios} por dia`;
  };
  const prazo = dias === 1 ? "é o último dia" : `em ${dias} dias`;
  if (d.tipo === "paginas") return { ritmo: porDia(falta, "página", "páginas"), como: `faltam ${falta.toLocaleString("pt-BR")} páginas, ${prazo}` };
  if (d.tipo === "minutos") return { ritmo: porDia(falta, "minuto", "minutos"), como: `faltam ${falta.toLocaleString("pt-BR")} minutos, ${prazo}` };
  if (d.tipo === "dias") return falta > dias ? null : { ritmo: falta === dias ? "ler todos os dias" : `ler em ${falta} dos próximos ${dias} dias`, como: "vale qualquer leitura registrada" };
  if (d.tipo === "bingo") return { ritmo: falta > dias ? `${falta} casas ${dias === 1 ? "hoje" : prazo}` : `1 casa a cada ${Math.max(1, Math.floor(dias / falta))} dias`.replace("a cada 1 dias", "por dia"), como: "um livro pode valer para mais de uma casa" };
  // com filtro, não dá para saber quais livros em andamento vão contar
  const lendo = d.config?.filtro || d.config?.juntos ? [] : registrosUnicos(livros).filter((l) => l.status === "lendo" && paginasDoLivro(l) && (d.tipo !== "pilha" || (l.adicionadoEm && l.adicionadoEm.slice(0, 10) < d.inicio)));
  const restante = lendo.map((l) => Math.max(0, paginasDoLivro(l)! - (l.paginaAtual ?? 0))).sort((a, b) => a - b).slice(0, falta);
  const tamanhos = leiturasConcluidas(livros).map((l) => paginasDoLivro(l) ?? 0).filter(Boolean);
  const media = tamanhos.length ? Math.round(tamanhos.reduce((a, b) => a + b, 0) / tamanhos.length) : 250;
  const outros = falta - restante.length;
  return {
    ritmo: porDia(restante.reduce((a, b) => a + b, 0) + outros * media, "página", "páginas"),
    como: [restante.length ? "o que falta do que você está lendo" : "", outros ? `${outros} ${outros === 1 ? "livro" : "livros"} de umas ${media} páginas` : ""].filter(Boolean).join(" e "),
  };
}

/* ───────── banco ───────── */

function db() {
  if (!supabase) throw new Error("sem nuvem");
  return supabase;
}

const codigoNovo = () =>
  Array.from(
    { length: 6 },
    () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)],
  ).join("");

export async function criarDesafio(d: {
  titulo: string;
  tipo: TipoDesafio;
  meta: number;
  inicio: string;
  fim: string;
  modelo?: string;
  comAmigos?: boolean;
  clubeId?: string | null;
  config?: ConfigDesafio;
}): Promise<string> {
  const { data, error } = await db()
    .from("desafios")
    .insert({
      titulo: d.titulo,
      tipo: d.tipo,
      meta: d.meta,
      inicio: d.inicio,
      fim: d.fim,
      modelo: d.modelo ?? null,
      config: d.config ?? {},
      codigo: d.comAmigos || d.clubeId ? codigoNovo() : null,
      clube_id: d.clubeId ?? null,
    })
    .select("id")
    .single();
  if (error) throw error;
  const { error: e2 } = await db()
    .from("desafio_participantes")
    .insert({ desafio_id: data.id });
  if (e2) throw e2;
  return data.id as string;
}

export async function entrarComCodigo(codigo: string) {
  const { data, error } = await db().rpc("entrar_no_desafio", {
    p_codigo: codigo,
  });
  if (error) throw error;
  return (data as string | null) ?? null;
}

export async function entrarNoDesafio(id: string) {
  const { error } = await db()
    .from("desafio_participantes")
    .upsert(
      { desafio_id: id },
      { onConflict: "desafio_id,usuario_id", ignoreDuplicates: true },
    );
  if (error) throw error;
}

export async function sairDoDesafio(id: string) {
  const eu = meuId();
  if (!eu) return;
  await db()
    .from("desafio_participantes")
    .delete()
    .eq("desafio_id", id)
    .eq("usuario_id", eu);
}

export async function apagarDesafio(id: string) {
  const { error } = await db().from("desafios").delete().eq("id", id);
  if (error) throw error;
}

/** os desafios em que estou (e os dos meus clubes, para eu poder entrar) */
export async function meusDesafios(): Promise<{
  desafios: Desafio[];
  participo: Set<string>;
  participantes: Participante[];
}> {
  const eu = meuId();
  const { data, error } = await db()
    .from("desafios")
    .select("*")
    .order("fim", { ascending: true });
  if (error) throw error;
  const desafios = (data ?? []) as Desafio[];
  const ids = desafios.map((d) => d.id);
  const { data: ps } = ids.length
    ? await db().from("desafio_participantes").select("*").in("desafio_id", ids)
    : { data: [] };
  const participantes = (ps ?? []) as Participante[];
  const pessoas = await pessoasPorId(participantes.map((p) => p.usuario_id));
  for (const p of participantes) p.pessoa = pessoas.get(p.usuario_id) ?? null;
  for (const d of desafios) d.outros = participantes.filter((p) => p.desafio_id === d.id && p.usuario_id !== eu).reduce((t, p) => t + (p.progresso ?? 0), 0);
  return {
    desafios,
    participo: new Set(
      participantes.filter((p) => p.usuario_id === eu).map((p) => p.desafio_id),
    ),
    participantes,
  };
}

/** guarda o meu progresso em cada desafio em que estou (o app calcula; o banco só guarda) */
export async function sincronizarMeuProgresso(
  desafios: Desafio[],
  participo: Set<string>,
  livros: LivroSalvo[],
  jaConcluidos: Set<string>,
) {
  const eu = meuId();
  const concluidosAgora: Desafio[] = [];
  if (!eu) return concluidosAgora;
  for (const d of desafios) {
    if (meuId() !== eu) return concluidosAgora;
    if (!participo.has(d.id)) continue;
    const { progresso, bingo } = calcularProgresso(d, livros);
    const concluiu = progressoTotal(d, progresso) >= d.meta;
    await db()
      .from("desafio_participantes")
      .update({
        progresso,
        detalhe: bingo ? { bingo } : {},
        atualizado_em: new Date().toISOString(),
      })
      .eq("desafio_id", d.id)
      .eq("usuario_id", eu);
    if (concluiu && !jaConcluidos.has(d.id)) {
      await db().from("desafio_participantes").update({ concluido_em: new Date().toISOString() })
        .eq("desafio_id", d.id).eq("usuario_id", eu).is("concluido_em", null);
      concluidosAgora.push(d);
    }
  }
  return concluidosAgora;
}

const diaLocal = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const diaHoje = () => diaLocal(new Date());
export const somarDias = (dia: string, n: number) => {
  const [a, m, d] = dia.split("-").map(Number);
  const x = new Date(a, m - 1, d + n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
export const diasRestantes = (fim: string) =>
  Math.round((new Date(`${fim}T23:59:59`).getTime() - Date.now()) / 864e5);

/** desafios já comemorados (para a celebração aparecer uma vez só) */
const CONCLUIDOS = "bookside-desafios-concluidos";
export const concluidosVistos = (): Set<string> => {
  try {
    return new Set(JSON.parse(localStorage.getItem(CONCLUIDOS) ?? "[]"));
  } catch {
    return new Set();
  }
};
export const marcarConcluidos = (ids: string[]) => {
  try {
    localStorage.setItem(
      CONCLUIDOS,
      JSON.stringify([...new Set([...concluidosVistos(), ...ids])]),
    );
  } catch {
    /* sem armazenamento */
  }
};

/** Desafios usam a mesma estante, mesmo que a pessoa nunca abra a tela do desafio. */
export async function sincronizarDesafiosDaEstante(livros: LivroSalvo[]) {
  const eu = meuId();
  if (!eu) return;
  const r = await meusDesafios();
  if (meuId() !== eu) return;
  const concluidos = new Set(r.participantes.filter((p) => p.usuario_id === eu && p.concluido_em).map((p) => p.desafio_id));
  await sincronizarMeuProgresso(r.desafios, r.participo, livros, concluidos);
}
