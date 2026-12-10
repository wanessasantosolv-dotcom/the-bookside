import { chaveTitulo } from "@/lib/chave-titulo";
import { curiosidadesDoLivro, type Achado } from "@/lib/curiosidade-do-livro";

export type Item = { texto: string; livro: string | null; fonte: string; link: string | null };
export type Escolha = Item & { rotulo: string };
type Lido = { titulo: string; autor: string };
type Buscar = (titulo: string, autor: string) => Promise<Achado[]>;

const peso = (t: string) => [...t].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7);

/** "harry potter" vale para todos os volumes da série */
const falaDe = (livro: string, titulo: string) => `${chaveTitulo(titulo)} `.startsWith(`${chaveTitulo(livro)} `);

const daWiki = (achados: Achado[], livro: string): Item[] => achados.map((a) => ({ ...a, livro, fonte: "wikipédia" }));

/** o que há sobre um livro: primeiro o que escrevemos, depois a wikipédia */
async function sobre(l: Lido, gerais: Item[], buscar: Buscar): Promise<Item[]> {
  const escritas = gerais.filter((c) => c.livro && falaDe(c.livro, l.titulo));
  return escritas.length ? escritas : daWiki(await buscar(l.titulo, l.autor), l.titulo);
}

/** o nome do livro como está na fonte (a lista em alta vem em inglês) */
const nomeDe = (i: Item) =>
  i.fonte === "wikipédia" && i.link ? decodeURIComponent(i.link.split("/wiki/")[1] ?? "").replace(/_/g, " ").replace(/\s*\(.*\)$/, "") : i.livro;

/** os livros em alta no mundo neste mês (Open Library, gratuita); a lista muda sozinha */
export async function livrosEmAlta(): Promise<Lido[]> {
  try {
    const r = await fetch("https://openlibrary.org/trending/monthly.json?limit=36", { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return [];
    const { works = [] } = (await r.json()) as { works?: { title?: string; author_name?: string[] }[] };
    return works.flatMap((w) => (w.title && w.author_name?.[0] ? [{ titulo: w.title, autor: w.author_name[0] }] : []));
  } catch {
    return [];
  }
}

/**
 * Uma por dia, nesta ordem:
 * 1. sobre o que a pessoa está lendo (com mais de um livro, eles se revezam);
 * 2. dia sim, dia não: sobre um livro em alta no mundo;
 * 3. uma geral, escrita à mão.
 */
export async function curiosidadeDoDia(
  dia: number,
  lendo: Lido[],
  gerais: Item[],
  buscar: Buscar = curiosidadesDoLivro,
  emAlta: () => Promise<Lido[]> = livrosEmAlta,
): Promise<Escolha | null> {
  const porLivro = (
    await Promise.all(
      lendo.slice(0, 5).map(async (l) => ({ titulo: l.titulo, itens: await sobre(l, gerais, buscar) })),
    )
  ).filter((x) => x.itens.length);

  if (porLivro.length) {
    const vez = porLivro[dia % porLivro.length];
    const volta = Math.floor(dia / porLivro.length);
    return { ...vez.itens[volta % vez.itens.length], rotulo: `sobre ${vez.titulo}` };
  }

  if (dia % 2 === 0) {
    const lista = await emAlta();
    // tenta até 6 livros da lista, começando num diferente a cada vez
    for (let i = 0; i < Math.min(lista.length, 6); i++) {
      const l = lista[(dia / 2 + i) % lista.length];
      const itens = await sobre(l, gerais, buscar);
      if (itens.length) {
        const item = itens[dia % itens.length];
        return { ...item, rotulo: `em alta no mundo: ${nomeDe(item) || l.titulo}` };
      }
    }
  }

  // embaralha sempre do mesmo jeito, para brasileiros, em alta e conhecidos se revezarem
  const ordem = [...gerais].sort((a, b) => peso(a.texto) - peso(b.texto));
  return ordem.length ? { ...ordem[Math.floor(dia / 2) % ordem.length], rotulo: "curiosidade literária" } : null;
}
