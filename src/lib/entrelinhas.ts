/**
 * Nas entrelinhas — o oráculo dos leitores.
 *
 * Perguntas e pontuação: src/data/nas-entrelinhas-v2.json (fonte oficial).
 * A matriz foi validada nas 1.048.576 combinações possíveis
 * (scripts/validar-entrelinhas.py): 65,93% resultados únicos, 12,5% por carta.
 * Não mude a pontuação do JSON sem rodar a validação de novo.
 *
 * Pontos ficam presos ao id da alternativa (nunca à posição): a ordem é
 * embaralhada uma vez por execução e guardada junto com ela.
 */
import dados from "../data/nas-entrelinhas-v2.json";

export const VERSAO = dados.versao;

export type CartaId = "D" | "X" | "R" | "S" | "W" | "N" | "C" | "E";
export type Alternativa = { id: string; texto: string; pontos: Partial<Record<CartaId, number>>; imagem?: string };
export type PerguntaEntrelinhas = { id: string; titulo: string; enunciado: string; formato: "textual" | "ilustrada" | "editorial"; alternativas: Alternativa[] };

export const PERGUNTAS = dados.perguntas as PerguntaEntrelinhas[];
export const DESEMPATE = dados.desempate as { pergunta: string; alternativas: Record<CartaId, string> };
export const CARTAS = Object.keys(dados.arquetipos) as CartaId[];

const BASE = "/nas-entrelinhas";
export const imagemDaAlternativa = (a: Alternativa) => (a.imagem ? `${BASE}/${a.imagem}` : undefined);

export type Carta = {
  id: CartaId;
  numero: string;
  nome: string;
  slug: string;
  assinatura: string;
  descricao: string[];
  tracos: string[];
  /** os livros da carta (título e autor acham o registro certo no catálogo) e por que combinam */
  curadoria: { titulo: string; autor: string; porque: string }[];
  /** texto alternativo do desenho (src/components/entrelinhas/desenhos.ts) */
  alt: string;
};

export const CATALOGO: Record<CartaId, Carta> = {
  D: {
    id: "D",
    numero: "I",
    nome: "A Tecelã de Sonhos",
    slug: "tecela-de-sonhos",
    assinatura: "O mundo é maior por dentro.",
    descricao: [
      "Você habita aquele espaço delicado entre o que existe e o que poderia existir. Nas histórias, encontra possibilidades, símbolos e pequenos universos que continuam crescendo na sua imaginação, mesmo depois da última página.",
      "Sua relação com a literatura é marcada pela capacidade de enxergar o extraordinário em detalhes aparentemente comuns.",
      "Uma história nunca termina completamente quando ainda existem possibilidades a imaginar.",
    ],
    tracos: ["Imaginação", "Contemplação", "Sensibilidade estética", "Narrativas simbólicas"],
    curadoria: [
      { titulo: "Piranesi", autor: "Susanna Clarke", porque: "uma casa infinita, com marés e estátuas, para habitar devagar" },
      { titulo: "As Cidades Invisíveis", autor: "Italo Calvino", porque: "cidades impossíveis contadas como quem sonha" },
      { titulo: "O Oceano no Fim do Caminho", autor: "Neil Gaiman", porque: "a infância lembrada como um lugar mágico e assustador" },
      { titulo: "Kafka à Beira-Mar", autor: "Haruki Murakami", porque: "gatos que falam e sonhos que vazam para o dia" },
      { titulo: "A Invenção de Morel", autor: "Adolfo Bioy Casares", porque: "uma ilha onde nada é bem o que parece" },
    ],
    alt: "Carta com uma lua crescente de onde descem fios com estrelas até um livro aberto.",
  },
  X: {
    id: "X",
    numero: "II",
    nome: "A Decifradora",
    slug: "decifradora",
    assinatura: "Todo silêncio guarda uma pista.",
    descricao: [
      "Você lê aquilo que não foi dito. Uma contradição, uma escolha de palavras ou um detalhe esquecido são suficientes para despertar sua curiosidade.",
      "Gosta de encontrar conexões, revisitar interpretações e perceber como pequenos elementos podem transformar o sentido de uma narrativa.",
      "Para você, toda história guarda alguma coisa a ser descoberta.",
    ],
    tracos: ["Curiosidade", "Interpretação", "Atenção aos detalhes", "Conexões narrativas"],
    curadoria: [
      { titulo: "O Assassinato de Roger Ackroyd", autor: "Agatha Christie", porque: "todas as pistas estão ali, à vista" },
      { titulo: "Dom Casmurro", autor: "Machado de Assis", porque: "até onde dá para confiar em quem conta a história?" },
      { titulo: "O Nome da Rosa", autor: "Umberto Eco", porque: "um mistério entre monges, livros e sinais" },
      { titulo: "Recursão", autor: "Blake Crouch", porque: "memórias que não batem e um quebra-cabeça que cresce" },
      { titulo: "Garota Exemplar", autor: "Gillian Flynn", porque: "duas versões do mesmo casamento" },
    ],
    alt: "Carta com uma lupa sobre uma página, com uma estrela entre as linhas.",
  },
  R: {
    id: "R",
    numero: "III",
    nome: "A Alquimista dos Afetos",
    slug: "alquimista-dos-afetos",
    assinatura: "O que comove também nos recria.",
    descricao: [
      "Você encontra na literatura diferentes maneiras de compreender o que significa ser humano.",
      "São os encontros, as perdas, as contradições e os pequenos gestos que tornam uma história verdadeiramente sua.",
      "Mais do que acompanhar acontecimentos, você se interessa pelas transformações que acontecem dentro das pessoas.",
    ],
    tracos: ["Sensibilidade emocional", "Empatia", "Relações humanas", "Envolvimento com personagens"],
    curadoria: [
      { titulo: "Tudo é Rio", autor: "Carla Madeira", porque: "amor, perda e perdão, sem respostas fáceis" },
      { titulo: "Pessoas Normais", autor: "Sally Rooney", porque: "tudo o que duas pessoas não conseguem dizer" },
      { titulo: "Três", autor: "Valérie Perrin", porque: "uma amizade acompanhada por décadas" },
      { titulo: "A Vida Invisível de Eurídice Gusmão", autor: "Martha Batalha", porque: "os desejos guardados de uma mulher no Rio dos anos 1940" },
      { titulo: "Pequena Coreografia do Adeus", autor: "Aline Bei", porque: "uma filha, um afeto difícil e uma prosa que parece verso" },
    ],
    alt: "Carta com um frasco redondo com um líquido bordô e um coração.",
  },
  S: {
    id: "S",
    numero: "IV",
    nome: "A Guardiã do Saber",
    slug: "guardia-do-saber",
    assinatura: "Toda descoberta inaugura um novo desconhecido.",
    descricao: [
      "Você se interessa por histórias que deslocam certezas e despertam perguntas.",
      "Uma leitura não termina quando o livro se fecha: ela continua nas conversas, nas reflexões e nas novas perspectivas que você leva consigo.",
      "Sua biblioteca é também um encontro de ideias, interpretações e possibilidades de compreender o mundo.",
    ],
    tracos: ["Reflexão", "Curiosidade intelectual", "Interesse por perspectivas", "Profundidade temática"],
    curadoria: [
      { titulo: "Ensaio sobre a Cegueira", autor: "José Saramago", porque: "o que sobra de uma sociedade quando ninguém vê" },
      { titulo: "Ideias para Adiar o Fim do Mundo", autor: "Ailton Krenak", porque: "curto, e muda o jeito de pensar humanidade e natureza" },
      { titulo: "O Conto da Aia", autor: "Margaret Atwood", porque: "poder, corpo e linguagem num futuro próximo demais" },
      { titulo: "Frankenstein", autor: "Mary Shelley", porque: "de quem é a responsabilidade pelo que criamos?" },
      { titulo: "1984", autor: "George Orwell", porque: "o controle começa pelas palavras" },
    ],
    alt: "Carta com uma pilha de livros sob um arco, com uma estrela acesa em cima.",
  },
  W: {
    id: "W",
    numero: "V",
    nome: "A Cartógrafa",
    slug: "cartografa",
    assinatura: "Há geografias que apenas as palavras alcançam.",
    descricao: [
      "Você lê para atravessar fronteiras.",
      "Gosta de conhecer outras culturas, perspectivas e formas de existir. Uma narrativa pode transportar você para um lugar desconhecido ou revelar aspectos de um mundo que acreditava conhecer.",
      "Sua biblioteca é um mapa em constante construção, cheio de territórios que ainda deseja descobrir.",
    ],
    tracos: ["Exploração", "Abertura a novas perspectivas", "Diversidade literária", "Curiosidade pelo desconhecido"],
    curadoria: [
      { titulo: "Torto Arado", autor: "Itamar Vieira Junior", porque: "o sertão baiano, a terra e quem trabalha nela" },
      { titulo: "Pachinko", autor: "Min Jin Lee", porque: "uma família coreana no Japão, por quatro gerações" },
      { titulo: "Americanah", autor: "Chimamanda Ngozi Adichie", porque: "Nigéria, Estados Unidos e o que muda ao cruzar a fronteira" },
      { titulo: "Cem Anos de Solidão", autor: "Gabriel García Márquez", porque: "Macondo inteira, do primeiro ao último dia" },
      { titulo: "Terra Sonâmbula", autor: "Mia Couto", porque: "uma estrada em Moçambique e os cadernos achados nela" },
    ],
    alt: "Carta com montanhas, uma rosa dos ventos e um caminho pontilhado.",
  },
  N: {
    id: "N",
    numero: "VI",
    nome: "A Gata da Meia-Noite",
    slug: "gata-da-meia-noite",
    assinatura: "Há mistérios que florescem melhor no escuro.",
    descricao: [
      "Você aprecia narrativas que deixam espaço para o mistério, a reflexão e a interpretação.",
      "Encontra beleza nas ambiguidades e nos momentos em que uma história parece conversar apenas com você.",
      "A literatura também representa um espaço particular, onde pensamentos e sensações podem existir sem precisar de respostas definitivas.",
    ],
    tracos: ["Introspecção", "Independência", "Sensibilidade às ambiguidades", "Interesse pelas entrelinhas"],
    curadoria: [
      { titulo: "A Hora da Estrela", autor: "Clarice Lispector", porque: "pequeno, silencioso e difícil de esquecer" },
      { titulo: "Eu que Nunca Conheci os Homens", autor: "Jacqueline Harpman", porque: "perguntas enormes, quase sem resposta" },
      { titulo: "Pedro Páramo", autor: "Juan Rulfo", porque: "um povoado cheio de vozes e de silêncio" },
      { titulo: "A Metamorfose", autor: "Franz Kafka", porque: "estranho desde a primeira linha, e aberto até o fim" },
      { titulo: "O Estrangeiro", autor: "Albert Camus", porque: "um narrador que não se explica" },
    ],
    alt: "Carta com uma silhueta de gato sobre dois livros, diante da lua cheia.",
  },
  C: {
    id: "C",
    numero: "VII",
    nome: "A Curadora do Tempo",
    slug: "curadora-do-tempo",
    assinatura: "Há eternidades escondidas nas coisas pequenas.",
    descricao: [
      "Você guarda mais do que livros. Guarda frases, atmosferas, lembranças e versões de si que existiram durante cada leitura.",
      "Uma dedicatória, uma passagem sublinhada ou a memória do momento em que conheceu uma história podem transformar um livro em algo insubstituível.",
      "Sua biblioteca é também um arquivo afetivo, onde diferentes momentos da sua vida encontram uma maneira de permanecer.",
    ],
    tracos: ["Memória afetiva", "Atenção aos pequenos detalhes", "Preservação de referências", "Conexão entre literatura e experiências pessoais"],
    curadoria: [
      { titulo: "Água Fresca para as Flores", autor: "Valérie Perrin", porque: "a zeladora de um cemitério e as histórias que ela guarda" },
      { titulo: "Os Anos", autor: "Annie Ernaux", porque: "uma vida contada por fotos, objetos e frases de época" },
      { titulo: "O Avesso da Pele", autor: "Jeferson Tenório", porque: "um filho refaz o pai a partir do que ficou dele" },
      { titulo: "O Meu Pé de Laranja Lima", autor: "José Mauro de Vasconcelos", porque: "uma infância que fica com quem lê" },
      { titulo: "Antes que o Café Esfrie", autor: "Toshikazu Kawaguchi", porque: "voltar ao passado pelo tempo de uma xícara" },
    ],
    alt: "Carta com uma ampulheta em que a areia são estrelas.",
  },
  E: {
    id: "E",
    numero: "VIII",
    nome: "A Viajante de Mundos",
    slug: "viajante-de-mundos",
    assinatura: "Uma única vida nunca lhe pareceu suficiente.",
    descricao: [
      "Você se entrega às histórias e permite que elas suspendam o mundo ao redor.",
      "Seja em uma cidade distante, em outra época ou em um universo inventado, encontra na leitura a possibilidade de experimentar outras existências.",
      "Gosta daquela sensação de fechar um livro e precisar de alguns instantes para retornar ao mundo real.",
    ],
    tracos: ["Imersão narrativa", "Imaginação", "Envolvimento com universos literários", "Fascínio por diferentes experiências"],
    curadoria: [
      { titulo: "O Circo da Noite", autor: "Erin Morgenstern", porque: "um circo que só abre à noite, e dá vontade de morar nele" },
      { titulo: "Duna", autor: "Frank Herbert", porque: "um planeta inteiro, com política, religião e areia" },
      { titulo: "A Vida Invisível de Addie LaRue", autor: "V. E. Schwab", porque: "trezentos anos vividos por quem ninguém lembra" },
      { titulo: "Kindred", autor: "Octavia E. Butler", porque: "uma viagem no tempo que não dá para ler de longe" },
      { titulo: "Jogos Vorazes", autor: "Suzanne Collins", porque: "começa e não deixa parar" },
    ],
    alt: "Carta com uma porta aberta para um céu com um planeta de anéis.",
  },
};

export type Forma = "m" | "f";
const NO_MASCULINO: Record<CartaId, string> = {
  D: "O Tecelão de Sonhos",
  X: "O Decifrador",
  R: "O Alquimista dos Afetos",
  S: "O Guardião do Saber",
  W: "O Cartógrafo",
  N: "O Gato da Meia-Noite",
  C: "O Curador do Tempo",
  E: "O Viajante de Mundos",
};
/** o nome da carta como a pessoa escolheu; sem escolha, fica o nome original */
export const nomeDaCarta = (c: CartaId, forma?: Forma | null) => (forma === "m" ? NO_MASCULINO[c] : CATALOGO[c].nome);

/** a carta nova é mais comprida que a antiga (altura ÷ largura) */
export const PROPORCAO_CARTA = 1418 / 827;
export const imagemDaCarta = (slug: string) => `/nas-entrelinhas/cartas/${slug}.webp`;

export const ehCarta = (x: unknown): x is CartaId => typeof x === "string" && (CARTAS as string[]).includes(x);

/** A carta guardada no perfil é a escolha da pessoa; um teste mais recente não a substitui automaticamente. */
export function cartaEmExibicao(salva: unknown, resultado: unknown): CartaId | null {
  return ehCarta(salva) ? salva : ehCarta(resultado) ? resultado : null;
}

/** Não reaproveita respostas ou a execução de uma carta diferente da exibida. */
export function resultadoDaCarta<T extends { carta: CartaId }>(carta: CartaId | null, resultado: T | null): T | null {
  return resultado?.carta === carta ? resultado : null;
}

/** embaralha uma cópia (Fisher–Yates) */
export function embaralhar<T>(lista: T[], aleatorio: () => number = Math.random): T[] {
  const c = [...lista];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

/** a ordem das alternativas de uma execução: ids por pergunta, sorteados uma vez */
export function novaOrdem(aleatorio: () => number = Math.random): Record<string, string[]> {
  return Object.fromEntries(PERGUNTAS.map((p) => [p.id, embaralhar(p.alternativas.map((a) => a.id), aleatorio)]));
}

/** respostas: id da pergunta → id da alternativa (só as respostas finais contam) */
export function pontuar(respostas: Record<string, string>): Record<CartaId, number> {
  const pontos = Object.fromEntries(CARTAS.map((c) => [c, 0])) as Record<CartaId, number>;
  for (const p of PERGUNTAS) {
    const alt = p.alternativas.find((a) => a.id === respostas[p.id]);
    if (!alt) continue;
    for (const [c, v] of Object.entries(alt.pontos)) pontos[c as CartaId] += v ?? 0;
  }
  return pontos;
}

export const respondidas = (respostas: Record<string, string>) => PERGUNTAS.every((p) => p.alternativas.some((a) => a.id === respostas[p.id]));

/** as cartas com a maior pontuação (uma = resultado; mais de uma = desempate) */
export function lideres(respostas: Record<string, string>): CartaId[] {
  const pontos = pontuar(respostas);
  const max = Math.max(...Object.values(pontos));
  return CARTAS.filter((c) => pontos[c] === max);
}

/** afinidade secundária: a segunda maior pontuação, só se for única e próxima */
export function afinidade(respostas: Record<string, string>, principal: CartaId): CartaId | null {
  const pontos = pontuar(respostas);
  const resto = CARTAS.filter((c) => c !== principal).sort((a, b) => pontos[b] - pontos[a]);
  if (!resto.length || pontos[resto[0]] === pontos[resto[1]] || pontos[principal] - pontos[resto[0]] > 1) return null;
  return resto[0];
}
