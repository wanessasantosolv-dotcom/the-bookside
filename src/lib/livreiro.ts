/** O cérebro do livreiro: perguntas, leitura do pedido e escolha dos livros. Tudo local e instantâneo. */
import { ACERVO, TAGS, type Obra, type Tag } from "@/lib/livreiro-acervo";
import { chaveTitulo } from "@/lib/chave-titulo";

export type Pesos = Partial<Record<Tag, number>>;
export type Opcao = { texto: string; pesos: Pesos; reacao: string };
export type Pergunta = { id: string; texto: string; opcoes: Opcao[] };
export type Escolha = { rotulo: string; pesos: Pesos };

const op = (texto: string, pesos: Pesos, reacao: string): Opcao => ({ texto, pesos, reacao });

/** abrem a conversa: dizem o clima da leitura */
export const ABERTURAS: Pergunta[] = [
  { id: "sono", texto: "Posso estragar sua noite de sono?", opcoes: [
    op("Pode, quero virar a madrugada", { rapido: 3, misterio: 2, aventura: 1 }, "Ótimo. Eu também não durmo à noite."),
    op("Só se for de tanto chorar", { triste: 3, familia: 1, amor: 1, pesado: 1 }, "Deixo a manta separada."),
    op("Só se for de medo", { medo: 4, misterio: 1, pesado: 1 }, "Depois não venha dormir na minha poltrona."),
    op("De jeito nenhum", { conforto: 4, riso: 1, lento: 1 }, "Sensato. Dezesseis horas por dia, é o que eu recomendo."),
  ] },
  { id: "luz", texto: "Domingo, chuva e acabou a luz. O que você faz?", opcoes: [
    op("Vela e história de fantasma", { medo: 3, segredos: 1, classico: 1 }, "Eu faço os barulhos."),
    op("Cobertor e silêncio", { conforto: 3, lento: 2 }, "Deixe espaço nos pés."),
    op("Ligo para alguém e fofoco", { segredos: 3, familia: 2, riso: 1 }, "Conte tudo. Eu não falo com ninguém."),
    op("Questiono minha existência", { pensar: 4, estranho: 1 }, "Faço isso toda vez que alguém fecha uma porta."),
  ] },
  { id: "final", texto: "Que tipo de final você perdoa?", opcoes: [
    op("Feliz, sem vergonha nenhuma", { conforto: 3, amor: 2, riso: 1 }, "Anotado: ninguém morre. Ou quase ninguém."),
    op("Triste, mas bonito", { triste: 4, lento: 1 }, "Gente que gosta de sofrer com estilo. Respeito."),
    op("Um que me faça voltar ao começo", { misterio: 3, segredos: 2, estranho: 1 }, "Então não confie em ninguém. Nem no narrador."),
    op("Aberto, eu que lute", { pensar: 3, estranho: 2 }, "Combina com quem não fecha as abas do navegador."),
  ] },
  { id: "desastre", texto: "Escolha um problema para chamar de seu.", opcoes: [
    op("Uma herança muito suspeita", { segredos: 3, misterio: 2, familia: 2 }, "Desconfie do primo. É sempre o primo."),
    op("Dois amores e um só fim de semana", { amor: 4, riso: 1 }, "Cansativo. Mas ótimo de ler."),
    op("Um reino à beira da guerra", { magia: 3, aventura: 3 }, "Vou pegar a escada. Esses ficam no alto."),
    op("Uma crise existencial na terça à tarde", { pensar: 3, triste: 1, lento: 1, curto: 1 }, "Terça é mesmo o pior dia."),
  ] },
];

/** meio da conversa: assunto, lugar e companhia */
export const MEIOS: Pergunta[] = [
  { id: "chave", texto: "Um desconhecido te entrega uma chave. Ela abre o quê?", opcoes: [
    op("Uma livraria que ontem não existia", { livros: 4, magia: 2 }, "Concorrência. Vou fingir que não ouvi."),
    op("O quarto onde ninguém entra", { segredos: 3, medo: 2, misterio: 1 }, "Se ninguém entra, quem está arranhando?"),
    op("Um apartamento do outro lado do mundo", { asia: 3, africa: 1, latina: 1 }, "Veja se tem janela com sol."),
    op("Uma nave estacionada em fila dupla", { futuro: 4, aventura: 1 }, "Dirija você. Eu vou no painel."),
  ] },
  { id: "crime", texto: "Que crime você cometeria comigo?", opcoes: [
    op("Roubar uma torta da janela", { comida: 3, riso: 2, conforto: 2 }, "Eu distraio. Você corre."),
    op("Falsificar um testamento", { segredos: 3, familia: 2, misterio: 1 }, "Deixe a casa para o gato. É mais natural do que parece."),
    op("Fugir com o circo", { magia: 3, aventura: 2, amor: 1 }, "Só não me peça para pular em aro."),
    op("Invadir uma biblioteca de madrugada", { livros: 4, misterio: 2 }, "Tecnicamente, eu já moro em uma."),
  ] },
  { id: "trem", texto: "Trem noturno. Quem senta do seu lado?", opcoes: [
    op("Uma senhora com um segredo", { segredos: 3, misterio: 2, familia: 1 }, "A bolsa dela está pesada demais."),
    op("Alguém lindo, lendo seu livro favorito", { amor: 4, livros: 1 }, "Não estrague falando do final."),
    op("Um homem que diz vir do futuro", { futuro: 4, estranho: 1 }, "Pergunte se lá ainda tem sachê."),
    op("Ninguém, e que alívio", { lento: 3, pensar: 2 }, "Finalmente alguém que me entende."),
  ] },
  { id: "fuga", texto: "Para onde a gente foge hoje?", opcoes: [
    op("Aqui mesmo, no Brasil", { brasil: 6 }, "Boa. Sem passaporte e com café decente."),
    op("Japão, Coreia ou China", { asia: 6 }, "Ouvi dizer que lá gato tem ilha própria."),
    op("Outro século", { classico: 5 }, "Sem internet, mas com cartas ótimas."),
    op("Um lugar que não está no mapa", { magia: 4, estranho: 1, futuro: 1 }, "Meus favoritos. Ninguém pede comprovante de residência."),
  ] },
  { id: "xicara", texto: "O que tem na sua xícara?", opcoes: [
    op("Chá, com biscoito do lado", { conforto: 3, lento: 2, comida: 1 }, "Vou olhar para o biscoito até você ceder."),
    op("Café forte, terceiro do dia", { rapido: 3, misterio: 1, futuro: 1 }, "Está explicado o olho tremendo."),
    op("Vinho. Não julgue", { amor: 2, segredos: 2, triste: 1 }, "Eu julgo por natureza. Mas em silêncio."),
    op("Algo roxo que solta fumaça", { magia: 3, estranho: 3 }, "Eu não beberia. Mas quero ver você beber."),
  ] },
  { id: "jantar", texto: "Jantar de família. Qual é o seu papel?", opcoes: [
    op("Quem solta a bomba na sobremesa", { familia: 3, segredos: 3 }, "Espere o pudim. Sempre espere o pudim."),
    op("Quem faz todo mundo rir", { riso: 4, amizade: 1 }, "Alguém precisa, com essa família."),
    op("Quem observa e tira conclusões", { misterio: 2, pensar: 3 }, "Colega."),
    op("Quem fica com as crianças e os bichos", { conforto: 2, magia: 2, aventura: 1 }, "Guarde um pedaço de peixe. Por amizade."),
  ] },
];

/** fecha a conversa */
export const TAMANHO: Pergunta = { id: "tamanho", texto: "Última: quanto tempo você tem para esse livro?", opcoes: [
  op("Uma tarde", { curto: 5 }, "Fininhos. Cabem até debaixo da pata."),
  op("Um fim de semana", {}, "Dá para ler e ainda cochilar."),
  op("Pode se mudar para cá", { longo: 5 }, "Pesados. Ótimos para deitar em cima."),
  op("Não faço conta", {}, "Nem eu. Sou de humanas. Quer dizer, de felinas."),
] };

const sorteio = <T,>(xs: readonly T[]) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
/** quatro perguntas, diferentes a cada visita */
export const novoRoteiro = (primeira?: string): Pergunta[] => [
  ABERTURAS.find((p) => p.id === primeira) ?? sorteio(ABERTURAS)[0],
  ...sorteio(MEIOS).slice(0, 2),
  TAMANHO,
];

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
      if (tamanho && !l.tags.includes(tamanho)) p -= 4;
      return { l, p: p + Math.random() * 0.9 };
    })
    .sort((a, b) => b.p - a.p)
    .map((x) => x.l);
}

/** três livros, um por autor */
export function tresLivros(pesos: Pesos, excluir: ReadonlySet<string>, autor?: string): Obra[] {
  const ordem = ordenar(pesos, excluir);
  // citou um autor: até dois livros dele vêm primeiro
  const dele = autor ? ordem.filter((l) => l.autor === autor).slice(0, 2) : [];
  const autores = new Set(dele.map((l) => l.autor));
  return [...dele, ...ordem.filter((l) => !autores.has(l.autor) && !!autores.add(l.autor))].slice(0, 3);
}

/** qual resposta da pessoa mais puxou esse livro */
export function puxadoPor(l: Obra, escolhas: readonly Escolha[]): string | null {
  const notas = escolhas.map((e) => ({ r: e.rotulo, n: l.tags.reduce((s, t) => s + (e.pesos[t] ?? 0), 0) })).sort((a, b) => b.n - a.n);
  return notas[0]?.n > 0 ? notas[0].r : null;
}

/** o gosto em palavras, para a pesquisa na internet */
export const descrever = (pesos: Pesos) =>
  (Object.entries(pesos) as [Tag, number][]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t]) => TAGS[t]).join(", ");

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

/** aproveita só o que a IA devolver dentro da lista de marcas */
export function pesosDaIA(quer: unknown, evita: unknown): Pesos {
  const pesos: Pesos = {};
  const validas = (v: unknown) => (Array.isArray(v) ? v : []).filter((x): x is Tag => typeof x === "string" && Object.hasOwn(TAGS, x)).slice(0, 8);
  validas(quer).forEach((t, i) => (pesos[t] = t === "curto" || t === "longo" ? 5 : Math.max(2, 5 - i)));
  for (const t of validas(evita)) pesos[t] = -6;
  return pesos;
}
