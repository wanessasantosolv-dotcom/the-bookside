import { CARTAS, CATALOGO, pontuar, type CartaId } from "@/lib/entrelinhas";

/*
 * O que o resultado de nas entrelinhas diz de cada carta, além da descrição:
 * a frase com os grifos ([[assim]]), a ficha de leitor, a dupla e a oposta e
 * o desafio. Os textos seguem a voz do app.
 */
export const GRIFO: Record<CartaId, string> = {
  D: "Há [[mundos que só existem porque alguém ousou imaginá-los]]. Você os encontra entre páginas e permanece neles mesmo depois de fechar o livro. [[Sua imaginação é feita de portas que nunca se fecham.]] Entre madrugadas, margens rabiscadas e geografias impossíveis, você prefere a [[magia que guarda seus próprios mistérios]]. Para você, ler é descobrir que [[a realidade é apenas uma das versões possíveis da existência]].",
  X: "Você aprendeu a escutar aquilo que as histórias silenciam. Um gesto, uma palavra esquecida, uma ausência aparentemente inocente: [[tudo pode ser o princípio de uma revelação]]. [[Seus olhos leem o que a tinta não escreveu.]] Entre narradores duvidosos e verdades fragmentadas, você percorre os labirintos da narrativa com a inquietação de quem sabe que [[nenhuma coincidência é inteiramente casual]]. Seu maior prazer é o instante em que [[o invisível finalmente ganha contorno]].",
  R: "Você carrega [[saudades de pessoas que nunca existiram]] e lembranças de momentos que nunca viveu. Há palavras que encontra nos livros e reconhece como se sempre tivessem sido suas. [[Você transforma histórias alheias em sentimentos próprios.]] Entre amores interrompidos, despedidas e pequenos gestos de ternura, descobre [[novas maneiras de compreender o coração humano]]. Para você, uma história verdadeiramente bonita nunca termina sem deixar [[alguma coisa pulsando por dentro]].",
  S: "Você não procura nos livros a tranquilidade das certezas, mas [[a beleza de descobrir]] que o mundo é mais complexo do que parecia. Suas margens guardam [[perguntas, inquietações e pequenas revoluções]]. [[Cada leitura é uma fronteira que se desfaz.]] Entre ideias que desafiam o presente e futuros que interrogam a humanidade, você constrói seu próprio entendimento das coisas. As melhores histórias são aquelas que [[continuam pensando dentro de você]] muito depois da última página.",
  W: "Sua estante guarda lugares onde seus pés talvez nunca pisem, mas que, de alguma maneira, [[já fazem parte de você]]. Você coleciona paisagens, costumes, palavras estrangeiras e formas diferentes de existir. [[Seu pertencimento não cabe em um único mapa.]] Gosta das histórias que carregam a alma de um lugar, aquelas em que [[a terra, a língua e a memória também são personagens]]. Ler, para você, é partir sem abandonar nada e retornar trazendo [[um mundo maior dentro de si]].",
  N: "Quando o mundo adormece, as histórias parecem falar uma língua que só você compreende. Você encontra [[beleza no estranho, conforto no silêncio]] e companhia naquilo que permanece inexplicado. [[Existe poesia nas coisas que escolhem não se revelar.]] Entre narrativas breves, finais suspensos e personagens que habitam as sombras, você [[acolhe as ambiguidades sem exigir respostas]]. Afinal, algumas histórias são como a noite: [[não precisam terminar para fazer sentido]].",
  C: "Entre as páginas dos seus livros repousam [[pequenos vestígios de quem você já foi]]: uma flor seca, um bilhete, uma frase sublinhada em outro tempo. Você não guarda apenas histórias, [[guarda as versões de si que as descobriram]]. [[Sua estante é uma delicada coleção de tempos vividos.]] Reencontrar um livro querido é conversar com alguém que você foi e que, de alguma maneira, ainda existe. Para você, reler é provar que [[nem tudo precisa passar]].",
  E: "Há uma inquietação em você que nenhuma realidade consegue conter por inteiro. Quando encontra uma boa história, [[atravessa suas páginas como quem cruza um portal]] e esquece, por algumas horas, o próprio mundo. [[Você nasceu para experimentar outras formas de existir.]] Entre universos distantes, futuros improváveis e jornadas que se estendem por volumes inteiros, encontra [[a liberdade de ser muitas pessoas sem deixar de ser você]]. E, a cada retorno, traz consigo [[um fragmento de outra existência]].",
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

/** A dupla exibida no resultado e no compartilhamento usa a mesma regra. */
export function duplaDaCarta(carta: CartaId, respostas?: Record<string, string>): CartaId {
  const pontos = respostas ? pontuar(respostas) : null;
  return CARTAS.filter((x) => x !== carta && x !== OPOSTA[carta]).sort((a, b) => (pontos ? pontos[b] - pontos[a] : 0) || Number(b === PROXIMA[carta]) - Number(a === PROXIMA[carta]))[0];
}

/** Mesma curadoria de três livros no resultado e na imagem. */
export const curadoriaDaCarta = (carta: CartaId, n = 3) => CATALOGO[carta].curadoria.slice(0, n);

/** o desafio da carta: uma pequena missão literária, que vira um desafio de livros até o fim do ano */
export const DESAFIO_DA_CARTA: Record<CartaId, { titulo: string; texto: string; meta: number }> = {
  D: { titulo: "Atlas do impossível", texto: "Atravesse três mundos literários que começam com um mapa.", meta: 3 },
  X: { titulo: "Entre pistas e sombras", texto: "Desvende dois mistérios literários sem espiar suas últimas páginas.", meta: 2 },
  R: { titulo: "Anatomia do sentir", texto: "Leia uma história que alguém lhe recomendou com lágrimas nos olhos.", meta: 1 },
  S: { titulo: "O jardim das perguntas", texto: "Cultive novas perspectivas com a leitura de um ensaio e uma distopia.", meta: 2 },
  W: { titulo: "Meridianos de papel", texto: "Atravesse três países pela literatura de seus autores.", meta: 3 },
  N: { titulo: "Pequenas luas", texto: "Leia três livros com menos de 150 páginas, na quietude de suas próprias noites.", meta: 3 },
  C: { titulo: "Ecos de outrora", texto: "Reencontre um antigo livro favorito e descubra o que mudou entre vocês.", meta: 1 },
  E: { titulo: "Além do último horizonte", texto: "Percorra uma saga literária inteira, da primeira à última página.", meta: 3 },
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
