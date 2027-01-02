"use client";

import { maisParecido, sugestaoDaWikipedia } from "@/lib/digitacao";
import { useEffect, useState } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { capaEnviada, carregarCapasDaComunidade, chaveDaCapa, useCapasDaComunidade } from "@/lib/capas-comunidade";
import { chaveTitulo } from "@/lib/chave-titulo";
import { capaIndisponivel } from "@/lib/validar-capa";
import { identificadorDeBusca, reunirEdicoes } from "@/lib/catalogo-identificadores";
import {generosSeguros} from "@/lib/genero-seguro";
import { corDoLivro } from "@/lib/cores";
import { dadosBibliograficos } from "@/lib/dados-bibliograficos";
import { sugestoesDeLivros, type LivroCatalogo } from "@/lib/dados";

/**
 * Busca de livros no Google Books e na Open Library (gratuitas, sem chave).
 * https://developers.google.com/books · https://openlibrary.org/dev/docs/api/search
 * Roda no navegador de quem usa o app.
 */

export type LivroBusca = LivroCatalogo & {
  capa?: string;
  capaGrande?: string;
  /** ISBN-13 (ou 10) da edição, quando a fonte manda */
  isbn?: string;
  asin?: string;
  /** idioma da edição (ex.: "pt", "en") */
  idioma?: string;
  /** nota média dos leitores na fonte (Google Books ou Open Library) */
  avaliacao?: { media: number; total: number };
  /** categorias e subtítulo da fonte (para separar literatura de dicionários, apostilas…) */
  categorias?: string[];
  subtitulo?: string;
  editora?: string;
};

const CAMPOS =
  "key,title,author_name,first_publish_year,number_of_pages_median,cover_i,subject,ratings_average,ratings_count";
const CACHE = "bookside-catalogo";

type DocOL = {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  number_of_pages_median?: number;
  cover_i?: number;
  subject?: string[];
  ratings_average?: number;
  ratings_count?: number;
};

const paleta = [
  "#692536",
  "#38252C",
  "#C27C8D",
  "#6B7A5E",
  "#54202F",
  "#54202F",
];

function paraLivro(d: DocOL, i: number): LivroBusca {
  const workId = d.key.replace("/works/", "");
  return {
    id: `ol-${workId}`,
    titulo: d.title,
    autor: (d.author_name?.[0] ?? "autoria desconhecida").toLowerCase(),
    ano: d.first_publish_year,
    paginas: d.number_of_pages_median,
    genero: generosSeguros(d.subject??[])[0],
    categorias: d.subject?.slice(0, 80),
    cor: paleta[i % paleta.length],
    capa: d.cover_i
      ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg`
      : undefined,
    capaGrande: d.cover_i
      ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`
      : undefined,
    avaliacao:
      d.ratings_average && d.ratings_count
        ? { media: d.ratings_average, total: d.ratings_count }
        : undefined,
  };
}

/** Guarda os livros vistos na busca para a página do livro abrir sem buscar de novo. */
function lembrar(livros: LivroBusca[]) {
  try {
    const atual = JSON.parse(sessionStorage.getItem(CACHE) ?? "{}") as Record<
      string,
      LivroBusca
    >;
    for (const l of livros) atual[l.id] = dadosBibliograficos(l);
    try {
      sessionStorage.setItem(CACHE, JSON.stringify(atual));
    } catch {
      // sem espaço (capas enviadas são grandes): guarda sem elas, para a página ainda abrir
      sessionStorage.setItem(CACHE, JSON.stringify(atual, (k, v) => (typeof v === "string" && v.startsWith("data:") ? undefined : v)));
    }
  } catch {
    /* sem sessionStorage: tudo bem */
  }
}

/** Guarda livros vistos fora da busca (feed, perfil de amiga) para a página do livro abrir. */
export function lembrarLivros(
  livros: {
    id: string;
    titulo: string;
    autor: string;
    capa?: string;
    genero?: string;
    paginas?: number;
  }[],
) {
  lembrar(livros.map(dadosBibliograficos));
}

export function livroLembrado(id: string): LivroBusca | undefined {
  try {
    const l = (JSON.parse(sessionStorage.getItem(CACHE) ?? "{}") as Record<string, LivroBusca>)[id];
    return l ? dadosBibliograficos(l) : undefined;
  } catch {
    return undefined;
  }
}

export { chaveTitulo };

type VolumeGB = {
  id: string;
  volumeInfo?: {
    publisher?: string;
    title?: string;
    subtitle?: string;
    authors?: string[];
    publishedDate?: string;
    pageCount?: number;
    categories?: string[];
    description?: string;
    imageLinks?: { thumbnail?: string };
    language?: string;
    industryIdentifiers?: { type: string; identifier: string }[];
    averageRating?: number;
    ratingsCount?: number;
  };
};

/** Tira as marcações HTML que o Google Books manda nas sinopses. */
function textoLimpo(html?: string) {
  return html
    ?.replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .trim();
}

function doGoogle(v: VolumeGB, i: number): LivroBusca | null {
  const info = v.volumeInfo;
  if (!info?.title) return null;
  const capa = info.imageLinks?.thumbnail
    ?.replace(/^http:/, "https:")
    .replace("&edge=curl", "");
  const ano = Number(info.publishedDate?.slice(0, 4));
  return {
    id: `gb-${v.id}`,
    titulo: info.title,
    autor: (info.authors?.[0] ?? "autoria desconhecida").toLowerCase(),
    ano: Number.isFinite(ano) && ano > 0 ? ano : undefined,
    paginas: info.pageCount || undefined,
    genero: generosSeguros(info.categories??[])[0],
    sinopse: textoLimpo(info.description),
    cor: paleta[i % paleta.length],
    capa,
    capaGrande: capa?.replace("zoom=1", "zoom=2"),
    isbn: (
      info.industryIdentifiers?.find((x) => x.type === "ISBN_13") ??
      info.industryIdentifiers?.find((x) => x.type === "ISBN_10")
    )?.identifier,
    idioma: info.language,
    editora: info.publisher,
    categorias: info.categories,
    subtitulo: info.subtitle,
    avaliacao:
      info.averageRating && info.ratingsCount
        ? { media: info.averageRating, total: info.ratingsCount }
        : undefined,
  };
}

/** um livro do catálogo pelo código (link compartilhado de um livro que a pessoa ainda não tem) */
export async function livroPeloCodigo(id: string, signal?: AbortSignal): Promise<LivroBusca | null> {
  if (!id.startsWith("gb-")) return null;
  const r = await fetch(`/api/livros?id=${encodeURIComponent(id.slice(3))}`, { signal });
  if (!r.ok) return null;
  const { items } = (await r.json()) as { items?: VolumeGB[] };
  return items?.[0] ? doGoogle(items[0], 0) : null;
}

/** Busca só no Google Books (com idioma opcional, ex. "pt" para edições brasileiras). */
export async function livrosDoGoogle(
  q: string,
  lang?: string,
  signal?: AbortSignal,
  opcoes: { novos?: boolean; inicio?: number } = {},
): Promise<LivroBusca[]> {
  const itens = await volumesDoGoogle(q, 20, signal, { lang, ...opcoes });
  return itens
    .map((v, i) => doGoogle(v, i))
    .filter((l): l is LivroBusca => !!l);
}

let semRota = false;

/**
 * Pede ao Google Books. Primeiro pela rota do próprio app (/api/livros, com a
 * chave do projeto e cache de 1 dia: mais rápido e sem bloqueio); sem chave
 * configurada, direto do navegador, como antes.
 */
async function volumesDoGoogle(
  q: string,
  max: number,
  signal?: AbortSignal,
  extra: { lang?: string; inicio?: number; novos?: boolean } = {},
): Promise<VolumeGB[]> {
  const mais = `${extra.lang ? `&lang=${extra.lang}` : ""}${extra.inicio ? `&inicio=${extra.inicio}` : ""}${extra.novos ? "&ordem=novos" : ""}`;
  const maisGoogle = `${extra.lang ? `&langRestrict=${extra.lang}` : ""}${extra.inicio ? `&startIndex=${extra.inicio}` : ""}${extra.novos ? "&orderBy=newest" : ""}`;
  if (!semRota) {
    try {
      const r = await fetch(
        `/api/livros?q=${encodeURIComponent(q)}&max=${max}${mais}`,
        { signal },
      );
      if (r.ok) {
        const dados = (await r.json()) as {
          items?: VolumeGB[];
          semChave?: boolean;
        };
        if (!dados.semChave) return dados.items ?? [];
        semRota = true; // sem chave configurada: daqui em diante, direto do navegador
      } else if (r.status === 404) semRota = true;
    } catch (e) {
      if ((e as Error).name === "AbortError") throw e;
    }
  }
  const r = await fetch(
    `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=${max}${maisGoogle}&printType=books&fields=items(id,volumeInfo(title,subtitle,publisher,authors,publishedDate,pageCount,categories,description,imageLinks/thumbnail,language,industryIdentifiers,averageRating,ratingsCount))`,
    { signal },
  );
  if (!r.ok) throw new Error(`busca falhou (${r.status})`);
  return ((await r.json()) as { items?: VolumeGB[] }).items ?? [];
}

/** Google Books: bom em títulos em português e em palavras ainda incompletas. */
async function buscarNoGoogle(
  termo: string,
  signal?: AbortSignal,
): Promise<LivroBusca[]> {
  const items = await volumesDoGoogle(termo, 20, signal);
  return items.map(doGoogle).filter((l): l is LivroBusca => !!l);
}

async function buscarNaOpenLibrary(
  termo: string,
  signal?: AbortSignal,
): Promise<LivroBusca[]> {
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(termo)}&limit=20&fields=${CAMPOS}`;
  // pela rota do app (cache na rede, igual para todo mundo); se ela falhar, direto como antes
  let r = await fetch(`/api/openlibrary?q=${encodeURIComponent(termo)}`, { signal }).catch((e: unknown) => {
    if ((e as Error).name === "AbortError") throw e;
    return null;
  });
  if (!r || !r.ok) r = await fetch(url, { signal });
  if (!r.ok) throw new Error(`busca falhou (${r.status})`);
  const dados = (await r.json()) as { docs: DocOL[] };
  return dados.docs.filter((d) => d.title).map(paraLivro);
}

/** Fontes complementares consultadas no servidor; falhas não derrubam as outras. */
async function buscarNoCatalogoExtra(termo: string, signal?: AbortSignal): Promise<LivroBusca[]> {
  const r = await fetch(`/api/catalogo-extra?q=${encodeURIComponent(termo)}`, { signal });
  if (!r.ok) throw new Error(`catálogo complementar (${r.status})`);
  const dados = await r.json() as { livros?: Omit<LivroBusca, "cor">[]; incompleta?: boolean };
  if (dados.incompleta && !dados.livros?.length) throw new Error("catálogo complementar incompleto");
  return (dados.livros ?? []).map((l) => ({ ...l, cor: corDoLivro(l.id), genero: generosSeguros(l.categorias ?? [])[0] }));
}

const chave = (l: LivroBusca) =>
  `${l.titulo} ${l.autor.split(" ").pop()}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    // "O caderno proibido" e "Caderno proibido" são o mesmo livro
    .replace(/^(o|a|os|as|um|uma|the) /, "");

/**
 * Quanto uma edição serve para ser a "principal" do resultado: com capa de verdade,
 * com sinopse, com número de páginas, com nota dos leitores e, entre as parecidas,
 * a mais atual. Assim a edição completa não fica atrás de uma sem capa e sem sinopse.
 */
export function qualidadeDaEdicao(l: LivroBusca): number {
  const atual = new Date().getFullYear();
  const recente = l.ano && l.ano >= 1990 && l.ano <= atual + 1 ? Math.min(2, (l.ano - 1990) / 15) : 0;
  return (
    (l.capa ? 5 : 0) +
    ((l.sinopse?.length ?? 0) > 60 ? 3 : 0) +
    (l.paginas ? 1 : 0) +
    (l.avaliacao ? 1 : 0) +
    (l.idioma?.startsWith("pt") ? 2 : 0) +
    recente
  );
}

/** o título parece inglês? (mais "the/and/of" que "que/de/um") */
function tituloEmIngles(t: string) {
  const n = ` ${chave({ titulo: t, autor: "" } as LivroBusca)} `;
  const conta = (ps: string[]) => ps.reduce((k, p) => k + (n.split(` ${p} `).length - 1), 0);
  return conta(["the", "and", "of", "is", "her", "his", "with", "a"]) > conta(["que", "de", "e", "um", "uma", "nao", "com", "da", "do", "o", "os", "as"]);
}

/**
 * Preferência pela edição em português, em todo o app: primeiro as edições
 * em português, depois as de idioma desconhecido que não parecem inglês, e
 * por último as outras (a ordem dentro de cada grupo fica como veio).
 */
export function emPortuguesPrimeiro<T extends { titulo: string; idioma?: string }>(lista: T[]): T[] {
  const peso = (l: T) =>
    l.idioma?.startsWith("pt") ? 0 : !l.idioma && !tituloEmIngles(l.titulo) ? 1 : 2;
  return lista
    .map((l, i) => ({ l, i, p: peso(l) }))
    .sort((a, b) => a.p - b.p || a.i - b.i)
    .map((x) => x.l);
}

/**
 * Busca nas duas fontes ao mesmo tempo. O Google Books vem primeiro (edições
 * em português); da Open Library entram os livros que ainda não apareceram.
 * Se uma fonte falhar, a outra basta.
 */
/** busca de 2 a 6 palavras, sem operadores nem ISBN: vale tentar como título exato */
function titularBusca(t: string) {
  const p = t.trim().split(/\s+/);
  return p.length >= 2 && p.length <= 6 && !/[:"]/.test(t) && !/^\d+$/.test(p.join(""));
}

/** erro de quando o catálogo do Google não respondeu (limite de buscas do dia ou fora do ar) */
export const CATALOGO_INDISPONIVEL = "catalogo-indisponivel";

export async function buscarLivros(
  termo: string,
  signal?: AbortSignal,
  /** chamada a cada fonte que responde, com o que já se sabe até ali (resultados aos poucos) */
  parcial?: (livros: LivroBusca[]) => void,
): Promise<LivroBusca[]> {
  const identificador = identificadorDeBusca(termo);
  const original = termo;
  if (identificador) termo = identificador.tipo === "isbn" ? `isbn:${identificador.valor}` : identificador.valor;
  const chegados: LivroBusca[][] = [];
  const juntar = () => reunirEdicoes(emPortuguesPrimeiro(chegados.flat()), qualidadeDaEdicao);
  const fonte = (p: Promise<LivroBusca[]>) =>
    p.then((lista) => {
      chegados.push(lista);
      const atual = juntar();
      lembrar(atual);
      parcial?.(atual);
      return lista;
    });
  const resultados = await Promise.allSettled([
    // as edições brasileiras/portuguesas primeiro
    fonte(identificador?.tipo === "asin" ? Promise.resolve([]) : volumesDoGoogle(termo, 20, signal, { lang: "pt" }).then((items) => items.map(doGoogle).filter((l): l is LivroBusca => !!l))),
    fonte(identificador?.tipo === "asin" ? Promise.resolve([]) : buscarNoGoogle(termo, signal)),
    fonte(identificador?.tipo === "asin" ? Promise.resolve([]) : buscarNaOpenLibrary(termo, signal)),
    fonte(buscarNoCatalogoExtra(original, signal)),
  ]);
  // título entre aspas: acha quem tem exatamente esse nome, mesmo sem a autoria na busca.
  // Só quando as outras acharam pouco, para não gastar o limite diário do Google à toa.
  if (!identificador && titularBusca(termo) && juntar().filter((l) => titulosCompativeis(l.titulo, termo)).length < 3)
    resultados.push(...(await Promise.allSettled([
      fonte(volumesDoGoogle(`intitle:"${termo.trim()}"`, 20, signal, { lang: "pt" }).then((items) => items.map(doGoogle).filter((l): l is LivroBusca => !!l))),
    ])));
  if (identificador?.tipo === "asin" && resultados[3].status === "rejected") throw new Error(CATALOGO_INDISPONIVEL);
  if (resultados.every((r) => r.status === "rejected")) throw (resultados[1] as PromiseRejectedResult).reason;
  const livros = juntar();
  // o Google (onde estão as edições em português) não respondeu e nada foi achado:
  // não é "livro inexistente", é o catálogo fora do ar ou no limite de buscas do dia
  const google = resultados.filter((_, i) => i < 2 || i >= 4);
  if (!livros.length && google.every((r) => r.status === "rejected")) throw new Error(CATALOGO_INDISPONIVEL);
  lembrar(livros);
  return livros;
}

/** Todos os livros de uma autora nas duas fontes (para achar o título certo entre eles). */
export async function buscarPorAutoria(
  autor: string,
  signal?: AbortSignal,
): Promise<LivroBusca[]> {
  const q = `inauthor:"${autor}"`;
  const paginasGoogle = async (lang?: string) => {
    const itens: VolumeGB[] = [];
    for (let inicio = 0; inicio < 120; inicio += 40) {
      const parte = await volumesDoGoogle(q, 40, signal, { lang, inicio }).catch(e => {
        if (!itens.length || signal?.aborted) throw e;
        return [];
      });
      itens.push(...parte);
      if (parte.length < 40) break;
    }
    return itens.map(doGoogle).filter((l): l is LivroBusca => !!l);
  };
  const [emPt, google, openLibrary] = await Promise.allSettled([
    paginasGoogle("pt"),
    paginasGoogle(),
    fetch(
      `https://openlibrary.org/search.json?author=${encodeURIComponent(autor)}&limit=100&fields=${CAMPOS}`,
      {
        signal,
      },
    )
      .then((r) =>
        r.ok ? r.json() : Promise.reject(new Error(String(r.status))),
      )
      .then((d: { docs: DocOL[] }) =>
        d.docs.filter((x) => x.title).map(paraLivro),
      ),
  ]);
  if (emPt.status === "rejected" && google.status === "rejected" && openLibrary.status === "rejected")
    throw google.reason;
  const livros = emPortuguesPrimeiro([
    ...(emPt.status === "fulfilled" ? emPt.value : []),
    ...(google.status === "fulfilled" ? google.value : []),
    ...(openLibrary.status === "fulfilled" ? openLibrary.value : []),
  ]);
  lembrar(livros);
  return livros;
}

type EntidadeWD = {
  aliases?: Record<string, { value: string }[]>;
  labels?: Record<string, { value: string }>;
  claims?: Record<
    string,
    { mainsnak?: { datavalue?: { value?: { id?: string; text?: string } } } }[]
  >;
};

/**
 * Traduções de um título pelo Wikidata (gratuito, sem chave): acha a obra pelo
 * título em português e devolve o título original/em inglês e a autoria.
 * Ex.: "a biblioteca da meia-noite" → "The Midnight Library", Matt Haig.
 */
/** Títulos conhecidos, inclusive quando a fonte de traduções está temporariamente indisponível. */
const TITULOS_CONHECIDOS = [
  { pt: "Um teto todo seu", en: "A Room of One's Own", autor: "Virginia Woolf" },
  { pt: "A biblioteca da meia-noite", en: "The Midnight Library", autor: "Matt Haig" },
  { pt: "Jogos vorazes", en: "The Hunger Games", autor: "Suzanne Collins" },
];
export async function traducoesDoTitulo(
  titulo: string,
  signal?: AbortSignal,
): Promise<{ titulo: string; autor?: string }[]> {
  const q = chaveTitulo(titulo);
  const conhecidas = TITULOS_CONHECIDOS.flatMap(({ pt, en, autor }) => {
    const coincide = (t: string) => q === chaveTitulo(t) || q === chaveTitulo(t + " " + autor);
    return coincide(pt) ? [{ titulo: en, autor }] : coincide(en) ? [{ titulo: pt, autor }] : [];
  });
  if (conhecidas.length) return conhecidas;
  const base = "https://www.wikidata.org/w/api.php?format=json&origin=*";
  const busca = (await fetch(
    `${base}&action=wbsearchentities&type=item&limit=7&language=pt&uselang=pt&search=${encodeURIComponent(titulo)}`,
    { signal },
  ).then((r) => r.json())) as { search?: { id: string }[] };
  const ids = (busca.search ?? []).map((x) => x.id);
  if (!ids.length) return [];
  const { entities } = (await fetch(
    `${base}&action=wbgetentities&props=labels|aliases|claims&languages=en|pt&ids=${ids.join("|")}`,
    { signal },
  ).then((r) => r.json())) as { entities: Record<string, EntidadeWD> };
  // só obras com autoria (P50) ou título (P1476): livros, não pessoas ou lugares
  const consulta = chaveTitulo(titulo);
  const obras = ids
    .map((id) => entities[id])
    .filter((e) => {
      if (!e?.claims?.P50) return false;
      const nomes = [
        e.labels?.pt?.value, e.labels?.en?.value,
        e.claims?.P1476?.[0]?.mainsnak?.datavalue?.value?.text,
        ...(e.aliases?.pt ?? []).map((a) => a.value),
        ...(e.aliases?.en ?? []).map((a) => a.value),
      ].filter((t): t is string => !!t);
      return nomes.some((t) => chaveTitulo(t) === consulta || (chaveTitulo(t).length > 4 && consulta.startsWith(chaveTitulo(t) + " ")));
    });
  const idsAutoria = [
    ...new Set(
      obras
        .map((e) => e.claims?.P50?.[0]?.mainsnak?.datavalue?.value?.id)
        .filter((x): x is string => !!x),
    ),
  ];
  const autorias: Record<string, EntidadeWD> = idsAutoria.length
    ? ((
        (await fetch(
          `${base}&action=wbgetentities&props=labels&languages=en|pt&ids=${idsAutoria.join("|")}`,
          {
            signal,
          },
        ).then((r) => r.json())) as { entities: Record<string, EntidadeWD> }
      ).entities ?? {})
    : {};
  const vistos = new Set<string>();
  return obras
    .flatMap((e) => {
      const idAutor = e.claims?.P50?.[0]?.mainsnak?.datavalue?.value?.id;
      const autor = idAutor
        ? (autorias[idAutor]?.labels?.en?.value ??
          autorias[idAutor]?.labels?.pt?.value)
        : undefined;
      const original = e.claims?.P1476?.[0]?.mainsnak?.datavalue?.value?.text;
      return [e.labels?.en?.value, original, e.labels?.pt?.value, ...(e.aliases?.pt ?? []).map((a) => a.value)]
        .filter((t): t is string => !!t)
        .map((t) => ({ titulo: t, autor }));
    })
    .filter((t) => {
      const k = `${t.titulo}|${t.autor}`.toLowerCase();
      if (vistos.has(k) || t.titulo.toLowerCase() === titulo.toLowerCase())
        return false;
      vistos.add(k);
      return true;
    })
    .slice(0, 4);
}

/** Sinopse de uma obra (Open Library ou Google Books), quando existe. */
export async function sinopseDaObra(
  id: string,
  signal?: AbortSignal,
): Promise<string | undefined> {
  if (id.startsWith("gb-")) {
    const r = await fetch(
      `https://www.googleapis.com/books/v1/volumes/${id.slice(3)}?fields=volumeInfo/description`,
      {
        signal,
      },
    );
    if (!r.ok) return undefined;
    const d = (await r.json()) as VolumeGB;
    return textoLimpo(d.volumeInfo?.description);
  }
  if (!id.startsWith("ol-")) return undefined;
  const r = await fetch(`https://openlibrary.org/works/${id.slice(3)}.json`, {
    signal,
  });
  if (!r.ok) return undefined;
  const d = (await r.json()) as { description?: string | { value: string } };
  const texto =
    typeof d.description === "string" ? d.description : d.description?.value;
  return texto?.split(/\n-{3,}|\r?\n\r?\n\(/)[0]?.trim();
}

/*
 * Capas das sugestões locais (que não têm capa no código): buscadas uma vez
 * na Open Library pelo título + autoria e guardadas no navegador.
 * "" = procuramos e não há capa.
 */
const useCapas = create<{
  capas: Record<string, string>;
  definir: (id: string, url: string) => void;
}>()(
  persist(
    (set) => ({
      capas: {},
      definir: (id, url) => set((s) => ({ capas: { ...s.capas, [id]: url } })),
    }),
    {
      name: "bookside-capas-v5",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

let buscandoCapas = false;
const tentativasCapas = new Map<string, number>();
const podeProcurar = (id: string) => !useCapas.getState().capas[id] && Date.now() - (tentativasCapas.get(id) ?? 0) > 300_000;

/** Tira subtítulo e pontuação para a busca achar mais edições. */
function tituloCurto(titulo: string) {
  return titulo.split(/[:(\[]/)[0].trim();
}

/** O artigo do começo não muda o livro: "A Ciência Médica de House" é "Ciencia Medica de House". */
const semArtigo = (chave: string) => chave.replace(/^(o|a|os|as) (?=.)/, "");

function titulosCompativeis(a: string, b: string) {
  const x = semArtigo(chaveTitulo(tituloCurto(a)));
  const y = semArtigo(chaveTitulo(tituloCurto(b)));
  return !!x && x === y;
}
function autoresCompativeis(a: string | undefined, b: string | undefined) {
  if (!b) return true;
  if (!a) return false;
  const x = chaveTitulo(a).split(" ").filter(Boolean);
  const y = chaveTitulo(b).split(" ").filter(Boolean);
  return y.length > 0 && y.every((p) => x.includes(p));
}
type Fonte = (titulo: string, autor?: string) => Promise<string[]>;

async function urlsDaOpenLibrary(params: string, titulo: string, autor?: string): Promise<string[]> {
  const r = await fetch(
    `https://openlibrary.org/search.json?${params}&limit=12&fields=cover_i,title,author_name`,
  );
  if (!r.ok) throw new Error(String(r.status));
  const { docs } = (await r.json()) as { docs: { cover_i?: number; title: string; author_name?: string[] }[] };
  return docs
    .filter((d) => d.cover_i && titulosCompativeis(d.title, titulo) && autoresCompativeis(d.author_name?.join(" "), autor))
    .map((d) => `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg`);
}

/** Edições com esse título (e autoria) na Open Library. */
const naOpenLibrary: Fonte = (titulo, autor) =>
  urlsDaOpenLibrary(
    `title=${encodeURIComponent(titulo)}${autor ? `&author=${encodeURIComponent(autor)}` : ""}`, titulo, autor,
  );

/**
 * Busca ampla: acha a obra por qualquer edição (inclusive traduzida), então
 * "jogos vorazes" encontra "the hunger games" e usa a capa da obra original.
 */
const daObraOriginal: Fonte = (titulo, autor) =>
  urlsDaOpenLibrary(
    `q=${encodeURIComponent(`${titulo}${autor ? ` ${autor}` : ""}`)}`, titulo, autor,
  );

/** Google Books: cobre bem as edições brasileiras (títulos em português). */
const noGoogleBooks: Fonte = async (titulo, autor) => {
  const q = `intitle:${titulo}${autor ? ` inauthor:${autor}` : ""}`;
  const items = await volumesDoGoogle(q, 12);
  return items
    .filter((i) => !!i.volumeInfo?.title && titulosCompativeis(i.volumeInfo.title, titulo) && autoresCompativeis(i.volumeInfo.authors?.join(" "), autor))
    .map((i) => i.volumeInfo?.imageLinks?.thumbnail)
    .filter((u): u is string => !!u)
    .map((u) => u.replace(/^http:/, "https:").replace("&edge=curl", ""));
};

function carregar(url: string, cors: boolean) {
  return new Promise<HTMLImageElement>((ok, falha) => {
    const i = new Image();
    if (cors) i.crossOrigin = "anonymous";
    const tempo = setTimeout(() => falha(new Error("demorou")), 8000);
    i.onload = () => (clearTimeout(tempo), ok(i));
    i.onerror = () => (clearTimeout(tempo), falha(new Error("erro")));
    i.src = url;
  });
}

/**
 * A imagem parece uma capa de verdade? Precisa existir, ter proporção de
 * livro em pé. Capas claras também são válidas.
 */
export async function pareceCapa(url: string): Promise<boolean> {
  let img: HTMLImageElement;
  try {
    img = await carregar(url, true);
  } catch {
    try {
      img = await carregar(url, false);
    } catch {
      return false;
    }
  }
  const { naturalWidth: w, naturalHeight: h } = img;
  if (w < 40 || h < 40 || capaIndisponivel(url, w, h)) return false;
  const proporcao = h / w;
  if (proporcao < 1.15 || proporcao > 2.05) return false;
  // Capas claras são edições válidas; não confundir a cor da capa com ausência de imagem.
  return true;
}

async function procurarCapa(
  tituloCompleto: string,
  autorCompleto: string,
  ignorar?: string | readonly string[],
): Promise<string> {
  const titulo = tituloCurto(tituloCompleto);
  const autor =
    !autorCompleto || autorCompleto.startsWith("autoria")
      ? undefined
      : autorCompleto;
  const tentativas: [Fonte, string | undefined][] = [
    // primeiro as edições brasileiras (Google Books), depois a Open Library
    [noGoogleBooks, autor],
    [naOpenLibrary, autor],
    // sem edição em português com capa: usa a capa da obra original (ex.: em inglês)
    [daObraOriginal, autor],
  ];
  let falhas = 0;
  const vistas = new Set<string>();
  const testar = async (urls: string[]) => {
    const excluidas = typeof ignorar === "string" ? [ignorar] : ignorar ?? [];
    const candidatas = urls.filter((u) => !vistas.has(u) && !excluidas.includes(u)).slice(0, 6);
    candidatas.forEach((u) => vistas.add(u));
    for (let i = 0; i < candidatas.length; i += 3) {
      const lote = candidatas.slice(i, i + 3);
      const boas = await Promise.all(lote.map(pareceCapa));
      const achada = lote.find((_, j) => boas[j]);
      if (achada) return achada;
    }
    return "";
  };
  for (const [fonte, a] of tentativas) {
    try {
      const achada = await testar(await fonte(titulo, a));
      if (achada) return achada;
    } catch {
      falhas++;
    }
  }
  // último recurso: o título traduzido/original pelo Wikidata (ex.: em inglês)
  try {
    for (const t of (await traducoesDoTitulo(titulo)).filter(t => !autor || autoresCompativeis(t.autor, autor)).slice(0, 2)) {
      for (const fonte of [noGoogleBooks, daObraOriginal]) {
        try {
          const achada = await testar(await fonte(t.titulo, t.autor ?? autor));
          if (achada) return achada;
        } catch {
          falhas++;
        }
      }
    }
  } catch {
    falhas++;
  }
  // se alguma fonte falhou (sem internet, excesso de buscas), não anota "sem capa":
  // tenta de novo outra hora
  if (falhas) throw new Error("busca incompleta");
  return "";
}

/**
 * Várias capas possíveis para um livro (edições diferentes), das duas fontes,
 * para a pessoa escolher. Falhas de rede de uma fonte não derrubam a outra.
 */
export async function opcoesDeCapa(
  tituloCompleto: string,
  autorCompleto: string,
): Promise<string[]> {
  const titulo = tituloCurto(tituloCompleto);
  const autor =
    !autorCompleto || autorCompleto.startsWith("autoria")
      ? undefined
      : autorCompleto;
  const listas = await Promise.all(
    [noGoogleBooks, naOpenLibrary, daObraOriginal].map((f) =>
      f(titulo, autor).catch(() => [] as string[]),
    ),
  );
  const traducoes = await traducoesDoTitulo(titulo).catch(() => []);
  const originais = await Promise.all(traducoes.filter(t => !autor || autoresCompativeis(t.autor, autor)).slice(0, 2).flatMap(t =>
    [noGoogleBooks, naOpenLibrary].map(f => f(t.titulo, t.autor ?? autor).catch(() => [] as string[])),
  ));
  const todas = [...new Set([...listas, ...originais].flat())].slice(0, 30);
  const boas = await Promise.all(todas.map(pareceCapa));
  return todas.filter((_, i) => boas[i]);
}

/**
 * Capa que o app colocou sozinho (não veio da busca nem foi escolhida pela
 * pessoa): pode ser revista quando a busca de capas melhora.
 */
function capaAutomatica(l: LivroSalvo) {
  return (
    !!l.capa &&
    !l.capaEscolhida &&
    !capaEnviada(l.capa) &&
    (!l.id.startsWith("ol-") || l.capa.includes("books.google"))
  );
}

/**
 * Procura na Open Library a capa de todo livro que ainda não tem uma
 * (sugestões locais e livros da estante que entraram pelo teste, por exemplo)
 * e completa os livros guardados na estante.
 */
export async function completarCapas() {
  if (buscandoCapas) return;
  buscandoCapas = true;
  try {
    await useCapas.persist.rehydrate();
    const pendentes = [
      ...usePerfil.getState().livros.filter((l) => !l.capa && !l.capaEscolhida),
      ...sugestoesDeLivros.map((l) => ({ id: l.id, titulo: l.titulo, autor: l.autor })),
    ].filter(
      (l, i, todos) =>
        todos.findIndex((x) => x.id === l.id) === i &&
        podeProcurar(l.id),
    );
    for (const l of pendentes) {
      if (!podeProcurar(l.id)) continue;
      tentativasCapas.set(l.id, Date.now());
      try {
        useCapas
          .getState()
          .definir(l.id, await procurarCapa(l.titulo, l.autor));
      } catch {
        continue; // uma falha não impede os livros seguintes
      }
    }
  } finally {
    buscandoCapas = false;
  }
  const { capas } = useCapas.getState();
  const livros = usePerfil.getState().livros;
  const nova = (l: LivroSalvo) => {
    const achada = capas[l.id];
    if (achada === undefined || achada === l.capa) return l.capa;
    if (!l.capa) return achada || undefined;
    if (!capaAutomatica(l)) return l.capa;
    // preserva a capa existente se nenhuma alternativa foi encontrada
    return achada || l.capa;
  };
  if (livros.some((l) => nova(l) !== l.capa)) {
    usePerfil.setState({
      livros: livros.map((l) =>
        nova(l) !== l.capa ? { ...l, capa: nova(l) } : l,
      ),
    });
  }
}

/** Troca, na estante, as capas automáticas (ou que faltam) pelas aprovadas pela comunidade. */
export async function aplicarCapasDaComunidade() {
  await carregarCapasDaComunidade();
  const { capas } = useCapasDaComunidade.getState();
  const nova = (l: LivroSalvo) => {
    if (l.capaEscolhida || capaEnviada(l.capa)) return l.capa;
    return capas[chaveDaCapa(l.titulo, l.autor)] ?? l.capa;
  };
  const livros = usePerfil.getState().livros;
  if (livros.some((l) => nova(l) !== l.capa))
    usePerfil.setState({ livros: livros.map((l) => (nova(l) !== l.capa ? { ...l, capa: nova(l) } : l)) });
}

/** Liga a busca de capas: agora e sempre que entrar um livro novo sem capa. */
export function iniciarCapas() {
  void completarCapas().then(aplicarCapasDaComunidade);
  const pararComunidade = useCapasDaComunidade.subscribe(() => void aplicarCapasDaComunidade());
  let espera: ReturnType<typeof setTimeout> | undefined;
  const parar = usePerfil.subscribe((s, antes) => {
    if (s.livros !== antes.livros && useCapasDaComunidade.getState().disponivel) queueMicrotask(() => void aplicarCapasDaComunidade());
    if (
      s.livros === antes.livros ||
      !s.livros.some(
        (l) =>
          !l.capa && !l.capaEscolhida && podeProcurar(l.id),
      )
    )
      return;
    clearTimeout(espera);
    espera = setTimeout(() => void completarCapas(), 800);
  });
  return () => {
    parar();
    pararComunidade();
  };
}

/**
 * Procura a capa em tudo o que o app tem, antes de alguém dizer que o livro não tem:
 * a busca em ordem (com uma segunda tentativa se alguma fonte falhar) e, por último,
 * todas as edições juntas. Testa cada par de título e autoria (o do catálogo e o do arquivo).
 */
export async function procurarCapaAFundo(livros: { titulo: string; autor?: string }[]): Promise<{ capa?: string; incompleta?: boolean }> {
  let incompleta = false;
  const unicos = livros.filter((l, i) => livros.findIndex((x) => x.titulo === l.titulo && x.autor === l.autor) === i);
  for (const l of unicos) {
    for (let vez = 0; vez < 2; vez++) {
      try {
        const capa = await procurarCapa(l.titulo, l.autor ?? "");
        if (capa) return { capa };
        break;
      } catch {
        if (vez === 1) incompleta = true; // fonte fora do ar ou no limite: não dá para afirmar que não há capa
        await new Promise((ok) => setTimeout(ok, 1500));
      }
    }
  }
  for (const l of unicos) {
    const [capa] = await opcoesDeCapa(l.titulo, l.autor ?? "").catch(() => [] as string[]);
    if (capa) return { capa };
  }
  return { incompleta };
}

/**
 * Procura as capas de uma lista de livros em paralelo (3 por vez), sem esperar a fila
 * de uma em uma. Serve às telas em que o livro precisa aparecer logo (cadastro).
 */
export async function precarregarCapas(lista: { id: string; titulo: string; autor: string; capa?: string }[]) {
  const fila = lista.filter((l) => !l.capa && !useCapas.getState().capas[l.id]);
  const trabalhar = async () => {
    for (let l = fila.shift(); l; l = fila.shift()) {
      for (let vez = 0; vez < 2; vez++) {
        try {
          const capa = await procurarCapa(l.titulo, l.autor);
          if (capa) useCapas.getState().definir(l.id, capa);
          break;
        } catch {
          await new Promise((ok) => setTimeout(ok, 1500));
        }
      }
    }
  };
  await Promise.all([trabalhar(), trabalhar(), trabalhar()]);
}

let filaCapas: Promise<unknown> = Promise.resolve();
const pedidosCapa = new Set<string>();

/**
 * Capa de um livro qualquer (feed, clube, perfil de amiga): a que veio com
 * ele; se faltar, a da sua estante; se ainda faltar, procura uma vez
 * (Google Books / Open Library) e guarda no navegador.
 */
export function useCapaDoLivro(
  l: { id: string; titulo: string; autor: string; capa?: string },
  quebrada?: string | readonly string[],
) {
  const daEstanteBruta = usePerfil(
    (s) => s.livros.find((x) => x.id === l.id)?.capa,
  );
  const escolhida = usePerfil((s) => s.livros.find((x) => x.id === l.id)?.capaEscolhida);
  const daComunidadeBruta = useCapasDaComunidade((s) => s.capas[chaveDaCapa(l.titulo, l.autor)]);
  useEffect(() => void carregarCapasDaComunidade(), []);
  const guardadaBruta = useCapas((s) => s.capas[l.id]);
  // uma capa que não carregou (link quebrado) conta como ausente
  const quebradas = typeof quebrada === "string" ? [quebrada] : quebrada ?? [];
  const propria = l.capa && !quebradas.includes(l.capa) ? l.capa : undefined;
  const daEstante = daEstanteBruta && !quebradas.includes(daEstanteBruta) ? daEstanteBruta : undefined;
  const guardada = guardadaBruta && !quebradas.includes(guardadaBruta) ? guardadaBruta : undefined;
  const falta = !!l.titulo.trim() && !propria && !daEstante && !guardada;
  const temQuebrada = quebradas.length > 0;
  const pedido = `${l.id}|${quebrada ?? ""}`;
  useEffect(() => {
    if (!falta || pedidosCapa.has(pedido) || (!temQuebrada && !podeProcurar(l.id))) return;
    pedidosCapa.add(pedido);
    tentativasCapas.set(l.id, Date.now());
    // uma busca por vez, para não ser bloqueada por excesso de pedidos
    filaCapas = filaCapas.then(async () => {
      // até 2 tentativas, com uma pausa entre elas (a busca pode estar limitada)
      for (let vez = 0; vez < 2; vez++) {
        try {
          const capa = await procurarCapa(l.titulo, l.autor, quebrada);
          useCapas.getState().definir(l.id, capa);
          if (capa) {
            const precisa = (x: LivroSalvo) => x.id === l.id && !x.capaEscolhida && (!x.capa || (typeof quebrada === "string" ? x.capa === quebrada : !!x.capa && quebrada?.includes(x.capa)));
            const livros = usePerfil.getState().livros;
            if (livros.some(precisa)) usePerfil.setState({ livros: livros.map(x => precisa(x) ? { ...x, capa } : x) });
          }
          setTimeout(() => pedidosCapa.delete(pedido), 60000);
          return;
        } catch {
          await new Promise((ok) => setTimeout(ok, 4000));
        }
      }
      pedidosCapa.delete(pedido);
    });
  }, [falta, pedido, l.id, l.titulo, l.autor, quebrada, temQuebrada]);
  // a aprovada pela comunidade vale sobre a automática, nunca sobre a escolhida ou enviada
  const daComunidade = !escolhida && !capaEnviada(propria) && daComunidadeBruta && !quebradas.includes(daComunidadeBruta) ? daComunidadeBruta : undefined;
  return daComunidade || propria || daEstante || guardada || undefined;
}

/** Gostos do perfil → assunto do Google Books (as categorias de lá são em inglês). */
export const assuntoDoGosto: Record<string, string> = {
  romance: "romance",
  suspense: "thrillers",
  "ficção científica": "science fiction",
  "não ficção": "history",
  poesia: "poetry",
  fantasia: "fantasy",
  drama: "drama",
  clássicos: "classics",
  humor: "humor",
  "histórias de família": "family life",
  biografia: "biography",
  terror: "horror",
};
const SUGESTOES_SESSAO = "bookside-sugestoes";

function embaralhar<T>(lista: T[]) {
  return lista
    .map((x) => ({ x, r: Math.random() }))
    .sort((a, b) => a.r - b.r)
    .map(({ x }) => x);
}

/**
 * Sugestões de verdade: livros em português dos gêneros de que a pessoa gosta,
 * com capa, que ela ainda não tem. Sorteia gêneros e páginas, então muda a
 * cada visita; fica guardado durante a visita para não buscar a cada tela.
 */
async function sugestoesPorGosto(
  gostos: string[],
  jaTenho: string[],
): Promise<LivroBusca[]> {
  const chave = `${gostos.join(",")}`;
  try {
    const salvo = JSON.parse(
      sessionStorage.getItem(SUGESTOES_SESSAO) ?? "null",
    ) as {
      chave: string;
      livros: LivroBusca[];
    } | null;
    if (salvo?.chave === chave && salvo.livros.length) return salvo.livros;
  } catch {
    /* sem sessionStorage */
  }
  const escolhidos = embaralhar(
    gostos.map((g) => assuntoDoGosto[g]).filter(Boolean),
  );
  const assuntos = (
    escolhidos.length
      ? escolhidos
      : ["fiction", "romance", "thrillers", "fantasy"]
  ).slice(0, 3);
  const tenho = new Set(jaTenho.flatMap(formasDoTitulo));
  const listas = await Promise.all(
    assuntos.map((a) =>
      volumesDoGoogle(`subject:"${a}"`, 20, undefined, {
        lang: "pt",
        inicio: Math.floor(Math.random() * 4) * 10,
      })
        .then((items) =>
          items
            .map(doGoogle)
            .filter(
              (l): l is LivroBusca =>
                !!l &&
                !!l.capa &&
                // só edições em português
                (!l.idioma || l.idioma === "pt") &&
                !formasDoTitulo(l.titulo).some((f) => tenho.has(f)),
            ),
        )
        .catch(() => [] as LivroBusca[]),
    ),
  );
  // intercala os gêneros e tira repetidos
  const vistos = new Set<string>();
  const livros: LivroBusca[] = [];
  for (let i = 0; livros.length < 15 && listas.some((l) => l[i]); i++) {
    for (const l of listas) {
      const x = l[i];
      if (x && !vistos.has(chaveTitulo(x.titulo))) {
        vistos.add(chaveTitulo(x.titulo));
        livros.push(x);
      }
    }
  }
  if (livros.length) {
    lembrar(livros);
    try {
      sessionStorage.setItem(
        SUGESTOES_SESSAO,
        JSON.stringify({ chave, livros }),
      );
    } catch {
      /* sem sessionStorage */
    }
  }
  return livros;
}

/** as formas de um título: inteiro, cada parte ("Anxious People | Gente ansiosa") e sem subtítulo */
export function formasDoTitulo(t: string): string[] {
  const partes = t.split(/\s*[|/]\s*|\s+[-–—]\s+/);
  const formas = new Set<string>([chaveTitulo(t)]);
  for (const p of partes) {
    formas.add(chaveTitulo(p));
    formas.add(chaveTitulo(p.split(/[:(]/)[0]));
  }
  formas.delete("");
  return [...formas];
}

/**
 * "Esse livro já está na estante?" — por id ou por qualquer forma do título,
 * em qualquer status (lendo, lido, quero ler). Usado para não indicar repetido.
 */
export function naEstante(livros: { id: string; titulo: string }[]) {
  const ids = new Set(livros.map((l) => l.id));
  const titulos = new Set(livros.flatMap((l) => formasDoTitulo(l.titulo)));
  return (l: { id?: string; titulo: string }) =>
    (!!l.id && ids.has(l.id)) ||
    formasDoTitulo(l.titulo).some((f) => f.length > 2 && titulos.has(f));
}

/**
 * Sugestões que mudam: começam com a lista local (sem os livros que a pessoa
 * já tem) e trocam pelas sugestões dos gostos dela assim que chegam.
 */
export function useSugestoesVivas(tirarOsQueTenho = true, ativo = true): LivroBusca[] {
  const locais = useSugestoes();
  const gostos = usePerfil((s) => s.gostos);
  const livros = usePerfil((s) => s.livros);
  const [vivas, setVivas] = useState<LivroBusca[] | null>(null);
  const titulos = livros.map((l) => l.titulo);
  const chaveTitulos = titulos.join("|");
  useEffect(() => {
    if (!ativo) return;
    let vivo = true;
    sugestoesPorGosto(gostos, chaveTitulos ? chaveTitulos.split("|") : []).then(
      (l) => vivo && l.length && setVivas(l),
    );
    return () => {
      vivo = false;
    };
  }, [ativo, gostos, chaveTitulos]);
  const tenho = naEstante(livros);
  const lista = vivas ?? locais;
  return tirarOsQueTenho ? lista.filter((l) => !tenho(l)) : lista;
}

/** Sugestões locais com as capas já encontradas. */
export function useSugestoes(): LivroBusca[] {
  const capas = useCapas((s) => s.capas);
  return sugestoesDeLivros.map((l) =>
    capas[l.id] ? { ...l, capa: capas[l.id] } : l,
  );
}

type Estado = "sugestoes" | "carregando" | "pronto" | "erro";

/**
 * Hook da busca: espera a pessoa parar de digitar, busca na Open Library
 * e, sem termo (ou sem internet), mostra as sugestões locais.
 */
/**
 * A busca de livros do app (a mesma em todo lugar: buscar, sugerir, escolher,
 * importar): título, autoria ou os dois juntos, no Google Books e no Open Library;
 * com poucos resultados, procura também pelo título original (Wikidata).
 */
const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * O quanto o resultado responde ao que foi digitado: título igual ou começando pelo termo,
 * todas as palavras presentes, autoria citada na busca e, de leve, a popularidade na fonte.
 */
export function relevanciaDaBusca(l: LivroBusca, termo: string, obrasDaAutoria?: number): number {
  const t = semAcento(termo).replace(/^(o|a|os|as|um|uma) /, "");
  const titulo = semAcento(l.titulo).replace(/^(o|a|os|as|um|uma) /, "");
  const autor = semAcento(l.autor);
  if (!t) return 0;
  const palavras = t.split(" ").filter((p) => p.length > 1);
  let pontos = 0;
  if (titulo === t) pontos += 10;
  else if (titulo.startsWith(t)) pontos += 6;
  else if (palavras.length && palavras.every((p) => titulo.includes(p))) pontos += 3;
  const citouAutor = palavras.filter((p) => autor.includes(p)).length;
  if (citouAutor) pontos += Math.min(4, citouAutor * 2);
  if (l.avaliacao?.total) pontos += Math.min(4, Math.log10(1 + l.avaliacao.total) * 2);
  // autoria que aparece em mais de um resultado costuma ser a mais conhecida
  pontos += Math.min(3, (obrasDaAutoria ?? 0) * 1.5);
  return pontos;
}

const memoriaDeBuscas = new Map<string, { livros: LivroBusca[]; originais: LivroBusca[]; ate: number }>();

function organizar(livros: LivroBusca[], termo: string, originais: LivroBusca[] = []): LivroBusca[] {
  if (identificadorDeBusca(termo)) return emPortuguesPrimeiro(livros);
  // A edição original não fica escondida atrás de resultados pouco pertinentes.
  const titulosPorAutoria = new Map<string, Set<string>>();
  for (const l of livros) {
    const a = semAcento(l.autor);
    if (a) titulosPorAutoria.set(a, (titulosPorAutoria.get(a) ?? new Set()).add(chaveTitulo(l.titulo)));
  }
  const nota = (l: LivroBusca) =>
    relevanciaDaBusca(l, termo, Math.max(0, (titulosPorAutoria.get(semAcento(l.autor))?.size ?? 1) - 1)) + qualidadeDaEdicao(l) * 0.6;
  const relevantes = [...livros]
    .sort((a, b) => nota(b) - nota(a))
    .filter((l) => {
      const sem = (t: string) => semAcento(t).replace(/^(o|a|os|as|um|uma|the) /, "");
      return titulosCompativeis(l.titulo, termo) || sem(l.titulo) === sem(termo) || chaveTitulo(termo) === chaveTitulo(l.titulo + " " + l.autor);
    });
  // do resto, só fica o que tem ao menos uma palavra do que foi digitado no título ou na autoria
  const palavras = semAcento(termo).split(" ").filter((p) => p.length > 2);
  const demais = livros
    .filter((l) => !relevantes.includes(l))
    .filter((l) => {
      if (!palavras.length) return true;
      const texto = ` ${semAcento(l.titulo)} ${semAcento(l.autor)} `;
      return palavras.some((p) => texto.includes(` ${p} `));
    })
    .sort((a, b) => nota(b) - nota(a));
  const vistos = new Set<string>();
  return [...emPortuguesPrimeiro([...relevantes, ...originais]), ...demais].filter((l) => {
    if (vistos.has(l.id)) return false;
    vistos.add(l.id);
    return true;
  });
}

export async function buscaDoApp(
  termo: string,
  signal?: AbortSignal,
  /** resultados aos poucos: chamada a cada fonte que responde */
  parcial?: (livros: LivroBusca[]) => void,
): Promise<LivroBusca[]> {
  // A estante da própria pessoa também pode conter obras que as fontes desconhecem.
  // Não enviamos obras privadas nem histórico de leitura para o catálogo público.
  const t = semAcento(termo.trim());
  const pessoal: LivroBusca[] = !identificadorDeBusca(termo) && t ? usePerfil.getState().livros
    .filter(l => semAcento(`${l.titulo} ${l.autor}`).includes(t))
    .map(dadosBibliograficos) : [];
  const juntarPessoal = (l: LivroBusca[]) => reunirEdicoes([...pessoal, ...l], qualidadeDaEdicao);
  const memoria = memoriaDeBuscas.get(termo.trim().toLowerCase());
  if (memoria && memoria.ate > Date.now()) { const resultado = organizar(juntarPessoal(memoria.livros), termo, memoria.originais); lembrar(resultado); return resultado; }
  if (pessoal.length) { lembrar(pessoal); parcial?.(organizar(pessoal, termo)); }
  const livros = await buscarLivros(termo, signal, parcial ? (l) => parcial(organizar(juntarPessoal(l), termo)) : undefined).catch((e: unknown) => { if (pessoal.length && !signal?.aborted) return []; throw e; });
  signal?.throwIfAborted();
  // o título original (Wikidata, 3 chamadas) só vale a pena quando a busca direta achou pouco
  const bons = livros.filter((l) => titulosCompativeis(l.titulo, termo)).length;
  let originais: LivroBusca[] = [];
  if (!identificadorDeBusca(termo) && termo.trim().length >= 4 && bons < 3) {
    const alternativas = await traducoesDoTitulo(termo, signal).catch(() => []);
    signal?.throwIfAborted();
    const buscas = await Promise.allSettled(alternativas.slice(0, 2).map(async (t) => {
      const achados = await buscarLivros((t.titulo + " " + (t.autor ?? "")).trim(), signal);
      return achados.filter((l) => titulosCompativeis(l.titulo, t.titulo) && autoresCompativeis(l.autor, t.autor));
    }));
    signal?.throwIfAborted();
    originais = buscas.flatMap((b) => b.status === "fulfilled" ? b.value : []);
  }
  // nada com esse título: pode ser erro de digitação
  if (!identificadorDeBusca(termo) && termo.trim().length >= 4 && !bons && !originais.length) {
    const conhecidos = [
      ...TITULOS_CONHECIDOS.map((t) => t.pt),
      ...sugestoesDeLivros.map((l) => l.titulo),
      ...usePerfil.getState().livros.map((l) => l.titulo),
      ...livros.map((l) => l.titulo),
    ];
    const certo = maisParecido(termo, conhecidos) || (await sugestaoDaWikipedia(termo, signal).catch(() => ""));
    signal?.throwIfAborted();
    if (certo) {
      const achados = await buscarLivros(certo, signal).catch(() => []);
      signal?.throwIfAborted();
      originais = achados.filter((l) => semAcento(l.titulo).includes(semAcento(certo).replace(/^(o|a|os|as) /, "")));
    }
  }
  const resultado = organizar(juntarPessoal(livros), termo, reunirEdicoes(originais, qualidadeDaEdicao));
  lembrar(resultado);
  if (memoriaDeBuscas.size > 40) memoriaDeBuscas.delete(memoriaDeBuscas.keys().next().value as string);
  if (livros.length || originais.length) memoriaDeBuscas.set(termo.trim().toLowerCase(), { livros, originais, ate: Date.now() + 300000 });
  return resultado;
}

export function useBuscaLivros(termo: string, opcoes: { sugerir?: boolean } = {}) {
  const sugestoes = useSugestoesVivas(true, opcoes.sugerir !== false);
  const [estado, setEstado] = useState<Estado>("sugestoes");
  const [resultados, setResultados] = useState<LivroBusca[]>(sugestoesDeLivros);
  const limpo = termo.trim();

  useEffect(() => {
    if (limpo.length < 2) {
      setEstado("sugestoes");
      return;
    }
    const controle = new AbortController();
    setEstado("carregando");
    const espera = setTimeout(() => {
      buscaDoApp(limpo, controle.signal, (parcial) => {
        if (controle.signal.aborted || !parcial.length) return;
        setResultados(parcial);
        setEstado("pronto");
      })
        .then((livros) => {
          if (controle.signal.aborted) return;
          setResultados(livros);
          setEstado("pronto");
        })
        .catch((e: unknown) => {
          if ((e as Error).name === "AbortError") return;
          const t = limpo.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
          setResultados(
            sugestoesDeLivros.filter((l) =>
              `${l.titulo} ${l.autor}`
                .normalize("NFD")
                .replace(/[̀-ͯ]/g, "")
                .toLowerCase()
                .includes(t),
            ),
          );
          setEstado("erro");
        });
    }, 220);
    return () => {
      clearTimeout(espera);
      controle.abort();
    };
  }, [limpo]);

  return {
    estado,
    resultados: estado === "sugestoes" ? (opcoes.sugerir === false ? [] : sugestoes) : resultados,
  };
}

