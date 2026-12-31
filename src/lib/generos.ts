"use client";

/**
 * Gêneros em português e mais finos que o "Fiction" do Google Books.
 *
 * 1. Os gêneros que vêm em inglês do catálogo são traduzidos.
 * 2. Quando o gênero é genérico ("ficção", "literatura"…) ou falta, o app
 *    procura a obra nos catálogos e lê seus assuntos, que são
 *    bem mais detalhados, escolhendo o gênero mais específico.
 * O resultado fica guardado no aparelho (por livro).
 */
import { categoriasDoCaminho, nomesDaTaxonomia } from "@/lib/taxonomia";
import {categoriaTecnica,generoDoLeitor,generoSeguro} from "@/lib/genero-seguro";
import { useEffect, useState } from "react";
import { formasDoTitulo, livroLembrado, sinopseDaObra, traducoesDoTitulo } from "@/lib/catalogo";
import { supabase } from "@/lib/supabase";
import type { LivroSalvo } from "@/lib/perfil-store";

const sem = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

/** tradução direta das categorias do Google Books (e afins) */
const TRADUCAO: Record<string, string> = {
  fiction: "ficção",
  "literary fiction": "ficção literária",
  distopia: "ficção distópica",
  dystopian: "ficção distópica",
  "juvenile fiction": "infantojuvenil",
  "juvenile nonfiction": "infantojuvenil",
  "young adult fiction": "jovem adulto",
  "young adult nonfiction": "jovem adulto",
  music: "música",
  poetry: "poesia",
  "biography & autobiography": "biografia",
  biography: "biografia",
  history: "história",
  "literary criticism": "crítica literária",
  philosophy: "filosofia",
  psychology: "psicologia",
  "self-help": "autoajuda",
  "social science": "ciências sociais",
  "political science": "política",
  "true crime": "crimes reais",
  religion: "religião",
  "comics & graphic novels": "quadrinhos",
  drama: "drama",
  plays: "teatro",
  "body, mind & spirit": "espiritualidade",
  "business & economics": "negócios",
  science: "ciência",
  "family & relationships": "família e relações",
  "foreign language study": "idiomas",
  cooking: "culinária",
  art: "arte",
  humor: "humor",
  travel: "viagem",
  nature: "natureza",
};

/** do mais específico ao mais geral: o primeiro que bater nos assuntos vence */
const PELOS_ASSUNTOS: [RegExp, string][] = [
  [/magic(?:al)? realism|realismo magic[oa]/, "realismo mágico"],
  [/dystopi|distopi/, "ficção distópica"],
  [/science fiction|ficcao cientifica|space opera|cyberpunk/, "ficção científica"],
  [/\b(?:fantasy|fantasia|dragons|fairies|faerie)\b/, "fantasia"],
  [/horror|terror|ghost stories|haunted/, "terror"],
  [/thriller|suspense|psychological fiction/, "suspense"],
  [/\b(?:true crime|crimes reais)\b/, "crimes reais"],
  [/\b(?:mystery|detective|crime fiction|policial)\b/, "policial"],
  [/romance historico|historical romance/, "romance histórico"],
  [/historical fiction|ficcao historica/, "ficção histórica"],
  [/action (?:and|&) adventure|acao e aventura/, "ação e aventura"],
  [/young adult fiction|ficcao jovem adulto/, "ficção jovem adulto"],
  [/juvenile fiction|ficcao juvenil/, "ficção juvenil"],
  [/^romance(?: contemporaneo| de epoca)?$|love stories|romantic fiction|romance novels|historias de amor/, "romance"],
  [/poetry|poesia|poems/, "poesia"],
  [/\b(?:memoirs?|memorias)\b/, "memórias"],
  [/biograph|autobiograph/, "biografia"],
  [/humor|comedy|humorous/, "humor"],
  [/family saga|family life|saga familiar|drama familiar/, "drama familiar"],
  [/coming of age|bildungsroman/, "formação"],
  [/short stories|\bcontos\b/, "contos"],
  [/\bcronicas?\b/, "crônica"],
  [/\bwar\b|\bwars\b|guerra|military/, "ficção de guerra"],
  [/self-help|autoajuda|personal growth/, "autoajuda"],
  [/essays|ensaios/, "ensaios"],
  [/contemporary fiction|ficcao contemporanea/, "ficção contemporânea"],
  [/brazilian (?:fiction|literature)|ficcao brasileira|literatura brasileira/, "ficção brasileira"],
  [/classic fiction|classic literature|literatura classica|^classics$|^classicos$/, "clássicos"],
  [/^drama$|^dramas$/, "drama"],
  [/^literary fiction$|^ficcao literaria$/, "ficção literária"],
  [/^history$|^historia$/, "história"],
];

/** gêneros que não dizem muito: valem uma busca por algo melhor */
const GENERICOS = new Set([
  "ficcao",
  "fiction",
  "ficcao literaria",
  "literary fiction",
  "literatura",
  "literature",
  "general",
  "fiction general",
  "ficcao geral",
  "romance",
  "infantojuvenil",
  "jovem adulto",
  "literatura brasileira",
  "classicos",
]);

/** o gênero do catálogo em português (sem mudar os que já estão em português) */
export function traduzirGenero(g?: string) {
  if (!g || categoriaTecnica(g)) return undefined;
  const k = sem(g);
  return TRADUCAO[k] ?? generoSeguro(g);
}

const FACETAS: [RegExp, string][] = [
  [/\b(?:brazilian(?: literature| fiction)?|literatura brasileira|ficcao brasileira)\b/, "Literatura brasileira"],
  [/\b(?:young adult|jovem adulto)\b/, "Jovem adulto"],
  [/\b(?:juvenile|children's fiction|infantil|infantojuvenil)\b/, "Infantojuvenil"],
  [/\b(?:classics|classico|classicos)\b/, "Clássicos"],
];

// Sinais explícitos da descrição; também funcionam offline com a sinopse da estante.
const PELA_DESCRICAO: [RegExp, string][] = [
  [/\b(realismo magico|magical realism)\b/, "realismo mágico"],
  [/\b(ficcao cientifica|science fiction|viagem no tempo|time travel)\b/, "ficção científica"],
  [/\b(distopia|distopico|distopica|dystopian)\b/, "ficção distópica"],
  [/\b(romance historico|ficcao historica|historical novel|historical fiction|movimento (?:da|de) independencia)\b/, "ficção histórica"],
  [/\b(historia (?:epica )?de amor|love story|romantic comedy|comedia romantica)\b/, "romance"],
  [/\b(thriller|suspense psicologico|psychological suspense)\b/, "suspense"],
  [/\b(investiga(?:r|cao)? (?:um |o )?(?:assassinato|desaparecimento)|desvendar? (?:um |o )?misterio|murder mystery|unsolved murder)\b/, "mistério"],
  [/\b(drag(?:ao|oes)|reino magico|epic fantasy|fantasia epica)\b/, "fantasia"],
  [/\b(romance de terror|horror novel|historia de terror)\b/, "terror"],
  [/\b(saga familiar|family saga|drama familiar)\b/, "drama familiar"],
  [/\b(coming.of.age|romance de formacao)\b/, "formação"],
  [/\b(segunda guerra mundial|primeira guerra mundial|historia (?:epica )?de amor,? guerra|world war (?:i|ii|one|two))\b/, "guerra"],
  [/\b(segredos? (?:de familia|familiares?)|family secrets?)\b/, "segredos de família"],
  [/\b(amigos de infancia|amizade entre|amigos inseparaveis|childhood friends|lifelong friendship)\b/, "amizade"],
  [/\b(processo de luto|lidar com (?:o luto|a perda)|coping with grief)\b/, "luto"],
  [/\b(luta pela independencia|movimento (?:da|de) independencia|independence movement)\b/, "independência política"],
  [/\b(autobiografia|autobiography)\b/, "autobiografia"],
  [/\b(coletanea de contos|short story collection)\b/, "contos"],
];

function categoriasDaDescricao(descricao?: string) {
  if (!descricao) return [];
  const texto = sem(descricao.replace(/<[^>]+>/g, " ")).split(/[.!?\n]+/).filter((frase) =>
    !/\b(finalista|indicado ao|vencedor do|best.?seller|premio de|award.winning)\b/.test(frase)
  ).join(" ");
  return PELA_DESCRICAO.filter(([regra]) => regra.test(texto)).map(([, nome]) => nome);
}

const obrasEditoriais: Record<string, string[]> = {
  "jacqueline harpman|eu que nunca conheci os homens": ["ficção científica", "ficção distópica"],
  "jacqueline harpman|eu que nao conheci os homens": ["ficção científica", "ficção distópica"],
  "jacqueline harpman|i who have never known men": ["ficção científica", "ficção distópica"],
  "riley sager|o massacre da familia hope": ["crime", "mistério", "suspense"],
  "riley sager|the only one left": ["crime", "mistério", "suspense"],
  "rachid benzine|o livreiro de gaza": ["ficção literária", "drama", "ficção de guerra"],
  "rachid benzine|l homme qui lisait des livres": ["ficção literária", "drama", "ficção de guerra"],
  "matt haig|a biblioteca da meia noite": ["fantasia", "ficção literária"],
  "matt haig|the midnight library": ["fantasia", "ficção literária"],
  "socorro acioli|a cabeca do santo": ["realismo mágico", "ficção brasileira"],
  "socorro acioli|oracao para desaparecer": ["realismo mágico", "ficção brasileira", "ficção contemporânea"],
  "suzanne collins|amanhecer na colheita": ["ficção distópica", "ação e aventura", "ficção jovem adulto"],
  "valerie perrin|agua fresca para as flores": ["drama", "ficção"],
  "victoria aveyard|a rainha vermelha": ["ficção juvenil"],
  "conceicao evaristo|cancao para ninar menino grande": ["ficção brasileira", "ficção contemporânea"],
  "taylor jenkins reid|daisy jones and the six": ["ficção histórica", "drama", "romance"],
  "r f kuang|a guerra da papoula": ["fantasia", "ficção histórica"],
  "r f kuang|the poppy war": ["fantasia", "ficção histórica"],
  "valerie perrin|tres": ["drama", "ficção contemporânea"],
  "valerie perrin|trois": ["drama", "ficção contemporânea"],
  "valerie perrin|os esquecidos de domingo": ["drama", "ficção contemporânea"],
  "valerie perrin|querida tia": ["drama", "ficção contemporânea"],
  "raul damasceno|o rio que me corta por dentro": ["ficção brasileira", "ficção contemporânea"],
  "mariana salomao carrara|se deus me chamar nao vou": ["ficção brasileira", "ficção contemporânea"],
  "juhea kim|como tigres na neve": ["ficção histórica"],
  "juhea kim|beasts of a little land": ["ficção histórica"],
  "sarah j maas|corte de espinhos e rosas": ["fantasia", "romance"],
  "sarah j maas|corte de nevoa e furia": ["fantasia", "romance"],
  "sarah j maas|corte de asas e ruina": ["fantasia", "romance"],
  "sarah j maas|corte de gelo e estrelas": ["fantasia", "romance"],
  "sarah j maas|corte de chamas prateadas": ["fantasia", "romance"],
  "blake crouch|recursao": ["ficção científica", "suspense"],
  "blake crouch|recursion": ["ficção científica", "suspense"],
  "graciliano ramos|vidas secas": ["ficção brasileira", "clássicos"],
  "rebecca yarros|quarta asa": ["fantasia", "romance"],
  "rebecca yarros|fourth wing": ["fantasia", "romance"],
  "afonso cruz|vamos comprar um poeta": ["ficção contemporânea"],
  "raphael montes|suicidas": ["suspense", "ficção brasileira"],
  "jose mauro de vasconcelos|o meu pe de laranja lima": ["ficção brasileira", "infantojuvenil"],
  "jose mauro de vasconcelos|meu pe de laranja lima": ["ficção brasileira", "infantojuvenil"],
};

/** o título sem o volume e a edição: "(Vol. 4 …)", "– Edição comemorativa" */
const semEdicao = (t: string) =>
  t.replace(/\s+[([].*$/, "").replace(/(?:\s+[-–—]+|\s*[:,])\s*(?:nova\s+)?(?:edi[cç][aã]o|capa dura|box).*$/i, "").trim() || t;

function editorial(livro: LivroSalvo) {
  // "Sarah J. Maas", "sarah j maas" e "Sarah J. Maas, Fulana (tradução)" são a mesma autoria
  const autorias = livro.autor.split(/[,;&]/).map((a) => sem(a).replace(/[.\s]+/g, " ").trim());
  const titulos = [livro.titulo, semEdicao(livro.titulo)].flatMap((t) => formasDoTitulo(t.replace(/&/g, " and ")));
  return autorias.flatMap((a) => titulos.map((t) => obrasEditoriais[`${a}|${t}`])).find(Boolean);
}

export const generosParaClassificar = [...new Set([
  ...nomesDaTaxonomia,
  ...PELA_DESCRICAO.map(([, nome]) => nome),
  ...PELOS_ASSUNTOS.map(([, genero]) => genero),
  ...Object.values(TRADUCAO).filter((genero) => !generoGenerico(genero)),
  ...Object.values(obrasEditoriais).flat(),
  "ficção geral", "não ficção", "memórias", "crônica",
])].sort((a, b) => a.localeCompare(b, "pt-BR"));

export function tagsDaClassificacao(livro: LivroSalvo, automaticas: string[] = []) {
  if (livro.classificacao) return livro.classificacao.tags;
  const base = sem(livro.genero ?? "");
  return [...new Set([...FACETAS.filter(([regra]) => regra.test(base)).map(([, tag]) => tag), ...automaticas])];
}

export function generoGenerico(g?: string) {
  if (!g || categoriaTecnica(g) || !traduzirGenero(g)) return true;
  return GENERICOS.has(sem(g)) || GENERICOS.has(sem(traduzirGenero(g) ?? ""));
}

/** conta como gosto: os da lista que dizem algo e os que a própria pessoa criou */
export function generoContaComoGosto(g: string) {
  return !generoSeguro(g) || !generoGenerico(g);
}

function generosDosAssuntos(assuntos: string[]) {
  const normalizados = assuntos.filter(s=>!categoriaTecnica(s)).map(sem);
  return [...new Set(PELOS_ASSUNTOS.filter(([regra]) => normalizados.some((termo) => regra.test(termo))).map(([, genero]) => genero))];
}

export function generoDosAssuntos(assuntos: string[]) {
  return generosDosAssuntos(assuntos)[0];
}

/** Normaliza as categorias de edição usadas pelos cartões e pelo perfil. */
export function generosDasCategorias(categorias: string[] = [], genero?: string) {
  categorias = categorias.filter(c=>!categoriaTecnica(c));
  if(categoriaTecnica(genero)) genero=undefined;
  const normalizadas = categorias.flatMap((categoria) => {
    const partes = categoria.split(/\s*\/\s*/);
    const caminho = sem(categoria);
    if (/^fiction\s*\/\s*historical(?:\s*\/|$)/.test(caminho)) partes.push("historical fiction");
    if (/^(?:fiction|young adult fiction|juvenile fiction)\s*\/\s*romance(?:\s*\/|$)/.test(caminho)) partes.push("love stories");
    if (/^fiction\s*\/\s*literary(?:\s*\/|$)/.test(caminho)) partes.push("literary fiction");
    return partes;
  });
  const principal = generoDeCatalogo(genero);
  const generos = [...new Set([
    ...[...categorias, ...(genero ? [genero] : [])].flatMap(categoriasDoCaminho),
    ...normalizadas.flatMap((item) => TRADUCAO[sem(item)] && !generoGenerico(TRADUCAO[sem(item)]) ? [TRADUCAO[sem(item)]] : []),
    ...generosDosAssuntos(normalizadas.filter((item) => sem(item) !== "romance")),
    ...(principal ? [principal] : []),
  ])];
  if (!generos.length && normalizadas.some((item) => /^(?:fiction|ficcao|fiction general|ficcao geral)$/.test(sem(item)))) return ["ficção geral"];
  return generos.length > 1 ? generos.filter((nome) => sem(nome) !== "ficcao geral") : generos;
}

export const LIMITE_DE_GENEROS_EXIBIDOS = 4;

export function generosDoCatalogo(livro: LivroSalvo) {
  return combinarCategorias([...(editorial(livro) ?? []), ...generosDasCategorias(livro.categorias, livro.genero), ...categoriasDaDescricao(livro.sinopse)]);
}

function combinarCategorias(lista: string[]) {
  const unicas = [...new Set(lista.filter(s=>!categoriaTecnica(s)))];
  return unicas.length > 1 ? unicas.filter((nome) => sem(nome) !== "ficcao geral") : unicas;
}

function generoDeCatalogo(g?: string) {
  if (!g || categoriaTecnica(g)) return undefined;
  const genero = traduzirGenero(g);
  const canonicos = categoriasDoCaminho(g);
  if (canonicos.length) return canonicos[canonicos.length - 1];
  const especifico = generoDosAssuntos(g.split(/\s*\/\s*/));
  if (especifico && !generoGenerico(especifico)) return especifico;
  if (!generoGenerico(genero)) return genero;
  return /ficcao|fiction|^romance$/.test(sem(g)) ? "ficção geral" : undefined;
}

type DoCatalogo = { generos: string[]; tags: string[]; expiraEm: number };
const CACHE = "bookside-classificacao-v8";
function lerCache(): Record<string, DoCatalogo> {
  try {
    return JSON.parse(localStorage.getItem(CACHE) ?? "{}");
  } catch {
    return {};
  }
}

const chaveDoLivro = (livro: LivroSalvo) => `${livro.id}:${sem(livro.titulo)}:${sem(livro.autor)}`;

function mesmaObra(livro: LivroSalvo, titulo?: string, autorias?: string[]) {
  if (!titulo || !autorias?.some((nome) => sem(nome) === sem(livro.autor))) return false;
  const formas = new Set(formasDoTitulo(livro.titulo));
  return formasDoTitulo(titulo).some((forma) => formas.has(forma));
}

async function metadadosNoGoogle(livro: LivroSalvo) {
  const q = new URLSearchParams({
    q: `intitle:"${livro.titulo}" inauthor:"${livro.autor}"`,
    maxResults: "5",
    fields: "items(volumeInfo(title,authors,categories,description))",
  });
  const r = await fetch(`https://www.googleapis.com/books/v1/volumes?${q}`, { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error("Catálogo indisponível");
  const dados = (await r.json()) as { items?: { volumeInfo?: { title?: string; authors?: string[]; categories?: string[]; description?: string } }[] };
  const correspondentes = (dados.items ?? []).flatMap(({ volumeInfo }) =>
    volumeInfo && mesmaObra(livro, volumeInfo.title, volumeInfo.authors) ? [volumeInfo] : [],
  );
  return {
    categorias: correspondentes.flatMap((edicao) => edicao.categories ?? []),
    sinopse: correspondentes.find((edicao) => (edicao.description?.length ?? 0) >= 90)?.description,
  };
}

async function assuntosNaOpenLibrary(livro: LivroSalvo): Promise<string[]> {
  const q = new URLSearchParams({ title: livro.titulo, author: livro.autor, fields: "title,author_name,subject", limit: "5" });
  const r = await fetch(`https://openlibrary.org/search.json?${q}`, { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error("Catálogo indisponível");
  const dados = (await r.json()) as { docs?: { title?: string; author_name?: string[]; subject?: string[] }[] };
  return (dados.docs ?? []).flatMap((d) => mesmaObra(livro, d.title, d.author_name) ? (d.subject ?? []).slice(0, 80) : []);
}

async function generosPelaSinopse(sinopse: string) {
  const sessao = (await supabase?.auth.getSession())?.data.session;
  if (!sessao) return null;
  const resposta = await fetch("/api/livros/generos", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${sessao.access_token}` },
    body: JSON.stringify({ sinopse: sinopse.slice(0, 5000) }),
    signal: AbortSignal.timeout(22000),
  });
  if (!resposta.ok) return null;
  const dados = (await resposta.json()) as { generos: string[] };
  return dados.generos;
}

const emAndamento = new Map<string, Promise<DoCatalogo>>();

async function buscarClassificacao(livro: LivroSalvo): Promise<DoCatalogo> {
  const chave = chaveDoLivro(livro);
  const salvo = lerCache()[chave];
  if (salvo && salvo.expiraEm > Date.now()) return salvo;
  const pendente = emAndamento.get(chave);
  if (pendente) return pendente;
  const busca = (async () => {
    const consultar = async (obra: LivroSalvo) => {
      const [google, open] = await Promise.all([
        metadadosNoGoogle(obra).catch(() => null),
        assuntosNaOpenLibrary(obra).catch(() => null),
      ]);
      const assuntos = google?.categorias.flatMap((categoria) => categoria.split(/\s*\/\s*/)) ?? [];
      const doGoogle = generosDasCategorias(google?.categorias ?? []).filter((nome) => nome !== "ficção geral");
      const daOpen = [...(open ?? []).flatMap(categoriasDoCaminho), ...generosDosAssuntos((open ?? []).filter((assunto) => sem(assunto) !== "romance"))];
      return { generos: [...new Set([...doGoogle, ...daOpen])], assuntos: [...assuntos, ...(open ?? [])], sinopse: google?.sinopse, completa: google !== null && open !== null };
    };
    const local = await consultar({ ...livro, titulo: semEdicao(livro.titulo) });
    let { generos, assuntos, completa, sinopse } = local;
    if (generos.filter((nome) => !generoGenerico(nome)).length < 2 && livro.autor) {
      const alternativas = await traducoesDoTitulo(livro.titulo, AbortSignal.timeout(4500)).catch(() => null);
      const original = alternativas?.find((item) => item.autor && sem(item.autor) === sem(livro.autor)
        && !mesmaObra(livro, item.titulo, [item.autor]));
      if (original) {
        const outraEdicao = await consultar({ ...livro, titulo: original.titulo });
        generos = combinarCategorias([...generos, ...outraEdicao.generos]);
        assuntos = [...assuntos, ...outraEdicao.assuntos];
        sinopse ??= outraEdicao.sinopse;
        completa &&= outraEdicao.completa;
      }
      completa &&= alternativas !== null;
    }
    if (generos.filter((nome) => !generoGenerico(nome)).length < 3) {
      sinopse ??= await sinopseDaObra(livro.id, AbortSignal.timeout(4500)).catch(() => undefined);
      if (sinopse && sinopse.length >= 90) {
        generos = combinarCategorias([...generos, ...categoriasDaDescricao(sinopse)]);
        const inferidos = await generosPelaSinopse(sinopse).catch(() => null);
        if (inferidos) generos = [...new Set([...generos, ...inferidos])];
        else completa = false;
      }
    }
    const tags = FACETAS.filter(([regra]) => assuntos.some((termo) => regra.test(sem(termo)))).map(([, tag]) => tag);
    // Quando uma fonte falha, permitir nova tentativa mais cedo.
    const dias = completa ? (generos.length ? 90 : 7) : 1 / 24;
    const classificacao = { generos, tags, expiraEm: Date.now() + dias * 86400000 };
    try {
      localStorage.setItem(CACHE, JSON.stringify({ ...lerCache(), [chave]: classificacao }));
    } catch {
      /* sem armazenamento */
    }
    return classificacao;
  })();
  emAndamento.set(chave, busca);
  try {
    return await busca;
  } finally {
    emAndamento.delete(chave);
  }
}

export function useClassificacoes(livros: LivroSalvo[], generoBase: (l: LivroSalvo) => string | undefined) {
  const chave = livros.map((livro) => `${chaveDoLivro(livro)}:${livro.classificacao?.genero ?? ""}:${livro.classificacao?.secundarios?.join(",") ?? "-"}:${generoBase(livro) ?? ""}`).sort().join("|");
  const [catalogo, setCatalogo] = useState<Record<string, DoCatalogo>>({});
  useEffect(() => {
    let ativo = true;
    const cache = lerCache();
    setCatalogo(cache);
    const unicos = [...new Map(livros.map((livro) => [chaveDoLivro(livro), livro])).values()];
    const faltam = unicos.filter((livro) => livro.classificacao?.secundarios === undefined
      && !(cache[chaveDoLivro(livro)]?.expiraEm > Date.now()));
    void (async () => {
      for (let i = 0; ativo && i < faltam.length; i += 4) {
        const lote = faltam.slice(i, i + 4);
        const dados = await Promise.all(lote.map(async (livro) => [chaveDoLivro(livro), await buscarClassificacao(livro)] as const));
        if (ativo) setCatalogo((anterior) => ({ ...anterior, ...Object.fromEntries(dados) }));
      }
    })();
    return () => { ativo = false; };
    // Os campos que determinam a consulta estão incluídos em chave.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  return (livro: LivroSalvo) => {
    const remoto = catalogo[chaveDoLivro(livro)];
    const bruto = livro.genero ?? generoBase(livro);
    const anotadas = livro.categorias ?? livroLembrado(livro.id)?.categorias;
    const base = generosDasCategorias(anotadas, bruto);
    const automaticos = combinarCategorias([...(editorial(livro) ?? []), ...base, ...categoriasDaDescricao(livro.sinopse ?? livroLembrado(livro.id)?.sinopse), ...(remoto?.generos ?? [])]);
    const lista = livro.classificacao?.genero
      ? [livro.classificacao.genero, ...(livro.classificacao.secundarios?.length || (livro.classificacao.secundarios && sem(livro.classificacao.genero) !== "ficcao geral") ? livro.classificacao.secundarios : automaticos)]
      : automaticos;
    const escolhidos = new Set([livro.classificacao?.genero, ...(livro.classificacao?.secundarios ?? [])]);
    const unicos = new Map<string, string>();
    for (const item of lista) {
      const nome = traduzirGenero(item) ?? (escolhidos.has(item) ? generoDoLeitor(item) : undefined);
      if (nome && !unicos.has(sem(nome))) unicos.set(sem(nome), nome);
    }
    const generos = [...unicos.values()];
    const visiveis = generos.length > 1 ? generos.filter((item) => sem(item) !== "ficcao geral") : generos;
    return { genero: visiveis[0], generos: visiveis, tags: tagsDaClassificacao(livro, remoto?.tags) };
  };
}

export function useGenerosRefinados(livros: LivroSalvo[], generoBase: (l: LivroSalvo) => string | undefined) {
  const classificacaoDe = useClassificacoes(livros, generoBase);
  return (livro: LivroSalvo) => classificacaoDe(livro).genero;
}

export async function generoRefinadoDe(livro: LivroSalvo): Promise<string | null> {
  return traduzirGenero(livro.classificacao?.genero) || editorial(livro)?.[0] || (await buscarClassificacao(livro)).generos.map(traduzirGenero).find(Boolean) || null;
}
