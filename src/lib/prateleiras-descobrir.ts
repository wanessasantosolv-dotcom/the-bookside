export const prateleirasDescobrir = [
  { id: "realismo-magico", nome: "Realismo mágico", afinidades: ["realismo magico", "fantasia", "literatura latino americana"] },
  { id: "policial", nome: "Mistério e investigação", afinidades: ["policial", "misterio", "suspense", "thriller", "crime", "terror"] },
  { id: "ficcao-cientifica", nome: "Ficção científica", afinidades: ["ficcao cientifica", "distopia", "sci fi", "science fiction"] },
  { id: "pequenos-refugios", nome: "Leituras acolhedoras", afinidades: ["fantasia acolhedora", "humor", "romance contemporaneo", "cotidiano", "romance"] },
  { id: "classicos", nome: "Clássicos da literatura", afinidades: ["classico", "classicos", "literatura classica", "romance historico"] },
  { id: "terror", nome: "Terror e gótico", afinidades: ["terror", "horror", "gotico", "suspense"] },
  { id: "poesia", nome: "Poesia", afinidades: ["poesia", "poetry", "poemas"] },
  { id: "relacoes", nome: "Relações e segredos", afinidades: ["drama", "historias de familia", "saga familiar", "ficcao literaria", "relacoes", "romance"] },
  { id: "relatos", nome: "Vidas reais", afinidades: ["nao ficcao", "biografia", "biography", "memorias", "autobiografia", "reportagem", "ensaio"] },
  { id: "romance", nome: "Histórias de amor", afinidades: ["romance", "historias de amor", "romance contemporaneo", "comedia romantica"] },
  { id: "fantasia", nome: "Mundos de fantasia", afinidades: ["fantasia", "fantasia epica", "fantasy", "mundos imaginarios"] },
  { id: "sem-fronteiras", nome: "Literatura pelo mundo", afinidades: ["literatura africana", "literatura asiatica", "literatura japonesa", "literatura coreana", "literatura latino americana"] },
] as const;

export type PrateleiraDescobrir = (typeof prateleirasDescobrir)[number];
const normalizarTema = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function ordenarPrateleiras(historico: readonly { generos: string[]; peso: number }[], gostos: readonly string[]) {
  const pontuar = (prateleira: PrateleiraDescobrir, generos: readonly string[]) => {
    const normalizados = generos.map(normalizarTema);
    return Math.max(0, ...prateleira.afinidades.map((afinidade, indice) =>
      normalizados.some((genero) => genero === afinidade || (` ${genero} `.includes(` ${afinidade} `) && afinidade !== "romance"))
        ? 1 + (indice === 0 ? 0.5 : 0)
        : 0,
    ));
  };
  return prateleirasDescobrir.map((prateleira) => ({
    prateleira,
    leituras: historico.reduce((soma, livro) => soma + livro.peso * pontuar(prateleira, livro.generos), 0),
    gosto: pontuar(prateleira, gostos),
  })).sort((a, b) => b.leituras - a.leituras || b.gosto - a.gosto).map(({ prateleira }) => prateleira);
}
