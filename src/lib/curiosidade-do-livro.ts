import { chaveTitulo } from "@/lib/chave-titulo";

/** frases de bastidor tiradas do artigo do livro na wikipédia (CC BY-SA, sempre com o link) */
export type Achado = { texto: string; link: string };

const API = "https://pt.wikipedia.org/w/api.php?format=json&origin=*&action=query";

// só seções de bastidor: enredo e personagens ficam de fora para não dar spoiler
const SECAO_BOA = /antecedente|contexto|cria[çc][ãa]o|escrita|composi|concep|desenvolvimento|origem|inspira|publica|recep|censura|curiosidade|legado|hist[óo]ria d[ao] (obra|livro)/i;
const SECAO_RUIM = /enredo|sinopse|resumo|trama|personag|final|an[áa]lise/i;
const HISTORIA = [
  /recusad|rejeitad|proibid|censurad|queimad|banid|apreendid/i,
  /inspirad[oa]|inspirou|teve a ideia|ideia (surgiu|veio)|surgiu quando|sonho/i,
  /pseud[ôo]nimo|manuscrito|rascunho/i,
  /t[íi]tulo (original|provis[óo]rio)|originalmente|inicialmente|quase se chamou/i,
  /escreveu .{0,40}em (apenas )?\S+ (dias|semanas|meses)|primeira tiragem|primeira edi[çc][ãa]o .{0,40}exemplares/i,
];
const SOLTA = /^(subitamente|ent[ãa]o|logo |em resposta|em seguida|ainda assim|por isso|publicad[oa] originalmente|el[ea]s?|ess[ea]|isso|este|esta|isto|aquel|al[ée]m|por[ée]m|contudo|entretanto|no entanto|assim|tamb[ée]m|depois dis|seu |sua |o mesmo|a mesma|neste|nesse|nessa|desta|dessa|mas |e |j[áa] )/i;

// depende da frase anterior
const SEM_CONTEXTO = /\b(do|no) mesmo ano\b|\bna mesma\b|\bdesse\b|\bdeste\b/i;
// na abertura do artigo há resumo do enredo: só entra o que fala do livro como objeto
const DO_LIVRO = /publicad|escrit|escreveu|manuscrito|t[íi]tulo|edi[çc][ãa]o|livraria|obra|livro|romance/i;

const simples = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function frasesDeBastidor(artigo: string): string[] {
  const partes = artigo.split(/^(={2,})\s*(.+?)\s*\1\s*$/m);
  const abertura = frases(partes[0] ?? "").filter((f) => DO_LIVRO.test(f));
  const trechos: string[] = [];
  let boa = false;
  for (let i = 1; i + 2 < partes.length; i += 3) {
    const nivel = partes[i].length;
    const nome = partes[i + 1];
    if (SECAO_RUIM.test(nome)) boa = false;
    else if (SECAO_BOA.test(nome)) boa = true;
    else if (nivel === 2) boa = false;
    if (boa) trechos.push(partes[i + 2]);
  }
  return [...abertura, ...frases(trechos.join("\n"))]
    .filter((f) => f.length >= 70 && f.length <= 230 && /[.!?]$/.test(f) && !SOLTA.test(f) && !SEM_CONTEXTO.test(f))
    .map((f) => ({ f, nota: HISTORIA.filter((r) => r.test(f)).length }))
    .filter((x) => x.nota > 0)
    .sort((a, b) => b.nota - a.nota)
    .slice(0, 5)
    .map((x) => x.f);
}

const frases = (texto: string) =>
  texto
    .split("\n")
    .flatMap((p) => p.split(/(?<=[a-zà-ú”")0-9]{3}[.!?])\s+(?=[A-ZÀ-Ú“"])/))
    .map((f) => f.replace(/\[\d+\]/g, "").trim());

const semParenteses = (t: string) => t.replace(/\s*\(.*\)$/, "");

/** confere se o artigo é deste livro: a primeira frase o chama de livro e cita o título, e a abertura cita quem escreveu */
export function ehDoLivro(pagina: string, artigo: string, titulo: string, autor: string): boolean {
  const sobrenome = simples(autor).split(/\s+/).filter(Boolean).pop() ?? "";
  if (sobrenome.length < 3 || sobrenome === "desconhecida") return false;
  const primeira = artigo.slice(0, 300);
  const mesmoTitulo = chaveTitulo(semParenteses(pagina)) === chaveTitulo(titulo);
  // artigos com o nome original ("The Hunger Games") citam o título em português logo no começo
  const citaTitulo = ` ${chaveTitulo(primeira)} `.includes(` ${chaveTitulo(titulo)} `);
  return (
    (mesmoTitulo || citaTitulo) &&
    /(\sé|\sfoi)\s+(um|uma|o|a)\s+([^\s.]+\s+){0,3}(livro|romance|novela|obra|conto)/i.test(primeira) &&
    simples(artigo.slice(0, 900)).includes(sobrenome)
  );
}

async function pedir(parametros: string) {
  const resposta = await fetch(`${API}&${parametros}`, { signal: AbortSignal.timeout(8000) });
  if (!resposta.ok) throw new Error(`wikipédia ${resposta.status}`);
  return resposta.json();
}

export async function procurarNaWikipedia(titulo: string, autor: string): Promise<Achado[]> {
  const busca = await pedir(`list=search&srlimit=5&srsearch=${encodeURIComponent(`${titulo} ${autor}`)}`);
  const paginas: string[] = (busca.query?.search ?? []).map((r: { title: string }) => r.title);
  // artigo com o mesmo nome primeiro; no máximo 4 leituras
  const mesma = (p: string) => chaveTitulo(semParenteses(p)) === chaveTitulo(titulo);
  for (const pagina of [...paginas.filter(mesma), ...paginas.filter((p) => !mesma(p))].slice(0, 4)) {
    const dados = await pedir(`prop=extracts&explaintext=1&redirects=1&titles=${encodeURIComponent(pagina)}`);
    const artigo: string = (Object.values(dados.query?.pages ?? {})[0] as { extract?: string })?.extract ?? "";
    if (!ehDoLivro(pagina, artigo, titulo, autor)) continue;
    const link = `https://pt.wikipedia.org/wiki/${encodeURIComponent(pagina.replace(/ /g, "_"))}`;
    return frasesDeBastidor(artigo).map((texto) => ({ texto, link }));
  }
  return [];
}

/** guarda achados por 7 dias; resultados vazios só por 24h */
export async function curiosidadesDoLivro(titulo: string, autor: string): Promise<Achado[]> {
  const chave = `bookside:curiosidade:wiki:v2:${JSON.stringify([chaveTitulo(titulo), chaveTitulo(autor)])}`;
  try {
    const salvo = JSON.parse(localStorage.getItem(chave) ?? "null");
    if (salvo && Array.isArray(salvo.itens) && Date.now() - salvo.em < (salvo.itens.length ? 7 : 1) * 86_400_000) return salvo.itens;
  } catch { /* sem armazenamento, busca de novo */ }
  let itens: Achado[];
  try {
    itens = await procurarNaWikipedia(titulo, autor);
  } catch {
    return []; // sem rede: não guarda o vazio
  }
  try {
    localStorage.setItem(chave, JSON.stringify({ em: Date.now(), itens }));
  } catch { /* cheio ou bloqueado */ }
  return itens;
}
