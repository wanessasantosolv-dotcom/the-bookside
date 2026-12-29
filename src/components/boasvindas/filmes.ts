/*
 * O vídeo de cada tela das boas-vindas: telas reais do app (390 x 640) em sequência.
 * As imagens ficam em public/boas-vindas. Se uma tela do app mudar muito, é só trocar a imagem de mesmo nome.
 */
export type Entrada = "fade" | "lado" | "sobe" | "corte" | "festa" | "voa" | "volta";
export type Quadro = {
  tela: string;
  /** quanto fica na tela, em ms */
  tempo: number;
  entrada: Entrada;
  /** onde o dedo toca antes de passar para a próxima */
  toque?: [number, number];
  /** o dedo desliza para o lado */
  desliza?: boolean;
  /** o dedo puxa a estrela da barra: as telas passam junto */
  puxa?: { telas: string[]; y: number; de: number; ate: number };
};
const q = (tela: string, tempo: number, entrada: Entrada, mais: Partial<Quadro> = {}): Quadro => ({ tela, tempo, entrada, ...mais });

export const TELAS: { titulo: string; destaque: string; fim?: string; texto: string; cores: [string, string]; filme: Quadro[] }[] = [
  {
    titulo: "guarde a sua", destaque: "leitura", texto: "marque a página em que parou. quando terminar, a gente comemora.", cores: ["#fbe3a6", "#dde6bd"],
    filme: [
      q("l0", 2300, "fade", { toque: [312, 328] }),
      q("l1", 1100, "sobe"),
      q("l200", 1200, "corte", { puxa: { telas: Array.from({ length: 17 }, (_, i) => `l2${String(i).padStart(2, "0")}`), y: 457, de: 119, ate: 355 } }),
      q("l217", 1700, "corte", { toque: [195, 585] }),
      q("l3", 1700, "fade", { toque: [308, 411] }),
      q("l4", 1500, "corte", { toque: [195, 598] }),
      q("l6", 4600, "festa"),
    ],
  },
  {
    titulo: "sua estante, do", destaque: "seu jeito", texto: "veja seus livros em prateleira, móvel, grade ou lista.", cores: ["#dde6bd", "#fbe3a6"],
    filme: [q("e0", 2300, "fade", { toque: [104, 338] }), q("e1", 2300, "lado", { toque: [192, 292] }), q("e2", 2300, "fade", { toque: [40, 292] }), q("e3", 2300, "fade", { toque: [208, 292] }), q("e4", 3000, "fade")],
  },
  {
    titulo: "leia com", destaque: "outras pessoas", texto: "participe de clubes do livro ou entre numa leitura pública.", cores: ["#eac6dc", "#cfe0ea"],
    filme: [
      q("c0", 2300, "fade", { toque: [195, 255] }), q("c1", 2500, "lado", { toque: [167, 443] }), q("c2", 1500, "fade", { toque: [150, 184] }),
      q("c30", 260, "corte"), q("c31", 160, "corte"), q("c32", 160, "corte"), q("c33", 1500, "corte", { toque: [300, 184] }),
      q("c4", 3000, "fade"), q("c5", 2600, "lado", { toque: [137, 482] }),
    ],
  },
  {
    titulo: "descubra o que", destaque: "ler depois", texto: "receba indicações pelo seu gosto e veja listas de outros leitores.", cores: ["#dde6bd", "#f8dcc0"],
    filme: [q("i0", 2700, "fade", { toque: [319, 410] }), q("i1", 2400, "voa", { desliza: true }), q("i2", 2600, "volta", { toque: [319, 410] }), q("c6", 3400, "lado")],
  },
  {
    titulo: "entre em desafios e veja", destaque: "seu ano", texto: "cumpra metas, comemore e acompanhe tudo que você leu.", cores: ["#f8dcc0", "#fbe3a6"],
    filme: [q("d1", 2500, "fade", { toque: [286, 211] }), q("d9", 3300, "festa"), q("z1", 2900, "lado", { toque: [190, 82] }), q("z2", 2800, "fade", { toque: [292, 76] }), q("z3", 2800, "fade")],
  },
];

export const imagemDaTela = (tela: string) => `/boas-vindas/${tela}.webp`;
export const telasDoFilme = (filme: Quadro[]) => [...new Set(filme.flatMap((x) => x.puxa?.telas ?? [x.tela]))];
