/*
 * As ilustrações das perguntas (public/nas-entrelinhas/v3).
 * A chave é o nome da imagem da alternativa (no JSON), "q04-…" para o envelope
 * e o id da pergunta para o desenho do cabeçalho das perguntas só de texto.
 * Trocou algum desenho? Suba a pasta para v4, porque o app guarda as imagens no aparelho.
 */
export const arteDaCena = (chave: string) => `/nas-entrelinhas/v3/${chave}.webp`;

/** o envelope (q04): uma cena por alternativa, na ordem do JSON */
export const CENAS_ENVELOPE = ["q04-foto", "q04-notas", "q04-carta", "q04-chave"];
/** as perguntas só de texto que têm desenho no cabeçalho */
export const CABECALHOS = new Set(["q01", "q02", "q05", "q07", "q09", "q10"]);
