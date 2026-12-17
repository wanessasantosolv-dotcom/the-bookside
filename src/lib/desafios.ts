"use client";

import {
  conclusaoNoPeriodo,
  leiturasConcluidas,
  registrosUnicos,
} from "@/lib/leituras";
import { diaDaData } from "@/lib/datas";
import { generosValidosDoLivro } from "@/lib/genero-seguro";
import { diasDeLeitura, paginasDoLivro } from "@/lib/numeros";
import type { LivroSalvo } from "@/lib/perfil-store";
import { supabase } from "@/lib/supabase";
import { meuId, pessoasPorId, type PessoaResumo } from "@/lib/social";

export type TipoDesafio =
  "livros" | "paginas" | "minutos" | "pilha" | "bingo" | "dias";

/** só uma parte dos livros conta */
export type FiltroDesafio = "autor-novo" | "classico";
export type VisibilidadeDesafio = "privado" | "convite" | "clube" | "publico";
export type EntradaDesafio = "livre" | "aprovacao";
export type CasaPersonalizada = { id: string; regra?: string; texto?: string };
export type CapaDesafioId = "tema" | "linhas" | "grade" | "estrelas" | "arcos" | "lisa";
export type FormatoSelo = "postal" | "etiqueta" | "arco";
export type ConfigDesafio = {
  selo?: FormatoSelo;
  capa?: CapaDesafioId;
  juntos?: boolean;
  filtro?: FiltroDesafio;
  tema?: string;
  casas?: CasaPersonalizada[];
  permitirRepetir?: boolean;
  registro?: "automatico" | "misto";
  genero?: string;
  lista?: string[];
};
export const nomesDeVisibilidade: Record<VisibilidadeDesafio, string> = {
  privado: "só você",
  convite: "por convite",
  clube: "do clube",
  publico: "público",
};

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
  visibilidade?: VisibilidadeDesafio;
  descricao?: string;
  entrada?: EntradaDesafio;
  limite_participantes?: number | null;
  aceitar_apos_inicio?: boolean;
  contar_antes_entrada?: boolean;
  mostrar_ranking?: boolean;
  cancelado_em?: string | null;
  numeroParticipantes?: number;
  meuParticipante?: Participante;
  solicitacaoPendente?: boolean;
};

export type Participante = {
  desafio_id: string;
  usuario_id: string;
  progresso: number;
  detalhe: { bingo?: string[]; bingoManual?: Record<string, string> };
  entrou_em?: string;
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

export type Regra = {
  id: string;
  texto: string;
  vale: (l: LivroSalvo, todos: LivroSalvo[], inicio: string) => boolean;
  /** um livro ainda não terminado que deve servir para a casa */
  serve: (l: LivroSalvo, todos: LivroSalvo[]) => boolean;
  manual?: boolean;
};

const mesmoAutor = (a: LivroSalvo, b: LivroSalvo) =>
  a.autor.trim().toLowerCase() === b.autor.trim().toLowerCase();
const outroMundo = (l: LivroSalvo) =>
  [l.genero ?? "", ...generosValidosDoLivro(l)].some((g) =>
    /fantas|fic[cç][aã]o cient|science fiction|fantasy/i.test(g),
  );
const autorNovo = (l: LivroSalvo, todos: LivroSalvo[], antesDe: string) =>
  !!l.autor.trim() &&
  !todos.some(
    (o) =>
      o !== l &&
      o.status === "lido" &&
      !!o.lidoEm &&
      o.lidoEm.slice(0, 10) < antesDe &&
      mesmoAutor(o, l),
  );
const classico = (l: LivroSalvo) =>
  generosValidosDoLivro(l).some((g) => /cl[aá]ssic/i.test(g));

export const casasDoBingo: Regra[] = [
  {
    id: "tijolao",
    texto: "400 páginas ou mais",
    vale: (l) => (l.paginas ?? 0) >= 400,
    serve: (l) => (l.paginas ?? 0) >= 400,
  },
  {
    id: "audio",
    texto: "um audiolivro",
    vale: (l) => l.formato === "audio",
    serve: (l) => l.formato === "audio",
  },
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
  {
    id: "cinco",
    texto: "dar 5 estrelas",
    vale: (l) => l.nota === 5,
    serve: (l, todos) => todos.some((o) => o.nota === 5 && mesmoAutor(o, l)),
  },
  {
    id: "esquecido",
    texto: "estava no quero ler há 3+ meses",
    vale: (l) =>
      !!l.adicionadoEm &&
      !!l.lidoEm &&
      new Date(l.lidoEm).getTime() - new Date(l.adicionadoEm).getTime() >
        90 * 864e5,
    serve: (l) =>
      !!l.adicionadoEm &&
      Date.now() - new Date(l.adicionadoEm).getTime() > 90 * 864e5,
  },
  {
    id: "autora-nova",
    texto: "um autor novo pra você",
    vale: autorNovo,
    serve: (l, todos) =>
      !!l.autor.trim() && !todos.some((o) => mesmoAutor(o, l)),
  },
  {
    id: "outro-mundo",
    texto: "fantasia ou ficção científica",
    vale: outroMundo,
    serve: outroMundo,
  },
];

/** Uma cartela personalizada mantém nove posições estáveis; critérios livres exigem confirmação. */
export function casasPara(config?: ConfigDesafio | null): Regra[] {
  const cs = config?.casas;
  if (
    !Array.isArray(cs) ||
    cs.length !== 9 ||
    new Set(cs.map((c) => c.id)).size !== 9
  )
    return casasDoBingo;
  return cs.map((c, i) => {
    const r = casasDoBingo.find((x) => x.id === c.regra);
    return r
      ? { ...r, id: c.id }
      : {
          id: c.id,
          texto: c.texto?.trim().slice(0, 100) || `casa ${i + 1}`,
          manual: true,
          vale: () => true,
          serve: () => true,
        };
  });
}
export const visibilidadeDe = (d: Desafio): VisibilidadeDesafio =>
  d.visibilidade ?? (d.clube_id ? "clube" : d.codigo ? "convite" : "privado");
export const prazoDoDesafio = (
  d: Pick<Desafio, "inicio" | "fim" | "cancelado_em">,
) =>
  d.cancelado_em
    ? "cancelado"
    : diaHoje() < d.inicio
      ? "agendado"
      : diaHoje() > d.fim
        ? "encerrado"
        : "ativo";
export function regraDoDesafio(d: Pick<Desafio, "tipo" | "config">) {
  if (d.config?.lista?.length)
    return "conta cada livro da lista concluído no período; cada título vale uma vez.";
  if (d.config?.genero)
    return `conta livros do gênero ${d.config.genero} concluídos no período.`;
  if (d.config?.filtro === "autor-novo")
    return "conta cada autor diferente que você ainda não tinha lido antes do começo.";
  if (d.config?.filtro === "classico")
    return "conta livros classificados como clássicos concluídos no período.";
  return {
    livros:
      "conta cada leitura concluída no período, incluindo releituras com data registrada.",
    paginas:
      "conta páginas de livros terminados no período e sessões de leitura; o progresso de livros iniciados no período também conta enquanto estão em andamento.",
    minutos: "conta minutos em sessões de foco registradas no período.",
    dias: "conta dias distintos com leitura registrada.",
    pilha:
      "conta livros terminados no período que já estavam na estante antes do início.",
    bingo:
      "preencha as nove casas com leituras concluídas no período. os critérios objetivos podem ser automáticos; as casas livres pedem confirmação.",
  }[d.tipo];
}
export function porQueConta(d: Desafio) {
  return (
    regraDoDesafio(d) +
    (d.config?.juntos
      ? " A meta é coletiva."
      : " Cada participante tem sua própria meta.") +
    (d.contar_antes_entrada === false
      ? " Só valem registros a partir da sua entrada."
      : " Valem registros de todo o período, mesmo anteriores à entrada.")
  );
}
export function inicioDoParticipante(
  d: Pick<Desafio, "inicio" | "contar_antes_entrada" | "meuParticipante">,
) {
  const entrada = diaDaData(d.meuParticipante?.entrou_em);
  return d.contar_antes_entrada === false && entrada && entrada > d.inicio
    ? entrada
    : d.inicio;
}

/* ───────── o progresso, calculado pelo que a pessoa marca no app ───────── */

const noPeriodo = (
  iso: string | undefined,
  d: Pick<Desafio, "inicio" | "fim">,
) => {
  const dia = diaDaData(iso);
  return !!dia && dia >= d.inicio && dia <= d.fim;
};

export function calcularProgresso(
  d: Pick<
    Desafio,
    | "tipo"
    | "inicio"
    | "fim"
    | "meta"
    | "contar_antes_entrada"
    | "meuParticipante"
    | "cancelado_em"
  > & { config?: ConfigDesafio | null },
  livros: LivroSalvo[],
): {
  progresso: number;
  bingo?: string[];
  contaram: LivroSalvo[];
  casas?: Record<string, LivroSalvo>;
} {
  const inicio = inicioDoParticipante(d);
  const fim = d.cancelado_em ? (diaDaData(d.cancelado_em) ?? d.fim) : d.fim;
  const periodo = { inicio, fim: [fim, d.fim, diaHoje()].sort()[0] };
  const concluiuNoPeriodo = (l: LivroSalvo) =>
    conclusaoNoPeriodo(l, periodo.inicio, periodo.fim);
  const leituras = leiturasConcluidas(livros);
  const filtro = d.config?.filtro;
  let lidos = leituras
    .filter(concluiuNoPeriodo)
    .filter((l) =>
      filtro === "classico"
        ? classico(l)
        : filtro === "autor-novo"
          ? autorNovo(l, leituras, inicio)
          : true,
    );
  if (d.config?.genero) {
    const g = d.config.genero.trim().toLowerCase();
    lidos = lidos.filter((l) =>
      generosValidosDoLivro(l).some((x) => x.toLowerCase() === g),
    );
  }
  if (d.config?.lista?.length) {
    const lista = new Set(d.config.lista.map((x) => x.trim().toLowerCase()));
    lidos = lidos
      .filter((l) => lista.has(l.titulo.trim().toLowerCase()))
      .filter(
        (l, i, a) =>
          a.findIndex(
            (x) =>
              x.titulo.trim().toLowerCase() === l.titulo.trim().toLowerCase(),
          ) === i,
      );
  }
  const registros = registrosUnicos(livros);
  const sessoes = registros.flatMap((l) =>
    (l.sessoes ?? []).filter((s) => noPeriodo(s.em, periodo)),
  );
  switch (d.tipo) {
    case "livros":
      return {
        progresso:
          filtro === "autor-novo"
            ? new Set(lidos.map((l) => l.autor.trim().toLowerCase())).size
            : lidos.length,
        contaram: lidos,
      };
    case "paginas":
      return {
        progresso: Math.max(
          diaHoje() > periodo.fim || d.cancelado_em
            ? (d.meuParticipante?.progresso ?? 0)
            : 0,
          lidos.reduce((t, l) => t + (l.paginas ?? 0), 0) +
            // livro em andamento: tudo, se começou no período; senão, só o que foi lido no foco
            registros
              .filter((l) => !concluiuNoPeriodo(l))
              .reduce((t, l) => {
                const noFoco = (l.sessoes ?? [])
                  .filter((s) => noPeriodo(s.em, periodo))
                  .reduce((x, s) => x + (s.paginas ?? 0), 0);
                return (
                  t +
                  (l.status === "lendo" &&
                  noPeriodo(l.iniciadoEm, periodo) &&
                  diaHoje() <= periodo.fim
                    ? Math.max(noFoco, l.paginaAtual ?? 0)
                    : noFoco)
                );
              }, 0),
        ),
        contaram: lidos,
      };
    case "minutos":
      return {
        progresso: sessoes.reduce((t, s) => t + s.minutos, 0),
        contaram: [],
      };
    case "dias": {
      // qualquer dia com leitura registrada, com ou sem o foco
      const dias = new Set([
        ...sessoes.map((s) => diaLocal(new Date(s.em))),
        ...registros.flatMap((l) => l.diasLeitura ?? []),
      ]);
      return {
        progresso: [...dias].filter(
          (x) => x >= periodo.inicio && x <= periodo.fim,
        ).length,
        contaram: [],
      };
    }
    case "pilha": {
      const daPilha = lidos.filter(
        (l) => l.adicionadoEm && l.adicionadoEm.slice(0, 10) < d.inicio,
      );
      return { progresso: daPilha.length, contaram: daPilha };
    }
    case "bingo": {
      const casas: Record<string, LivroSalvo> = {};
      // um livro pode valer para mais de uma casa; quando dá, cada casa mostra um diferente
      for (const c of casasPara(d.config)) {
        const servem = lidos.filter(
          (l) =>
            c.vale(l, leituras, inicio) &&
            (d.config?.permitirRepetir !== false ||
              !Object.values(casas).some((x) => x.id === l.id)),
        );
        const escolhida = d.meuParticipante?.detalhe?.bingoManual?.[c.id];
        const l = escolhida
          ? servem.find((x) => x.id === escolhida)
          : c.manual || d.config?.registro === "misto"
            ? undefined
            : (servem.find(
                (x) => !Object.values(casas).some((y) => y.id === x.id),
              ) ?? servem[0]);
        if (l) casas[c.id] = l;
      }
      const marcadas = Object.keys(casas);
      return {
        progresso: marcadas.length,
        bingo: marcadas,
        contaram: lidos,
        casas,
      };
    }
  }
}

/** o que vale para a meta: só o meu, ou a soma de todos */
export const progressoTotal = (d: Desafio, meu: number) =>
  meu + (d.config?.juntos ? (d.outros ?? 0) : 0);

/** livros da estante que servem para uma casa do bingo: primeiro o que já está sendo lido */
export function livrosParaCasa(d: Desafio, casa: string, livros: LivroSalvo[]) {
  const r = casasPara(d.config).find((c) => c.id === casa);
  const todos = leiturasConcluidas(livros),
    inicio = inicioDoParticipante(d);
  if (!r) return [];
  const ocupados =
    d.config?.permitirRepetir === false
      ? Object.entries(calcularProgresso(d, livros).casas ?? {})
          .filter(([id]) => id !== casa)
          .map(([, l]) => l.id)
      : [];
  return todos
    .filter(
      (l) =>
        conclusaoNoPeriodo(l, inicio, d.fim < diaHoje() ? d.fim : diaHoje()) &&
        r.vale(l, todos, inicio) &&
        !ocupados.includes(l.id),
    )
    .filter((l, i, a) => a.findIndex((x) => x.id === l.id) === i);
}
export function sugestoesPara(
  casa: string,
  livros: LivroSalvo[],
  config?: ConfigDesafio | null,
) {
  const regra = casasPara(config).find((c) => c.id === casa);
  const lidos = leiturasConcluidas(livros);
  return registrosUnicos(livros)
    .filter(
      (l) =>
        (l.status === "quero" ||
          l.status === "lendo" ||
          l.status === "pausado") &&
        regra?.serve(l, lidos),
    )
    .sort(
      (a, b) =>
        Number(b.status === "lendo") - Number(a.status === "lendo") ||
        (a.adicionadoEm ?? "").localeCompare(b.adicionadoEm ?? ""),
    );
}

/** livros da estante que contariam para um desafio de livros: primeiro o que já está sendo lido */
export function livrosQueServem(d: Desafio, livros: LivroSalvo[]) {
  if (d.tipo !== "livros" && d.tipo !== "pilha") return [];
  const lidos = leiturasConcluidas(livros);
  const filtro = d.config?.filtro;
  return registrosUnicos(livros)
    .filter(
      (l) =>
        l.status === "quero" || l.status === "lendo" || l.status === "pausado",
    )
    .filter((l) =>
      filtro === "classico"
        ? classico(l)
        : filtro === "autor-novo"
          ? !!l.autor.trim() && !lidos.some((o) => mesmoAutor(o, l))
          : true,
    )
    .filter(
      (l) =>
        !d.config?.genero ||
        generosValidosDoLivro(l).some(
          (x) => x.toLowerCase() === d.config!.genero!.toLowerCase(),
        ),
    )
    .filter(
      (l) =>
        !d.config?.lista?.length ||
        d.config.lista.some(
          (x) => x.trim().toLowerCase() === l.titulo.trim().toLowerCase(),
        ),
    )
    .filter(
      (l) =>
        d.tipo !== "pilha" ||
        (!!l.adicionadoEm && l.adicionadoEm.slice(0, 10) < d.inicio),
    )
    .sort(
      (a, b) =>
        Number(b.status === "lendo") - Number(a.status === "lendo") ||
        (a.adicionadoEm ?? "").localeCompare(b.adicionadoEm ?? ""),
    );
}

/** quanto ler por dia para terminar a tempo (contando hoje) */
export function ritmoPara(
  d: Desafio,
  total: number,
  livros: LivroSalvo[],
): { ritmo: string; como: string } | null {
  if (d.cancelado_em || diaHoje() < d.inicio) return null;
  const falta = d.meta - total;
  const hoje = diaHoje();
  if (falta <= 0 || hoje > d.fim) return null;
  const dias =
    Math.round(
      (Date.parse(`${d.fim}T12:00:00Z`) -
        Date.parse(`${hoje > d.inicio ? hoje : d.inicio}T12:00:00Z`)) /
        864e5,
    ) + 1;
  const porDia = (n: number, um: string, varios: string) => {
    const v = Math.ceil(n / dias);
    return `${v.toLocaleString("pt-BR")} ${v === 1 ? um : varios} por dia`;
  };
  const prazo = dias === 1 ? "é o último dia" : `em ${dias} dias`;
  if (d.tipo === "paginas")
    return {
      ritmo: porDia(falta, "página", "páginas"),
      como: `faltam ${falta.toLocaleString("pt-BR")} páginas, ${prazo}`,
    };
  if (d.tipo === "minutos")
    return {
      ritmo: porDia(falta, "minuto", "minutos"),
      como: `faltam ${falta.toLocaleString("pt-BR")} minutos, ${prazo}`,
    };
  if (d.tipo === "dias")
    return falta > dias
      ? null
      : {
          ritmo:
            falta === dias
              ? "ler todos os dias"
              : `ler em ${falta} dos próximos ${dias} dias`,
          como: "vale qualquer leitura registrada",
        };
  if (d.tipo === "bingo")
    return {
      ritmo:
        falta > dias
          ? `${falta} casas ${dias === 1 ? "hoje" : prazo}`
          : `1 casa a cada ${Math.max(1, Math.floor(dias / falta))} dias`.replace(
              "a cada 1 dias",
              "por dia",
            ),
      como: "um livro pode valer para mais de uma casa",
    };
  // com filtro, não dá para saber quais livros em andamento vão contar
  const lendo =
    d.config?.filtro || d.config?.juntos
      ? []
      : registrosUnicos(livros).filter(
          (l) =>
            l.status === "lendo" &&
            paginasDoLivro(l) &&
            (d.tipo !== "pilha" ||
              (l.adicionadoEm && l.adicionadoEm.slice(0, 10) < d.inicio)),
        );
  const restante = lendo
    .map((l) => Math.max(0, paginasDoLivro(l)! - (l.paginaAtual ?? 0)))
    .sort((a, b) => a - b)
    .slice(0, falta);
  const tamanhos = leiturasConcluidas(livros)
    .map((l) => paginasDoLivro(l) ?? 0)
    .filter(Boolean);
  const media = tamanhos.length
    ? Math.round(tamanhos.reduce((a, b) => a + b, 0) / tamanhos.length)
    : 250;
  const outros = falta - restante.length;
  return {
    ritmo: porDia(
      restante.reduce((a, b) => a + b, 0) + outros * media,
      "página",
      "páginas",
    ),
    como: [
      restante.length ? "o que falta do que você está lendo" : "",
      outros
        ? `${outros} ${outros === 1 ? "livro" : "livros"} de umas ${media} páginas`
        : "",
    ]
      .filter(Boolean)
      .join(" e "),
  };
}

/* ───────── banco ───────── */

function db() {
  if (!supabase) throw new Error("sem nuvem");
  return supabase;
}

const codigoNovo = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32],
  ).join("");

export type DadosDesafio = {
  titulo: string;
  tipo: TipoDesafio;
  meta: number;
  inicio: string;
  fim: string;
  modelo?: string | null;
  comAmigos?: boolean;
  clubeId?: string | null;
  config?: ConfigDesafio;
  visibilidade?: VisibilidadeDesafio;
  descricao?: string;
  entrada?: EntradaDesafio;
  limite_participantes?: number | null;
  aceitar_apos_inicio?: boolean;
  contar_antes_entrada?: boolean;
  mostrar_ranking?: boolean;
};
function dadosParaGravar(d: DadosDesafio, codigo?: string | null) {
  const visibilidade =
    d.visibilidade ??
    (d.clubeId ? "clube" : d.comAmigos ? "convite" : "privado");
  return {
    titulo: d.titulo,
    tipo: d.tipo,
    meta: d.meta,
    inicio: d.inicio,
    fim: d.fim,
    modelo: d.modelo ?? null,
    config: d.config ?? {},
    visibilidade,
    descricao: d.descricao ?? "",
    codigo: visibilidade === "convite" ? (codigo ?? codigoNovo()) : null,
    clube_id: visibilidade === "clube" ? d.clubeId : null,
    entrada: d.entrada ?? "livre",
    limite_participantes: d.limite_participantes ?? null,
    aceitar_apos_inicio: d.aceitar_apos_inicio ?? true,
    contar_antes_entrada: d.contar_antes_entrada ?? false,
    mostrar_ranking: d.mostrar_ranking ?? false,
  };
}
export async function criarDesafio(d: DadosDesafio): Promise<string> {
  const { data, error } = await db().rpc("criar_desafio_v2", {
    p_dados: dadosParaGravar(d),
  });
  if (error) throw error;
  return data as string;
}
export async function editarDesafio(
  id: string,
  d: DadosDesafio,
  codigo?: string | null,
) {
  const { error } = await db()
    .from("desafios")
    .update(dadosParaGravar(d, codigo))
    .eq("id", id);
  if (error) throw error;
}
export type ResultadoEntrada = {
  estado: "entrou" | "pendente" | "indisponivel" | "lotado" | "encerrado";
  id?: string;
};
export const mensagemEntrada = (r: ResultadoEntrada) =>
  ({
    entrou: "você entrou!",
    pendente: "solicitação enviada. aguarde a aprovação.",
    indisponivel: "convite ou desafio indisponível.",
    lotado: "o desafio está sem vagas.",
    encerrado: "as inscrições estão encerradas.",
  })[r.estado];
export async function verConvite(
  codigo: string,
): Promise<Pick<
  Desafio,
  | "id"
  | "titulo"
  | "descricao"
  | "meta"
  | "tipo"
  | "inicio"
  | "fim"
  | "config"
  | "entrada"
> | null> {
  const { data, error } = await db().rpc("ver_convite_desafio", {
    p_codigo: codigo,
  });
  if (error) throw error;
  return data;
}
export async function participarDesafio(
  id?: string,
  codigo?: string,
): Promise<ResultadoEntrada> {
  const { data, error } = await db().rpc("participar_desafio", {
    p_id: id ?? null,
    p_codigo: codigo ?? null,
  });
  if (error) throw error;
  return data as ResultadoEntrada;
}
export async function entrarComCodigo(codigo: string) {
  const r = await participarDesafio(undefined, codigo);
  return r.estado === "entrou" ? (r.id ?? null) : null;
}
export async function entrarNoDesafio(id: string) {
  return participarDesafio(id);
}
export async function sairDoDesafio(id: string) {
  const eu = meuId();
  if (!eu) return;
  const { error } = await db()
    .from("desafio_participantes")
    .delete()
    .eq("desafio_id", id)
    .eq("usuario_id", eu);
  if (error) throw error;
}
export async function apagarDesafio(id: string) {
  const { error } = await db().from("desafios").delete().eq("id", id);
  if (error) throw error;
}
export async function cancelarDesafio(id: string) {
  const { error } = await db()
    .from("desafios")
    .update({ cancelado_em: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}
export type SolicitacaoDesafio = {
  desafio_id: string;
  usuario_id: string;
  criado_em: string;
  pessoa?: PessoaResumo | null;
};
export async function solicitacoesDoDesafio(
  id: string,
): Promise<SolicitacaoDesafio[]> {
  const { data, error } = await db()
    .from("desafio_solicitacoes")
    .select("*")
    .eq("desafio_id", id);
  if (error) throw error;
  const s = (data ?? []) as SolicitacaoDesafio[];
  const pessoas = await pessoasPorId(s.map((x) => x.usuario_id));
  return s.map((x) => ({ ...x, pessoa: pessoas.get(x.usuario_id) ?? null }));
}
export async function responderSolicitacao(
  id: string,
  usuario: string,
  aceitar: boolean,
) {
  const { error } = await db().rpc("responder_solicitacao_desafio", {
    p_id: id,
    p_usuario: usuario,
    p_aceitar: aceitar,
  });
  if (error) throw error;
}
export async function retirarSolicitacao(id: string) {
  const { error } = await db()
    .from("desafio_solicitacoes")
    .delete()
    .eq("desafio_id", id)
    .eq("usuario_id", meuId());
  if (error) throw error;
}
async function enriquecer(desafios: Desafio[]) {
  const eu = meuId(),
    ids = desafios.map((d) => d.id);
  if (!eu)
    return {
      desafios: [] as Desafio[],
      participo: new Set<string>(),
      participantes: [] as Participante[],
    };
  if (!ids.length)
    return {
      desafios,
      participo: new Set<string>(),
      participantes: [] as Participante[],
    };
  const [p, r, q] = await Promise.all([
    db().from("desafio_participantes").select("*").in("desafio_id", ids),
    db().rpc("resumos_desafios", { p_ids: ids }),
    db()
      .from("desafio_solicitacoes")
      .select("desafio_id")
      .in("desafio_id", ids)
      .eq("usuario_id", eu),
  ]);
  if (p.error) throw p.error;
  if (r.error) throw r.error;
  if (q.error) throw q.error;
  const participantes = (p.data ?? []) as Participante[];
  const pessoas = await pessoasPorId(participantes.map((x) => x.usuario_id));
  for (const x of participantes) x.pessoa = pessoas.get(x.usuario_id) ?? null;
  const resumos = new Map(
    (r.data ?? []).map((x: { id: string; total: number; outros: number }) => [
      x.id,
      x,
    ]),
  );
  for (const d of desafios) {
    const resumo = resumos.get(d.id) as
      { total: number; outros: number } | undefined;
    d.outros = Number(resumo?.outros ?? 0);
    d.numeroParticipantes = resumo?.total ?? 0;
    d.meuParticipante = participantes.find(
      (x) => x.desafio_id === d.id && x.usuario_id === eu,
    );
    d.solicitacaoPendente = (q.data ?? []).some((x) => x.desafio_id === d.id);
  }
  return {
    desafios,
    participantes,
    participo: new Set(
      participantes.filter((x) => x.usuario_id === eu).map((x) => x.desafio_id),
    ),
  };
}
export async function meusDesafios() {
  const { data, error } = await db().rpc("listar_meus_desafios");
  if (error) throw error;
  return enriquecer((data ?? []) as Desafio[]);
}
export async function desafiosPublicos() {
  const { data, error } = await db()
    .from("desafios")
    .select("*")
    .eq("visibilidade", "publico")
    .is("cancelado_em", null)
    .gte("fim", diaHoje())
    .order("fim")
    .limit(60);
  if (error) throw error;
  return enriquecer((data ?? []) as Desafio[]);
}
export async function detalheDesafio(id: string) {
  const { data, error } = await db()
    .from("desafios")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return enriquecer(data ? [data as Desafio] : []);
}
export async function marcarCasaDoBingo(
  d: Desafio,
  casa: string,
  livro: string | null,
  livros: LivroSalvo[],
) {
  const p = d.meuParticipante;
  if (!p || prazoDoDesafio(d) !== "ativo")
    throw new Error("desafio indisponível");
  const manual = { ...(p.detalhe?.bingoManual ?? {}) };
  if (livro) manual[casa] = livro;
  else delete manual[casa];
  const detalhe = { ...p.detalhe, bingoManual: manual };
  const novo = { ...d, meuParticipante: { ...p, detalhe } };
  const progresso = calcularProgresso(novo, livros);
  if (livro && progresso.casas?.[casa]?.id !== livro)
    throw new Error(
      "esse livro não atende ao critério ou já está em outra casa",
    );
  const { error } = await db()
    .from("desafio_participantes")
    .update({
      detalhe: { ...detalhe, bingo: progresso.bingo },
      progresso: progresso.progresso,
      atualizado_em: new Date().toISOString(),
    })
    .eq("desafio_id", d.id)
    .eq("usuario_id", p.usuario_id);
  if (error) throw error;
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
    if (!participo.has(d.id) || d.cancelado_em || diaHoje() < d.inicio)
      continue;
    if (d.meuParticipante?.concluido_em && diaHoje() > d.fim) continue;
    const { progresso, bingo } = calcularProgresso(d, livros);
    const concluiu = progressoTotal(d, progresso) >= d.meta;
    const { error } = await db()
      .from("desafio_participantes")
      .update({
        progresso,
        detalhe: { ...d.meuParticipante?.detalhe, ...(bingo ? { bingo } : {}) },
        atualizado_em: new Date().toISOString(),
      })
      .eq("desafio_id", d.id)
      .eq("usuario_id", eu);
    if (error) continue;
    if (!concluiu && d.meuParticipante?.concluido_em && diaHoje() <= d.fim) {
      await db()
        .from("desafio_participantes")
        .update({ concluido_em: null })
        .eq("desafio_id", d.id)
        .eq("usuario_id", eu);
    }
    if (concluiu && !d.meuParticipante?.concluido_em) {
      await db()
        .from("desafio_participantes")
        .update({ concluido_em: new Date().toISOString() })
        .eq("desafio_id", d.id)
        .eq("usuario_id", eu)
        .is("concluido_em", null);
      if (!jaConcluidos.has(d.id)) concluidosAgora.push(d);
    }
  }
  return concluidosAgora;
}

const diaLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const diaHoje = () => diaLocal(new Date());
export const somarDias = (dia: string, n: number) => {
  const [a, m, d] = dia.split("-").map(Number);
  const x = new Date(a, m - 1, d + n);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
export const diasRestantes = (fim: string) =>
  Math.round(
    (Date.parse(`${fim}T12:00:00Z`) - Date.parse(`${diaHoje()}T12:00:00Z`)) /
      864e5,
  );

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
  const concluidos = new Set(
    r.participantes
      .filter((p) => p.usuario_id === eu && p.concluido_em)
      .map((p) => p.desafio_id),
  );
  await sincronizarMeuProgresso(r.desafios, r.participo, livros, concluidos);
}
