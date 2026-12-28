import { dadosBibliograficos } from "@/lib/dados-bibliograficos";
import { naOrdem } from "@/lib/ordem-da-lista";
import { livroDeCuradoria } from "@/lib/curadoria-visual";
import { livroNaEstante } from "@/lib/identidade-livro";
import { concluidasNoAno, livrosComConclusao } from "@/lib/leituras";
import { sugestoesDeLivros, type LivroCatalogo } from "@/lib/dados";
import type {
  EstantePropria,
  LivroSalvo,
  NotasDetalhe,
  StatusLivro,
} from "@/lib/perfil-store";

/** As três estantes fixas + as que a pessoa cria. */
export type EstanteInfo = {
  id: string;
  nome: string;
  /** cor da etiqueta de quantidade */
  etiqueta: { fundo: string; texto: string };
  status?: StatusLivro;
  propria?: EstantePropria;
  /** estante montada pelo que a pessoa marcou no livro (não pelo status) */
  acervo?: "meus" | "emprestados" | "ocultos";
};

export const ESTANTES_FIXAS: EstanteInfo[] = [
  {
    id: "lendo",
    nome: "lendo agora",
    status: "lendo",
    etiqueta: { fundo: "#C27C8D", texto: "#FFFFFF" },
  },
  {
    id: "lidos",
    nome: "lidos",
    status: "lido",
    etiqueta: { fundo: "#692536", texto: "#F6F0E5" },
  },
  {
    id: "quero-ler",
    nome: "quero ler",
    status: "quero",
    etiqueta: { fundo: "#ECAABB", texto: "#692536" },
  },
  {
    id: "pausados",
    nome: "pausados",
    status: "pausado",
    etiqueta: { fundo: "#C9A46A", texto: "#38252C" },
  },
  {
    id: "abandonados",
    nome: "abandonados",
    status: "abandonado",
    etiqueta: { fundo: "#715F65", texto: "#F6F0E5" },
  },
];

/** "meus livros" e "emprestados": montadas pelas marcas de cada livro. */
export const ESTANTES_DO_ACERVO: EstanteInfo[] = [
  { id: "meus-livros", nome: "meus livros", acervo: "meus", etiqueta: { fundo: "#8A5A3C", texto: "#F6F0E5" } },
  { id: "emprestados", nome: "emprestados", acervo: "emprestados", etiqueta: { fundo: "#B9724A", texto: "#FFFFFF" } },
  { id: "ocultos", nome: "ocultos", acervo: "ocultos", etiqueta: { fundo: "#4A3B40", texto: "#F6F0E5" } },
];

export function todasAsEstantes(proprias: EstantePropria[]): EstanteInfo[] {
  return [
    ...ESTANTES_FIXAS,
    ...proprias.map((p) => ({
      id: p.id,
      nome: p.nome,
      propria: p,
      etiqueta: { fundo: p.cor, texto: "#F6F0E5" },
    })),
  ];
}

export function statusDoLivro(l: LivroSalvo): StatusLivro {
  return l.status ?? "lendo";
}

/** Livros de uma estante, do mais recente ao mais antigo. */
export function livrosDaEstante(estante: EstanteInfo, livros: LivroSalvo[]) {
  if (estante.acervo) {
    const dia = (l: LivroSalvo) => l.emprestado?.em ?? l.adicionadoEm ?? "";
    return livros
      .filter((l) => (estante.acervo === "ocultos" ? !!l.oculto : estante.acervo === "emprestados" ? !!l.emprestado : !!l.possuido && !l.emprestado))
      .sort((a, b) => dia(b).localeCompare(dia(a)));
  }
  let lista = estante.status === "lido"
    ? livrosComConclusao(livros)
    : estante.status
    ? livros.filter((l) => statusDoLivro(l) === estante.status)
    : livros.filter((l) => l.estantes?.includes(estante.id));
  // livros que estão só na lista (sem entrar na estante pessoal)
  if (!estante.status && estante.propria?.livros?.length) {
    const porId = new Map(livros.map((l) => [l.id, l]));
    const ja = new Set(lista.map((l) => l.id));
    for (const x of estante.propria.livros) {
      if (ja.has(x.id)) continue;
      ja.add(x.id);
      lista = [...lista, porId.get(x.id) ?? { ...x, soNaLista: true }];
    }
  }
  const data = (l: LivroSalvo) =>
    l.lidoEm ?? l.iniciadoEm ?? l.adicionadoEm ?? "";
  return naOrdem([...lista].sort((a, b) => data(b).localeCompare(data(a))), estante.propria?.ordem);
}

/** Junta o que a pessoa salvou com o que o catálogo sabe do livro. */
export function infoDoLivro(
  id: string,
  livros: LivroSalvo[],
  /** livro visto na busca (Open Library), quando não está no catálogo local */
  daBusca?: LivroCatalogo,
): (Partial<LivroCatalogo> & LivroSalvo) | null {
  const fonte = sugestoesDeLivros.find((l) => l.id === id) ?? daBusca ?? livroDeCuradoria(id);
  const catalogo = fonte ? dadosBibliograficos(fonte) : undefined;
  const salvo = livros.find((l) => l.id === id) ?? (catalogo ? livroNaEstante(livros, catalogo) : livros.find(l => l.idsAlternativos?.includes(id)));
  if (!salvo && !catalogo) return null;
  return {
    ...catalogo,
    ...(salvo ?? { id, titulo: catalogo!.titulo, autor: catalogo!.autor }),
    paginas: salvo?.paginas ?? catalogo?.paginas,
    capa: salvo?.capa ?? catalogo?.capa,
  };
}

export function estrelas(nota?: number) {
  const valor = Number(nota);
  if (!Number.isFinite(valor) || valor <= 0) return "☆☆☆☆☆";
  const segura = Math.min(5, valor);
  const cheias = Math.floor(segura);
  const meia = segura - cheias >= 0.5;
  return (
    "★".repeat(cheias) +
    (meia ? "⯪" : "") +
    "☆".repeat(5 - cheias - (meia ? 1 : 0))
  );
}

/** "em 2016" quando a pessoa sabe só o ano em que leu */
export function soAno(l: { lidoEm?: string; lidoSoAno?: boolean }) {
  return l.lidoSoAno && l.lidoEm ? `em ${new Date(l.lidoEm).getFullYear()}` : null;
}

export function dataParcial(l: { lidoEm?: string; lidoSoAno?: boolean; lidoSoMes?: boolean }) {
  return soAno(l) ?? (l.lidoSoMes && l.lidoEm
    ? new Date(l.lidoEm).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
    : null);
}

export function dataCurta(iso?: string) {
  if (!iso) return "";
  return new Date(iso)
    .toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })
    .replace(".", "");
}

export function mesDe(iso?: string) {
  if (!iso) return "sem data";
  return new Date(iso).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}

/** critérios da ficha (os que ficaram em branco valem 0) no formato da estante */
export function notasCompletas(
  n: Partial<Record<keyof NotasDetalhe, number>>,
): NotasDetalhe {
  return {
    personagens: n.personagens ?? 0,
    plot: n.plot ?? 0,
    escrita: n.escrita ?? 0,
    final: n.final ?? 0,
  };
}

/** o que some ao excluir a ficha pessoal (o livro e o status ficam na estante) */
export const fichaApagada = {
  nota: undefined,
  notas: undefined,
  reacao: undefined,
  personagem: undefined,
  citacao: undefined,
  resenha: undefined,
  anotacao: undefined,
  sensacoes: undefined,
  recomendaria: undefined,
  releria: undefined,
  resenhaSpoiler: undefined,
  naoAplica: undefined,
  fichaEm: undefined,
  fichaEditadaEm: undefined,
} satisfies Partial<LivroSalvo>;

/** lidos em um ano (pela data em que terminou; sem data não entra) */
export function lidosNoAno(livros: LivroSalvo[], ano = new Date().getFullYear()) {
  return concluidasNoAno(livros, ano).length;
}

/**
 * Os números do topo do perfil, sem misturar o total com o ano:
 * o ano (contra a meta, quando tem), o total de lidos, lendo e quero ler.
 */
export function numerosDoPerfil(p: {
  livros: LivroSalvo[];
  meta: number | null;
}) {
  const ano = new Date().getFullYear();
  const noAno = lidosNoAno(p.livros, ano);
  const lidos = livrosComConclusao(p.livros).length;
  return {
    ano,
    noAno,
    lidos,
    destaque: {
      n: p.meta ? `${noAno}/${p.meta}` : String(noAno),
      r: p.meta ? `meta ${ano}` : `lidos em ${ano}`,
    },
  };
}

/** do mais recente ao mais antigo, pela data em que terminou */
export const porDataDeLeitura = (a: LivroSalvo, b: LivroSalvo) =>
  (b.lidoEm ?? "").localeCompare(a.lidoEm ?? "");

