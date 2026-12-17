/** O cérebro do livreiro: perguntas, leitura do pedido e escolha dos livros. Tudo local e instantâneo. */
import { ACERVO, type Obra, type Tag } from "@/lib/livreiro-acervo";
import { chaveTitulo } from "@/lib/chave-titulo";

export type Pesos = Partial<Record<Tag, number>>;
/** gênero escolhido na primeira pergunta */
export type Genero = "amor" | "suspense" | "fantasia" | "futuro" | "medo" | "drama" | "leve" | "real";
/** para onde vai a conversa de quem ainda não sabe o gênero */
export type Veia = "tensao" | "conforto" | "emocao" | "longe" | "medo";
export type Opcao = { texto: string; pesos: Pesos; reacao: string; veia?: Veia; genero?: Genero; /** tipo específico demais para as marcas: só estes do acervo servem */ titulos?: string[] };
export type Pergunta = { id: string; texto: string; opcoes: Opcao[]; /** a resposta define o assunto do livro */ define?: boolean };
export type Escolha = { rotulo: string; pesos: Pesos; define?: boolean; titulos?: string[] };

const op = (texto: string, pesos: Pesos, reacao: string, veia?: Veia): Opcao => ({ texto, pesos, reacao, veia });

/**
 * Regra das perguntas: todas falam do livro, e quem lê a resposta já imagina o que vem.
 * A graça fica no jeito de dizer e na reação do gato.
 */

const ge = (texto: string, genero: Genero | undefined, pesos: Pesos, reacao: string): Opcao => ({ texto, pesos, reacao, genero });

const so = (o: Opcao, ...titulos: string[]): Opcao => ({ ...o, titulos });

/** 1ª: sempre o gênero, que é o que a pessoa sabe dizer de cara */
const GENEROS: Opcao[] = [
  ge("Romance de amor", "amor", { amor: 8 }, "Eu finjo que não gosto."),
  ge("Suspense", "suspense", { misterio: 8 }, "Ninguém sai desta sala."),
  ge("Fantasia", "fantasia", { magia: 8 }, "Vou pegar a escada."),
  ge("Ficção científica", "futuro", { futuro: 8 }, "Prateleira do fundo, depois do portal."),
  ge("Terror", "medo", { medo: 8, pesado: 1 }, "Deixo uma luz acesa."),
  ge("Drama", "drama", { triste: 3, familia: 2 }, "Separe os lenços."),
  ge("Leve e divertido", "leve", { conforto: 4, riso: 2, pesado: -5, triste: -3 }, "Nada de tragédia hoje."),
  ge("Não ficção", "real", { real: 10 }, "A vida real também tem bons enredos."),
  ge("Não sei ainda", undefined, {}, "Sem problema. É para isso que eu existo."),
];
const CHAMADAS = ["O que você quer ler?", "Que prateleira eu abro primeiro?", "Está com vontade de ler o quê?"];

/** 2ª: o tipo, dentro do gênero */
const TIPOS: Record<Genero, Pergunta[]> = {
  amor: [
    { id: "amor-tipo", define: true, texto: "Que tipo de romance?", opcoes: [
      op("Comédia romântica", { riso: 5, triste: -4 }, "Com mal-entendidos evitáveis."),
      so(op("De época", { classico: 6 }, "Bailes, cartas e muito subtexto."), "Orgulho e preconceito", "Persuasão", "Razão e sensibilidade", "Jane Eyre", "O morro dos ventos uivantes"),
      op("De chorar", { triste: 6 }, "Avisei dos lenços."),
      op("Com fantasia no meio", { magia: 7 }, "O par perfeito pode ter asas."),
    ] },
    { id: "amor-casal", define: true, texto: "Como esse casal começa?", opcoes: [
      so(op("Se detestando", { riso: 3 }, "Duzentas páginas de implicância."), "Orgulho e preconceito", "Vermelho, branco e sangue azul", "Leitura de verão"),
      so(op("Amigos há anos", { amizade: 4 }, "Todo mundo já sabia, menos eles."), "Um dia", "Pessoas normais"),
      so(op("Num namoro de mentira", { riso: 4, rapido: 2 }, "Nunca termina em mentira."), "A hipótese do amor"),
      so(op("Num reencontro", { triste: 2, lento: 1 }, "O tempo passou. Nem tudo."), "Persuasão", "Os vestígios do dia"),
    ] },
  ],
  suspense: [
    { id: "suspense-tipo", define: true, texto: "Que tipo de suspense?", opcoes: [
      so(op("Detetive e lista de suspeitos", { classico: 3, segredos: 1 }, "Anote os horários de todo mundo."), "Assassinato no Expresso do Oriente", "Morte no Nilo", "O assassinato de Roger Ackroyd", "O silêncio da chuva", "O nome da rosa"),
      op("Psicológico, com reviravolta", { segredos: 5, rapido: 3 }, "Não confie em quem narra."),
      so(op("Policial pesado", { pesado: 1, longo: 1, medo: 1 }, "Café forte e gente cansada."), "Os homens que não amavam as mulheres", "O silêncio dos inocentes"),
      so(op("Mistério leve, sem sangue", { riso: 5, conforto: 4, pesado: -6, medo: -3 }, "Crime e chá com biscoito."), "O clube do crime das quintas-feiras"),
    ] },
    { id: "perigo-onde", define: true, texto: "Onde você quer que o perigo esteja?", opcoes: [
      so(op("Dentro do casamento", { segredos: 5, amor: 2 }, "É sempre o marido. Quase sempre."), "Garota exemplar", "A paciente silenciosa", "A garota no trem", "Nunca minta"),
      so(op("Num lugar sem saída", { classico: 3 }, "Ilha, trem ou neve?"), "E não sobrou nenhum", "Assassinato no Expresso do Oriente", "Nunca minta"),
      so(op("Numa cidade pequena", { segredos: 4, familia: 1 }, "Todo mundo sabe. Ninguém fala."), "O assassinato de Roger Ackroyd"),
      so(op("No passado de alguém", { segredos: 5, amizade: 1 }, "O passado sempre tem o endereço novo."), "A história secreta", "Os homens que não amavam as mulheres", "A sombra do vento"),
    ] },
  ],
  fantasia: [
    { id: "fantasia-tipo", define: true, texto: "Que tipo de fantasia?", opcoes: [
      op("Épica, com reinos e mapa", { aventura: 6 }, "Decore os nomes. São muitos."),
      op("Com romance", { amor: 7 }, "Espadas e olhares demorados."),
      op("Acolhedora, sem guerra", { conforto: 7, aventura: -3 }, "O maior conflito é o cardápio."),
      op("Realismo mágico", { latina: 5, familia: 1, aventura: -3 }, "Ninguém estranha nada. É a melhor parte."),
    ] },
    { id: "fantasia-falta", define: true, texto: "O que não pode faltar nessa fantasia?", opcoes: [
      op("Magia com regras", { aventura: 4 }, "Magia sem regra é bagunça."),
      so(op("Política e traição", { segredos: 5 }, "Não se apegue ao conselho do rei."), "O príncipe cruel", "O império final", "Babel"),
      op("Um lugar muito estranho", { estranho: 6 }, "Meu tipo de lugar."),
      op("Um grupo de amigos", { amizade: 6, aventura: 2 }, "Um deles vai reclamar o caminho todo."),
    ] },
  ],
  futuro: [
    { id: "futuro-tipo", define: true, texto: "Que tipo de ficção científica?", opcoes: [
      so(op("Distopia", { pensar: 4 }, "Cada vez mais difícil chamar de ficção."), "Admirável mundo novo", "Não me abandone jamais"),
      so(op("Espaço e outros planetas", { aventura: 6 }, "Leve água."), "Duna", "Fundação", "O problema dos três corpos"),
      so(op("Viagem no tempo e realidades", { rapido: 5 }, "Comece de novo se precisar."), "Recursão", "Matéria escura", "Kindred"),
      so(op("Robôs e inteligência artificial", { pensar: 2, lento: 2 }, "Alguns são mais gentis que gente."), "Eu, robô", "Klara e o Sol"),
    ] },
  ],
  medo: [],
  drama: [
    { id: "drama-tipo", define: true, texto: "Um drama sobre o quê?", opcoes: [
      op("Família e segredos", { familia: 8, segredos: 1 }, "Toda família dá um livro. Algumas, três volumes."),
      op("Um amor na hora errada", { amor: 8, triste: 2 }, "Ai."),
      op("Amizades de uma vida", { amizade: 8 }, "E as que não duraram."),
      op("Gente comum, dias comuns", { lento: 8, pensar: 2 }, "Os que parecem quietos são os piores."),
    ] },
  ],
  leve: [],
  real: [
    { id: "real-tipo", define: true, texto: "Sobre o quê?", opcoes: [
      so(op("A vida de alguém", { familia: 2 }, "Biografias e memórias. Fofoca com fonte."), "Minha história", "Eu sou Malala", "Na natureza selvagem"),
      so(op("Ideias para pensar", { pensar: 5 }, "Vai sublinhar metade."), "A vida não é útil", "O perigo de estar lúcida", "A ridícula ideia de nunca mais te ver"),
      so(op("História e sociedade", { pensar: 2 }, "Explica muita coisa do jornal de hoje."), "A vida não é útil", "Eu sou Malala"),
      so(op("Um crime real", { misterio: 6, pesado: 1 }, "Tranque a porta antes."), "A sangue frio"),
    ] },
  ],
};

/** para quem não sabe o gênero: o efeito que a leitura precisa ter */
export const ABERTURAS: Pergunta[] = [
  { id: "efeito", texto: "O que esse livro precisa fazer com você?", opcoes: [
    op("Me prender até de madrugada", { rapido: 3, misterio: 2 }, "Suspense, então. Durmo de dia mesmo.", "tensao"),
    op("Me acolher depois de um dia ruim", { conforto: 4 }, "Prateleira baixa, perto da manta.", "conforto"),
    op("Me fazer chorar com dignidade", { triste: 4 }, "Com dignidade eu não garanto.", "emocao"),
    op("Me levar para bem longe daqui", { aventura: 2 }, "Vou pegar a escada.", "longe"),
  ] },
  { id: "ultima", texto: "Como foi sua última leitura?", opcoes: [
    op("Pesada, preciso respirar", { conforto: 3, riso: 2, pesado: -3, triste: -2 }, "Entendido. Nada de tragédia hoje.", "conforto"),
    op("Lenta, quero algo que ande", { rapido: 4, misterio: 1, lento: -3 }, "Capítulos curtos e gente correndo. Certo.", "tensao"),
    op("Boa, mas já esqueci", { triste: 2, pensar: 2 }, "Então você precisa de um que fique.", "emocao"),
    op("Realista demais", { aventura: 2 }, "Para isso existem os outros mundos.", "longe"),
  ] },
  { id: "fim", texto: "Quando fechar o livro, como você quer estar?", opcoes: [
    op("Sorrindo para a parede", { conforto: 3, riso: 1 }, "Final feliz. Sem julgamento.", "conforto"),
    op("De queixo caído", { segredos: 3, misterio: 2 }, "Reviravolta. Não leia a orelha do livro.", "tensao"),
    op("Olhando pela janela por uma hora", { triste: 3, pensar: 2 }, "Faço isso todo dia. Recomendo.", "emocao"),
    op("Com medo do corredor", { medo: 4 }, "Eu deixo uma luz acesa. Talvez.", "medo"),
  ] },
  { id: "hoje", texto: "Como você está hoje?", opcoes: [
    op("Sem energia para nada", { conforto: 4 }, "Então nada de árvore genealógica.", "conforto"),
    op("No tédio", { rapido: 4, misterio: 1 }, "Isso se resolve no primeiro capítulo.", "tensao"),
    op("Querendo sentir alguma coisa", { triste: 3, pensar: 1 }, "Cuidado com o que pede a um livreiro.", "emocao"),
    op("Precisando de férias", { aventura: 2 }, "Sem fila de embarque.", "longe"),
  ] },
  { id: "abandono", texto: "O que faz você largar um livro?", opcoes: [
    op("Quando nada acontece", { rapido: 4, lento: -4, misterio: 1 }, "Anotado. Algo acontece já na página um.", "tensao"),
    op("Sofrimento demais", { conforto: 3, triste: -4, pesado: -5 }, "Justo. A vida já faz isso de graça.", "conforto"),
    op("Personagem raso", { pensar: 3, triste: 1, lento: 1 }, "Quer gente de verdade. Complicada, portanto.", "emocao"),
    op("Parecer com tudo que já li", { estranho: 4 }, "Vou até o fundo da estante.", "longe"),
  ] },
  { id: "pagina", texto: "Qual primeira página te convence?", opcoes: [
    op("Um corpo na biblioteca", { misterio: 4 }, "Não na minha, por favor.", "tensao"),
    op("Duas pessoas que se detestam", { amor: 4, riso: 1 }, "Sabemos onde isso termina.", "conforto"),
    op("Uma carta que chegou tarde", { triste: 3, segredos: 1, familia: 1 }, "Ai.", "emocao"),
    op("Uma casa vazia com a luz acesa", { medo: 4 }, "Não entre. Eles sempre entram.", "medo"),
  ] },
];

/** aprofunda a resposta anterior e chega ao assunto */
const APROFUNDAR: Record<Veia, Pergunta[]> = {
  tensao: [{ id: "tensao", texto: "E o que mais te prende numa história?", opcoes: [
    op("Descobrir quem foi", { misterio: 5 }, "Desconfie do mais educado."),
    op("Não saber em quem confiar", { segredos: 5, misterio: 2 }, "Nem em quem está narrando."),
    op("Passar medo", { medo: 6, pesado: 1 }, "Depois não peça para dormir aqui."),
    op("Uma ideia de explodir a cabeça", { futuro: 10, rapido: 2 }, "Ficção científica, das que correm."),
  ] }, { id: "perigo", texto: "Onde você quer que o perigo esteja?", opcoes: [
    so(op("Dentro do casamento", { segredos: 5, amor: 2, misterio: 2 }, "É sempre o marido. Quase sempre."), "Garota exemplar", "A paciente silenciosa", "A garota no trem", "Nunca minta"),
    so(op("Num lugar sem saída", { misterio: 5, classico: 1 }, "Ilha, trem ou neve?"), "E não sobrou nenhum", "Assassinato no Expresso do Oriente", "Nunca minta"),
    op("Numa investigação, com pistas", { misterio: 7 }, "Anote os horários de todo mundo."),
    op("Na cabeça de quem narra", { segredos: 4, estranho: 3, pensar: 1 }, "Confie desconfiando."),
  ] }],
  conforto: [{ id: "conforto", texto: "E o que te acolhe num livro?", opcoes: [
    op("Um romance que dá certo", { amor: 10, riso: 2, triste: -5 }, "Eles vão se odiar por cem páginas antes."),
    op("Amizades improváveis", { amizade: 6, conforto: 2 }, "Como a nossa."),
    op("Livrarias, cafés e vida calma", { livros: 3, comida: 3, conforto: 3, lento: 2 }, "Meu gênero. Literalmente."),
    op("Personagens que me façam rir", { riso: 6 }, "Tenho alguns ranzinzas ótimos."),
  ] }, { id: "companhia", texto: "Com quem você quer passar essas páginas?", opcoes: [
    op("Um casal que demora a se entender", { amor: 10, riso: 1, triste: -5 }, "Duzentas páginas para uma conversa de cinco minutos."),
    op("Gente mais velha e cheia de opinião", { riso: 5, amizade: 3 }, "Os melhores personagens passaram dos setenta."),
    op("Alguém recomeçando a vida", { conforto: 6 }, "Recomeços pedem café."),
    op("Criaturas mágicas e gentis", { magia: 7, conforto: 3 }, "Agradeço a parte que me toca."),
  ] }],
  emocao: [{ id: "emocao", texto: "E que história costuma te pegar?", opcoes: [
    op("Família e o que ela esconde", { familia: 5, segredos: 1 }, "Toda família dá um livro. Algumas, três volumes."),
    op("Um amor na hora errada", { amor: 5, triste: 2 }, "Separe os lenços."),
    op("Alguém que existiu de verdade", { real: 10 }, "Memórias e relatos. Boa."),
    op("Gente comum, dias comuns", { lento: 5, pensar: 2 }, "Os que parecem quietos são os piores."),
  ] }, { id: "tema", texto: "Que tema mexe com você?", opcoes: [
    op("Perda e saudade", { triste: 6, pesado: 1 }, "Vamos devagar, então."),
    op("Amizades que atravessam a vida", { amizade: 8, triste: 1 }, "E as que não atravessam."),
    op("Injustiça", { pensar: 4, africa: 2, brasil: 2, familia: 1 }, "Você vai fechar o livro com raiva. Da boa."),
    op("A passagem do tempo", { lento: 4, pensar: 2, triste: 2 }, "Tenho sete vidas e ainda acho pouco."),
  ] }],
  longe: [{ id: "longe", texto: "E que mundo você quer visitar?", opcoes: [
    op("Reinos, magia e mapa na primeira página", { magia: 5, aventura: 4 }, "Decore os nomes. São muitos."),
    op("O futuro, de preferência dando errado", { futuro: 10 }, "Está cada vez mais difícil chamar de ficção."),
    op("O nosso, com algo mágico no meio", { magia: 5, latina: 3, aventura: -3 }, "Ninguém estranha nada. É a melhor parte."),
    op("Outra cultura, sem magia nenhuma", { asia: 4, africa: 5, magia: -6, futuro: -5 }, "Viajar sem tirar a pata do lugar."),
  ] }, { id: "mundo", texto: "O que te faz mergulhar num outro mundo?", opcoes: [
    op("Um sistema de magia bem pensado", { magia: 8, aventura: 2 }, "Com regras. Magia sem regra é bagunça."),
    op("Política e traições", { segredos: 4, magia: 4, futuro: 2, aventura: 2 }, "Não se apegue a ninguém do conselho."),
    op("Ciência levada a sério", { futuro: 10 }, "Vou fingir que entendi as contas."),
    op("Um lugar muito estranho", { estranho: 6, magia: 4 }, "Meu tipo de lugar."),
  ] }],
  medo: [{ id: "medo", texto: "E que tipo de medo?", opcoes: [
    op("Casa antiga com barulhos", { medo: 4, classico: 3 }, "Eu conheço todos esses barulhos."),
    so(op("Gente, que é pior que fantasma", { misterio: 5, segredos: 4, medo: -2 }, "Concordo. Fantasma não mexe na minha comida."), "O silêncio dos inocentes", "O perfume", "Precisamos falar sobre o Kevin"),
    so(op("Monstro mesmo, sem metáfora", { medo: 7, misterio: -6, pesado: 1 }, "Temos. Alguns do tamanho de um tijolo."), "It: A coisa", "Drácula"),
    op("Um incômodo difícil de explicar", { estranho: 5, medo: 2 }, "Você vai terminar e reler a última página."),
  ] }, { id: "susto", texto: "O que te assusta de verdade?", opcoes: [
    op("Não saber se é real", { medo: 4, segredos: 3, estranho: 2 }, "Nem no fim você vai ter certeza."),
    so(op("O isolamento", { medo: 6 }, "Longe de tudo, sem sinal."), "O iluminado", "A assombração da casa da colina", "Nunca minta"),
    op("O que as pessoas escondem", { segredos: 5, misterio: 4 }, "Todo porão conta alguma coisa."),
    so(op("O sobrenatural", { medo: 7, misterio: -6, pesado: 1 }, "Eu vejo coisas no canto da sala o tempo todo."), "It: A coisa", "Drácula", "O iluminado", "A volta do parafuso"),
  ] }],
};

const EPOCA: Pergunta = { id: "epoca", texto: "Clássico ou recente?", opcoes: [
  op("Clássico", { classico: 5 }, "Não chegaram até aqui por acaso."),
  op("Recente", { classico: -5 }, "Com celular e tudo."),
  op("Tanto faz", {}, "O livro decide, então."),
] };

/** o jeito do livro */
const ESTILO: Pergunta = { id: "estilo", texto: "Como você prefere que contem a história?", opcoes: [
  op("Direto ao ponto", { rapido: 4, lento: -3 }, "Sem três páginas de paisagem."),
  op("Com frases para sublinhar", { lento: 2, pensar: 3 }, "Lápis. Caneta, nunca."),
  op("Com humor, mesmo na desgraça", { riso: 5 }, "O único jeito civilizado."),
  op("De um jeito que nunca vi", { estranho: 5 }, "Esses não ficam na vitrine."),
] };
const ORIGEM: Pergunta = { id: "origem", texto: "De onde você quer que ele venha?", opcoes: [
  op("Daqui, um autor brasileiro", { brasil: 7 }, "Boa. E sem perder nada na tradução."),
  op("Do Japão, da Coreia ou da China", { asia: 7 }, "Dizem muito falando pouco."),
  op("De outro século, um clássico", { classico: 5 }, "Não chegaram até aqui por acaso."),
  op("De agora, algo recente", { classico: -5 }, "Com celular e tudo."),
] };
const EVITAR: Pergunta = { id: "evitar", texto: "E o que você não quer de jeito nenhum?", opcoes: [
  op("Tema pesado", { pesado: -5, triste: -3 }, "Esses ficam na prateleira de cima hoje."),
  op("Romance no meio", { amor: -6 }, "Ninguém vai se beijar na chuva."),
  op("Linguagem difícil", { classico: -4, estranho: -4, lento: -2 }, "Nada que exija dicionário no colo."),
  op("Pode vir qualquer coisa", {}, "Coragem. Gosto."),
] };

const QUEM: Pergunta = { id: "quem", texto: "Quem você quer acompanhar?", opcoes: [
  op("Uma mulher difícil", { segredos: 1, pensar: 1 }, "Difícil é elogio."),
  op("Uma dupla improvável", { amizade: 3, riso: 1 }, "Sempre funciona."),
  op("Várias pessoas, várias vozes", { familia: 2, amizade: 2, longo: 1 }, "Faça uma lista de nomes."),
  op("Alguém nada parecido comigo", { asia: 1, africa: 1, estranho: 1 }, "É para isso que serve ler."),
] };
const FAMA: Pergunta = { id: "fama", texto: "Famoso ou escondido?", opcoes: [
  op("Um que todo mundo comenta", { rapido: 1 }, "Para finalmente participar da conversa."),
  op("Um que quase ninguém conhece", { estranho: 1 }, "Você vai ficar insuportável recomendando."),
  op("Um premiado", { pensar: 1 }, "Às vezes o júri acerta."),
  op("Tanto faz", {}, "Melhor assim."),
] };

const TAMANHO: Pergunta = { id: "tamanho", texto: "Que tamanho você encara agora?", opcoes: [
  op("Curto, para terminar logo", { curto: 5 }, "Fininhos. Cabem na bolsa."),
  op("Normal", { curto: -1, longo: -3 }, "Nem panfleto, nem tijolo."),
  op("Quanto maior, melhor", { longo: 5 }, "Pesados. Ótimos para deitar em cima."),
  op("Tanto faz", {}, "O livro decide, então."),
] };

/** sorteia preferindo o que não apareceu nas últimas visitas */
function sortear(ps: readonly Pergunta[], recentes: readonly string[], n = 1): Pergunta[] {
  return ps
    .map((p) => ({ p, k: recentes.lastIndexOf(p.id) + Math.random() * 1.5 }))
    .sort((x, y) => x.k - y.k)
    .slice(0, n)
    .map((x) => x.p);
}

const aprofundar = (veia: Veia, recentes: readonly string[]): Pergunta => ({ ...sortear(APROFUNDAR[veia], recentes)[0], define: true });
const pratica = (recentes: readonly string[]) => sortear([TAMANHO, EPOCA], recentes)[0];

export const novoRoteiro = (): Pergunta[] => {
  const genero: Pergunta = { id: "genero", define: true, texto: CHAMADAS[Math.floor(Math.random() * CHAMADAS.length)], opcoes: GENEROS };
  return [genero, APROFUNDAR.conforto[0], TAMANHO, ESTILO];
};

/** gênero, tipo, uma pergunta prática e uma de gosto. Sem gênero: efeito, assunto e a prática. */
export function seguir(roteiro: Pergunta[], passo: number, o: Opcao, recentes: readonly string[] = []): Pergunta[] {
  if (passo === 0) {
    if (!o.genero) return [roteiro[0], sortear(ABERTURAS, recentes)[0], APROFUNDAR.conforto[0], pratica(recentes)];
    const tipo = o.genero === "medo" ? aprofundar("medo", recentes) : o.genero === "leve" ? aprofundar("conforto", recentes) : sortear(TIPOS[o.genero], recentes)[0];
    return [roteiro[0], tipo, pratica(recentes), sortear([ESTILO, QUEM, FAMA, o.genero === "drama" ? ORIGEM : EVITAR], recentes)[0]];
  }
  if (passo === 1 && o.veia) return [roteiro[0], roteiro[1], aprofundar(o.veia, recentes), roteiro[3]];
  return roteiro;
}

/** não oferece recusar aquilo que a pessoa acabou de pedir */
export function semContradicao(p: Pergunta, pedido: Pesos): Pergunta {
  const opcoes = p.opcoes.filter((o) => !(Object.entries(o.pesos) as [Tag, number][]).some(([t, v]) => v <= -3 && (pedido[t] ?? 0) >= 4));
  return opcoes.length > 1 ? { ...p, opcoes } : p;
}

export function somar(escolhas: readonly Escolha[]): Pesos {
  const total: Pesos = {};
  for (const e of escolhas) for (const [t, v] of Object.entries(e.pesos) as [Tag, number][]) total[t] = (total[t] ?? 0) + v;
  return total;
}

/** Ordena o acervo pelo gosto. Temas pesados só entram na frente quando foram pedidos. */
export function ordenar(pesos: Pesos, excluir: ReadonlySet<string> = new Set()): Obra[] {
  const tamanho = (pesos.curto ?? 0) >= 5 ? "curto" : (pesos.longo ?? 0) >= 5 ? "longo" : null;
  return ACERVO.filter((l) => !excluir.has(chaveTitulo(l.titulo)))
    .map((l) => {
      let p = l.tags.reduce((s, t) => s + (t === "pesado" ? 0 : (pesos[t] ?? 0)), 0) / l.tags.length ** 0.25;
      if (l.tags.includes("pesado")) p += (pesos.pesado ?? 0) > 0 ? 1 : (pesos.pesado ?? 0) - 3;
      if (tamanho && !l.tags.includes(tamanho)) p -= 3.5;
      return { l, p: p + Math.random() * 0.9 };
    })
    .sort((a, b) => b.p - a.p)
    .map((x) => x.l);
}

/** o assunto que não pode faltar: o gênero escolhido ou, sem ele, a resposta que definiu o assunto */
export function focoDe(escolhas: readonly Escolha[]): Tag | undefined {
  const maior = (e?: Escolha) => (Object.entries(e?.pesos ?? {}) as [Tag, number][]).sort((x, y) => y[1] - x[1])[0];
  const definem = escolhas.filter((e) => e.define);
  const genero = maior(definem[0]);
  if (genero?.[1] >= 8) return genero[0];
  const assunto = maior(definem.at(-1) ?? escolhas[0]);
  return assunto?.[1] >= 3 ? assunto[0] : undefined;
}

/**
 * Até três livros, um por autor. Com foco, só entra o que atende de verdade (assunto principal,
 * tamanho pedido e nada do que foi recusado): melhor trazer menos do que forçar.
 */
export function tresLivros(pesos: Pesos, excluir: ReadonlySet<string>, autor?: string, foco?: Tag, titulos?: readonly string[]): Obra[] {
  const ordem = ordenar(pesos, excluir).filter(
    (l) =>
      (!foco && !titulos) ||
      ((titulos ? titulos.includes(l.titulo) : l.tags.slice(0, 3).includes(foco as Tag)) &&
        !l.tags.some((t) => (pesos[t] ?? 0) <= -3) &&
        ((pesos.curto ?? 0) < 5 || l.tags.includes("curto")) &&
        ((pesos.longo ?? 0) < 5 || l.tags.includes("longo"))),
  );
  // citou um autor: até dois livros dele vêm primeiro
  const dele = autor ? ordem.filter((l) => l.autor === autor).slice(0, 2) : [];
  const autores = new Set(dele.map((l) => l.autor));
  return [...dele, ...ordem.filter((l) => !autores.has(l.autor) && !!autores.add(l.autor))].slice(0, 3);
}

/* ───────── leitura do texto livre sem IA ───────── */

const PALAVRAS: [RegExp, Tag][] = [
  [/acolhed|confort|quentinh|leve|aconcheg|cozy|fofo|ressaca|tranquil/, "conforto"],
  [/engracad|humor|rir|comedia|divertid/, "riso"],
  [/amor|romance|romantic|casal|paix/, "amor"],
  [/misterio|suspense|policial|crime|detetive|thriller|investiga|assassin/, "misterio"],
  [/medo|terror|horror|assustador|fantasma|sombri/, "medo"],
  [/fantasia|magi[ca]|dragao|dragoes|bruxa|fada|feitic/, "magia"],
  [/ficcao cientifica|sci fi|futuro|espaco|robo|distopi|alien/, "futuro"],
  [/familia|irma|irmao|pais|filh/, "familia"],
  [/triste|chorar|chorei|emocion|melancol|luto/, "triste"],
  [/estranh|diferente|esquisit|bizarr|experimental/, "estranho"],
  [/pensar|reflex|filosof|profund/, "pensar"],
  [/aventura|viagem|epic/, "aventura"],
  [/real|reais|biografia|memorias|nao ficcao/, "real"],
  [/poesia|poema|verso/, "poesia"],
  [/segredo|mentira|reviravolta|plot/, "segredos"],
  [/livraria|biblioteca|sobre livros/, "livros"],
  [/comida|cozinha|receita|cafe/, "comida"],
  [/amizade|amig/, "amizade"],
  [/brasil|nacional/, "brasil"],
  [/japon|japao|corean|coreia|chines|asiatic/, "asia"],
  [/african|africa/, "africa"],
  [/latino|mexican|argentin|colombian|chilen/, "latina"],
  [/classic/, "classico"],
  [/curt|fino|fininho|rapidinho/, "curto"],
  [/long|grande|calhamaco/, "longo"],
  [/rapid|viciante|devorar|ritmo/, "rapido"],
  [/lent|calm|contemplativ|devagar/, "lento"],
];

export type Leitura = { pesos: Pesos; mencionados: string[]; autor?: string };

/** Via rápida para pedidos simples, sem supor restrições que o acervo não conhece.
 * Ex.: "quero um livro acolhedor e curto". Frases específicas, números e referências
 * continuam na busca contextual. Todas as marcas positivas e negativas são obrigatórias. */
export function livrosDoPedidoSimples(frase: string, excluir: ReadonlySet<string>): Obra[] {
  const t = chaveTitulo(frase);
  const leitura = lerPedido(frase);
  if (!leitura || leitura.autor || leitura.mencionados.length) return [];
  const palavras = t.split(/\s+/).filter(Boolean);
  const neutras = /^(quero|queria|gostaria|de|do|da|dos|das|um|uma|uns|umas|o|a|os|as|algum|alguma|algo|livro|livros|historia|historias|leitura|leituras|para|pra|ler|me|indica|indique|recomenda|recomende|e|com|sem|nada|mais|menos|nao|gosto|que|seja|sejam|bem|muito|por|favor|to|estou|procurando)$/;
  // Não interpreta "até 200 páginas" nem outros detalhes como se fossem apenas tags.
  const conhecido = (palavra: string) => PALAVRAS.some(([re]) => new RegExp("^(?:" + re.source + ")").test(palavra));
  if (palavras.some(p => !neutras.test(p) && !conhecido(p))) return [];
  const requisitos = Object.entries(leitura.pesos) as [Tag, number][];
  if (!requisitos.some(([, peso]) => peso > 0)) return [];
  const autores = new Set<string>();
  return ordenar(leitura.pesos, excluir).filter(obra =>
    requisitos.every(([tag, peso]) => peso > 0 ? obra.tags.includes(tag) : !obra.tags.includes(tag)) &&
    (!obra.tags.includes("pesado") || (leitura.pesos.pesado ?? 0) > 0) &&
    !autores.has(obra.autor) && !!autores.add(obra.autor)
  ).slice(0, 3);
}
/** lê um pedido escrito: palavras-chave, "sem…" e livros ou autores citados */
export function lerPedido(frase: string): Leitura | null {
  const t = ` ${chaveTitulo(frase)} `;
  const pesos: Pesos = {};
  const mencionados: string[] = [];
  let autor: string | undefined;
  for (const l of ACERVO) {
    const titulo = chaveTitulo(l.titulo);
    const citouAutor = t.includes(` ${chaveTitulo(l.autor)} `);
    const citouTitulo = t.includes(titulo.length > 5 ? ` ${titulo} ` : ` com ${titulo} `);
    if (!citouTitulo && !citouAutor) continue;
    if (citouTitulo) mencionados.push(titulo);
    if (citouAutor) autor = l.autor;
    // as duas primeiras marcas de cada obra são as que mais a definem
    l.tags.forEach((tag, i) => { if (tag !== "curto" && tag !== "longo") pesos[tag] = (pesos[tag] ?? 0) + (i < 2 ? 4 : 1); });
  }
  if (!mencionados.length && !autor)
    for (const pedaco of t.split(/(?<! nao) (?=sem |nada de |nao quero |nao gosto |menos |mas |quero |com )/)) {
      const nega = /^\s*(sem|nada de|nao quero|nao gosto|menos) /.test(pedaco);
      for (const [re, tag] of PALAVRAS) if (new RegExp(` (${re.source})`).test(` ${pedaco.trim()} `)) pesos[tag] = nega ? -6 : tag === "curto" || tag === "longo" ? 5 : 4;
    }
  return Object.keys(pesos).length ? { pesos, mencionados, autor } : null;
}

/**
 * O livreiro atende adultos: nada de livro infantil nem adaptação escolar.
 * "Juvenile" é a classificação infantil do Google Books; jovem adulto vem como "Young Adult" e continua valendo.
 */
export const infantil = (l: { titulo: string; subtitulo?: string; categorias?: string[]; sinopse?: string }) =>
  (l.categorias ?? []).some((c) => /juvenile|children|infantil|infanto|picture book|criança/i.test(c)) ||
  /\b(para crianças|para colorir|infantil|infantojuvenil|livro ilustrado|turma da m[ôo]nica|adaptação|em quadrinhos)\b/i.test(`${l.titulo} ${l.subtitulo ?? ""}`) ||
  /\b(literatura infantil|livro infantil|pequenos leitores|leitores iniciantes|a partir de [3-9] anos|crianças de \d)/i.test(l.sinopse ?? "");
