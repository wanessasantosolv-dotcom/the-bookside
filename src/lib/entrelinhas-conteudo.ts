import type { CartaId } from "@/lib/entrelinhas";

/*
 * O que o resultado de nas entrelinhas diz de cada carta, além da descrição:
 * a frase com os grifos ([[assim]]), a ficha de leitor, a dupla e a oposta e
 * o desafio. Os textos seguem a voz do app.
 */
export const GRIFO: Record<CartaId, string> = {
  D: "Você termina um livro e continua morando nele por uns dias. Gosta de história que [[abre portas para o impossível]] e de frase tão bonita que [[dá vontade de ler em voz alta]]. Se o livro começa com um mapa, já ganhou você.",
  X: "Você desconfia do narrador desde a página 3, e quase sempre tem razão. Para você, todo livro [[esconde uma pista]] e reler é [[caça ao tesouro]]. O melhor momento é quando [[as peças finalmente se encaixam]].",
  R: "Você chora no ônibus por alguém que nem existe, e não se arrepende. O que te prende são [[as pessoas da história]]: o que sentem e o que [[não conseguem dizer]]. Livro bom é aquele que [[dá vontade de mandar para alguém]].",
  S: "Você sublinha, discute e sai do livro com mais perguntas do que entrou. Gosta de história que [[muda o jeito de ver as coisas]], e o melhor final é aquele que [[rende conversa por dias]].",
  W: "Sua estante é um passaporte: cada livro é [[um país, uma época, um jeito de viver]]. Você não lê duas vezes o mesmo lugar, e o próximo destino é sempre [[o que você ainda não conhece]].",
  N: "Você lê tarde da noite, em silêncio, de preferência sem ninguém perguntando do que se trata. Gosta de livro que [[não explica tudo]], e final aberto não irrita: [[faz companhia]].",
  C: "Você guarda o ingresso dentro do livro e lembra onde estava quando leu cada um. Sua estante é [[um álbum de fotos]]: cada livro guarda [[um pedaço da sua vida]], e a frase sublinhada vale mais que [[qualquer resumo]].",
  E: "Você some quando começa um livro bom e volta meio tonto para o mundo real. Ama [[universos inteiros, com mapa e tudo]], e série de cinco volumes não assusta: [[é promessa de férias]].",
};

export const ROTULOS_FICHA = ["sua mania", "gênero de cabeceira", "te tira do sério", "lê melhor"] as const;
export const FICHA: Record<CartaId, [string, string, string, string]> = {
  D: ["anotar nas margens as ideias que o livro deu", "fantasia e realismo mágico", "livro que explica a magia demais", "de madrugada, com chuva lá fora"],
  X: ["montar teorias antes da metade", "mistério e suspense", "pista que não leva a lugar nenhum", "de uma sentada só"],
  R: ["mandar trecho para os amigos", "romance contemporâneo", "personagem que muda do nada", "com um lenço por perto"],
  S: ["sublinhar a lápis", "ensaios e distopias", "final que não deixa nada para pensar", "com um caderno do lado"],
  W: ["procurar o lugar no mapa", "literatura de outros países", "história que podia se passar em qualquer lugar", "viajando, ou fingindo que está"],
  N: ["ler na cama até tarde", "ficção curta e estranha", "epílogo que explica tudo", "em silêncio absoluto"],
  C: ["guardar ingresso, flor e bilhete no livro", "histórias de memória e família", "livro emprestado que não volta", "relendo os favoritos"],
  E: ["perder a hora", "fantasia e ficção científica", "série cancelada no meio", "em maratona de fim de semana"],
};

/** as opostas, em pares */
export const OPOSTA: Record<CartaId, CartaId> = { D: "X", X: "D", R: "S", S: "R", W: "N", N: "W", C: "E", E: "C" };
/** quando as pontuações empatam, a dupla é a carta mais próxima */
export const PROXIMA: Record<CartaId, CartaId> = { D: "E", X: "N", R: "C", S: "W", W: "S", N: "X", C: "R", E: "D" };

/** o desafio da carta: vira um desafio de livros até o fim do ano */
export const DESAFIO_DA_CARTA: Record<CartaId, { titulo: string; texto: string; meta: number }> = {
  D: { titulo: "Mundos inventados", texto: "três livros com mapa no começo", meta: 3 },
  X: { titulo: "Detetive de sofá", texto: "dois mistérios sem espiar o final", meta: 2 },
  R: { titulo: "Coração aberto", texto: "um livro que alguém te indicou chorando", meta: 1 },
  S: { titulo: "Ideias em dobro", texto: "um ensaio e uma distopia", meta: 2 },
  W: { titulo: "Passaporte", texto: "livros de três países diferentes", meta: 3 },
  N: { titulo: "Noite curta", texto: "três livros com menos de 150 páginas", meta: 3 },
  C: { titulo: "Volta ao começo", texto: "reler um favorito antigo", meta: 1 },
  E: { titulo: "Maratona", texto: "três livros de uma mesma série", meta: 3 },
};

/** gêneros que combinam com cada carta (para achar na estante os livros com a cara dela) */
export const GENEROS_DA_CARTA: Record<CartaId, string[]> = {
  D: ["fantasia", "realismo mágico", "fábula", "contos de fadas", "mitologia"],
  X: ["mistério", "suspense", "policial", "thriller", "crime", "detetive"],
  R: ["romance", "drama", "contemporâneo", "amor", "relacionamento"],
  S: ["filosofia", "ensaio", "distopia", "não ficção", "ciência", "política", "sociologia"],
  W: ["viagem", "aventura", "latino", "africana", "asiática", "cultura", "história"],
  N: ["psicológico", "poesia", "contos", "gótico", "terror", "existencial", "clássico"],
  C: ["memórias", "biografia", "autobiografia", "família", "histórico", "cartas"],
  E: ["ficção científica", "fantasia", "aventura", "épico", "jovem adulto", "young adult"],
};

/** a frase da carta em partes: texto e grifos */
export const partesDoGrifo = (c: CartaId) => GRIFO[c].split(/\[\[|\]\]/).map((texto, i) => ({ texto, grifo: i % 2 === 1 }));
