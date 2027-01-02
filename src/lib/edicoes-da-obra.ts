import { chaveTitulo } from "@/lib/chave-titulo";

/**
 * O mesmo livro em edições diferentes: muda a capa, as páginas ou alguma palavra no título.
 * Volumes de uma série, quadrinhos e capítulos extras continuam separados.
 */
export type Edicao = { id: string; titulo: string; autor?: string };

const DA_EDICAO = String.raw`(?:nova\s+|\d+\s*[ªa]\s+)?edi[cç][aã]o(?!\s+em\s+quadrinhos)|capa\s+(?:dura|comum)|(?:portuguese|brazilian)\s+edition|livro\s+velho|vencedora?\s|cl[aá]ssicos\s+da`;
const ENTRE_PARENTESES = new RegExp(String.raw`\s*[([](?:[^)\]]*\b)?(?:${DA_EDICAO})[^)\]]*[)\]]?`, "giu");
const DEPOIS_DO_TRACO = new RegExp(String.raw`\s*(?:\s[-–—]\s*|[:,]\s*)(?:${DA_EDICAO}).*$`, "iu");

/** nomes que são de uma série inteira: sozinhos, não dizem qual livro é */
const SERIES = new Set(["maze runner", "after", "heartstopper", "percy jackson", "trono de vidro", "harry potter", "jogo vorazes", "divergente", "star war", "sandman"]);

const radical = (t: string) => chaveTitulo(t).split(" ").map((p) => (p.length > 1 ? p.replace(/s$/, "") : p)).join(" ");

/** o título sem o que é só da edição e sem o nome de quem escreveu, quando veio grudado no fim */
function partes(l: Edicao) {
  const limpo = l.titulo.replace(ENTRE_PARENTESES, "").replace(DEPOIS_DO_TRACO, "").trim() || l.titulo;
  const autor = radical(l.autor ?? "");
  const semAutor = (r: string) => (autor && r.endsWith(` ${autor}`) ? r.slice(0, -autor.length - 1) : r);
  // o subtítulo começa nos dois-pontos, no travessão, no parêntese ou no volume
  const corte = limpo.search(/:|\s[-–—]\s*|\s*[([]|,?\s+vol(?:ume)?\b/iu);
  return { inteiro: semAutor(radical(limpo)), /** só os dois-pontos: depois de um travessão costuma vir o nome de outro livro */
    doisPontos: limpo[corte] === ":", nome: corte > 0 ? semAutor(radical(limpo.slice(0, corte))) : "", resto: corte > 0 ? semAutor(radical(limpo.slice(corte))) : "" };
}

/** "10 minutos e 38 segundos" é "10 minutos e 38 segundos neste mundo estranho" com o título cortado */
function cortado(curto: ReturnType<typeof partes>, longo: ReturnType<typeof partes>) {
  if (curto.nome || longo.nome || curto.inteiro.split(" ").length < 4) return false;
  return longo.inteiro.startsWith(`${curto.inteiro} `) && !/^\d/.test(longo.inteiro.slice(curto.inteiro.length + 1));
}

/** entre os livros da mesma autoria, os que são este; o próprio livro vem sempre */
export function edicoesDaObra<T extends Edicao>(livro: T, daAutoria: T[]): T[] {
  const autor = chaveTitulo(livro.autor ?? "");
  const mesmos = autor && !autor.startsWith("autoria") ? daAutoria.filter((x) => x.titulo && chaveTitulo(x.autor ?? "") === autor) : [];
  const meu = partes(livro);
  const todos = [livro, ...mesmos].map((x) => ({ x, p: partes(x) }));
  // um nome com mais de um subtítulo é uma série: aí o subtítulo diz qual livro é
  const restos = new Map<string, Set<string>>();
  for (const { p } of todos) if (p.nome && p.resto) restos.set(p.nome, (restos.get(p.nome) ?? new Set()).add(p.resto));
  const subtitulo = (a: typeof meu, b: typeof meu) => !a.nome && b.doisPontos && b.nome === a.inteiro && !SERIES.has(a.inteiro) && restos.get(b.nome)?.size === 1 && !/\d|\b(?:vol|volume|hq|quadrinho|romance grafico|capitulo|parte|livro)\b/.test(b.resto);
  const achados = todos.filter(({ x, p }) => x.id === livro.id || (!!meu.inteiro && (p.inteiro === meu.inteiro || subtitulo(meu, p) || subtitulo(p, meu) || cortado(meu, p) || cortado(p, meu)))).map(({ x }) => x);
  const vistos = new Set<string>();
  return achados.filter((x) => { const k = `${x.id}|${chaveTitulo(x.titulo)}`; if (vistos.has(k)) return false; vistos.add(k); return true; });
}
