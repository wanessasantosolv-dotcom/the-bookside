/** O cérebro do livreiro: perguntas, leitura do pedido e escolha dos livros. Tudo local e instantâneo. */
import { ACERVO, type Obra, type Tag } from "@/lib/livreiro-acervo";
import { chaveTitulo } from "@/lib/chave-titulo";

export type Pesos = Partial<Record<Tag, number>>;
/** para onde a primeira resposta leva a conversa */
export type Veia = "tensao" | "conforto" | "emocao" | "longe" | "medo";
export type Opcao = { texto: string; pesos: Pesos; reacao: string; veia?: Veia };
export type Pergunta = { id: string; texto: string; opcoes: Opcao[] };
export type Escolha = { rotulo: string; pesos: Pesos };

const op = (texto: string, pesos: Pesos, reacao: string, veia?: Veia): Opcao => ({ texto, pesos, reacao, veia });

/**
 * Regra das perguntas: todas falam do livro, e quem lê a resposta já imagina o que vem.
 * A graça fica no jeito de dizer e na reação do gato.
 */

/** 1ª: o efeito que a leitura precisa ter */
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

/** 2ª: aprofunda a resposta anterior */
const APROFUNDAR: Record<Veia, Pergunta[]> = {
  tensao: [{ id: "tensao", texto: "E o que mais te prende numa história?", opcoes: [
    op("Descobrir quem foi", { misterio: 5 }, "Desconfie do mais educado."),
    op("Não saber em quem confiar", { segredos: 5, misterio: 2 }, "Nem em quem está narrando."),
    op("Passar medo", { medo: 6, pesado: 1 }, "Depois não peça para dormir aqui."),
    op("Uma ideia de explodir a cabeça", { futuro: 10, rapido: 2 }, "Ficção científica, das que correm."),
  ] }, { id: "perigo", texto: "Onde você quer que o perigo esteja?", opcoes: [
    op("Dentro do casamento", { segredos: 5, amor: 2, misterio: 2 }, "É sempre o marido. Quase sempre."),
    op("Num lugar sem saída", { misterio: 5, classico: 1 }, "Ilha, trem ou neve?"),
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
    op("Gente, que é pior que fantasma", { misterio: 5, segredos: 4, medo: -2 }, "Concordo. Fantasma não mexe na minha comida."),
    op("Monstro mesmo, sem metáfora", { medo: 7, misterio: -6, pesado: 1 }, "Temos. Alguns do tamanho de um tijolo."),
    op("Um incômodo difícil de explicar", { estranho: 5, medo: 2 }, "Você vai terminar e reler a última página."),
  ] }, { id: "susto", texto: "O que te assusta de verdade?", opcoes: [
    op("Não saber se é real", { medo: 4, segredos: 3, estranho: 2 }, "Nem no fim você vai ter certeza."),
    op("O isolamento", { medo: 6 }, "Longe de tudo, sem sinal."),
    op("O que as pessoas escondem", { segredos: 5, misterio: 4 }, "Todo porão conta alguma coisa."),
    op("O sobrenatural", { medo: 7, misterio: -6, pesado: 1 }, "Eu vejo coisas no canto da sala o tempo todo."),
  ] }],
};

/** 3ª: o jeito do livro */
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

/** o resto da conversa depende da primeira resposta */
export const continuar = (abertura: Pergunta, veia: Veia = "conforto", recentes: readonly string[] = []): Pergunta[] => [
  abertura,
  ...sortear(APROFUNDAR[veia], recentes),
  ...sortear([ESTILO, QUEM, FAMA, TAMANHO, veia === "emocao" ? ORIGEM : EVITAR], recentes, 2),
];
export const novoRoteiro = (primeira?: string, recentes: readonly string[] = []): Pergunta[] =>
  continuar(ABERTURAS.find((p) => p.id === primeira) ?? sortear(ABERTURAS, recentes)[0], undefined, recentes);

/** não oferece recusar aquilo que a pessoa acabou de pedir */
export function semContradicao(p: Pergunta, pedido: Pesos): Pergunta {
  return { ...p, opcoes: p.opcoes.filter((o) => !(Object.entries(o.pesos) as [Tag, number][]).some(([t, v]) => v <= -3 && (pedido[t] ?? 0) >= 4)) };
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

/** o que a pessoa mais quer, segundo a resposta que aprofunda a conversa */
export function focoDe(escolhas: readonly Escolha[]): Tag | undefined {
  const e = escolhas[1] ?? escolhas[0];
  return (Object.entries(e?.pesos ?? {}) as [Tag, number][]).filter(([, v]) => v >= 3).sort((x, y) => y[1] - x[1])[0]?.[0];
}

/**
 * Até três livros, um por autor. Com foco, só entra o que atende de verdade (assunto principal,
 * tamanho pedido e nada do que foi recusado): melhor trazer menos do que forçar.
 */
export function tresLivros(pesos: Pesos, excluir: ReadonlySet<string>, autor?: string, foco?: Tag): Obra[] {
  const ordem = ordenar(pesos, excluir).filter(
    (l) =>
      !foco ||
      (l.tags.slice(0, 3).includes(foco) &&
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
