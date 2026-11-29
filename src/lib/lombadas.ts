export type Recorte = { x: number; y: number; largura: number; altura: number };
export type CapaDaEdicao = { url: string; largura: number; altura: number; frente: Recorte };
export type EdicaoDaLombada = {
  isbn: string;
  titulo: string;
  autor: string;
  editora: string;
  ano: number;
  paginas: number;
  alturaMm?: number;
  espessuraMm?: number;
  fonte: string;
  capa?: CapaDaEdicao;
  original?: { arte: string; fonte: string; autorizacao: string };
  ia?: string;
  paleta: readonly [string, string, string];
  corte?: { topo: Recorte; base: Recorte };
  acabamento: "fosco" | "brilho";
};

export function isbn13(valor: string) {
  const isbn = valor.replace(/[\s-]/g, "");
  if (!/^97[89]\d{10}$/.test(isbn)) return null;
  const soma = [...isbn].reduce((total, digito, i) => total + Number(digito) * (i % 2 ? 3 : 1), 0);
  return soma % 10 === 0 ? isbn : null;
}

export function medidasFisicas(edicao: EdicaoDaLombada) {
  const alturaMm = edicao.alturaMm || 210;
  // Calibre estimado de 0,12 mm por folha, mais as duas capas.
  const espessuraMm = edicao.espessuraMm || Math.min(50, Math.max(8, edicao.paginas * 0.06 + 2));
  return { alturaMm, espessuraMm, estimada: !edicao.espessuraMm || !edicao.alturaMm };
}

export const edicoesDaProva: readonly EdicaoDaLombada[] = [
  {
    isbn: "9788565765015",
    ia: "/estantes/lombadas/selecao-ia.webp",
    titulo: "A Seleção",
    autor: "Kiera Cass",
    editora: "Seguinte",
    ano: 2012,
    paginas: 368,
    alturaMm: 210,
    fonte: "https://www.companhiadasletras.com.br/livro/9788565765015/a-selecao",
    capa: {
      url: "https://ciadasletras.vtexassets.com/arquivos/ids/189583/cdl-9788565765015.jpg",
      largura: 1024, altura: 1024,
      frente: { x: 297, y: 126, largura: 509, altura: 776 },
    },
    paleta: ["#123438", "#65acb4", "#eaf7f3"],
    corte: { topo: { x: 481, y: 268, largura: 91, altura: 196 }, base: { x: 387, y: 470, largura: 90, altura: 139 } },
    acabamento: "fosco",
  },
  {
    isbn: "9788581638560",
    ia: "/estantes/lombadas/caraval-ia.webp",
    titulo: "Caraval",
    autor: "Stephanie Garber",
    editora: "Novo Conceito",
    ano: 2017,
    paginas: 352,
    fonte: "https://www.editoranovoconceito.com.br/produto/caraval/",
    capa: {
      url: "https://www.editoranovoconceito.com.br/wp-content/uploads/2019/07/9788581638560.jpg",
      largura: 348, altura: 500,
      frente: { x: 0, y: 0, largura: 348, altura: 500 },
    },
    paleta: ["#111825", "#8c455b", "#edf7fa"],
    corte: { topo: { x: 215, y: 63, largura: 55, altura: 115 }, base: { x: 168, y: 280, largura: 61, altura: 102 } },
    acabamento: "brilho",
  },
];

export function corteDaCapa(capa: CapaDaEdicao, regiao: Recorte) {
  return {
    width: `${capa.largura / regiao.largura * 100}%`,
    height: `${capa.altura / regiao.altura * 100}%`,
    left: `${-regiao.x / regiao.largura * 100}%`,
    top: `${-regiao.y / regiao.altura * 100}%`,
  };
}

export function recortesDaEdicao(edicao: EdicaoDaLombada) {
  if (edicao.corte) return edicao.corte;
  if (!edicao.capa) return null;
  const { x, y, largura, altura } = edicao.capa.frente;
  return {
    topo: { x: x + largura * 0.16, y: y + altura * 0.1, largura: largura * 0.2, altura: altura * 0.24 },
    base: { x: x + largura * 0.64, y: y + altura * 0.62, largura: largura * 0.2, altura: altura * 0.24 },
  };
}
