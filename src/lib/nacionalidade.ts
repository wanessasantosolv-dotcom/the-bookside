"use client";

import { CONFERIDAS, simples, type Ent, type Pais } from "@/lib/autoria";
import { supabase } from "@/lib/supabase";

export type { Pais };

/**
 * De onde é cada autora. Nome igual não é a mesma pessoa, então a busca é pelo livro:
 * o servidor acha a autoria da obra na Open Library e a cidadania no Wikidata (/api/autoria);
 * o que as bases não conhecem vai para a IA. Guarda no aparelho para não perguntar de novo.
 */
const CACHE = "bookside-paises-v3";
const API = "https://www.wikidata.org/w/api.php?format=json&origin=*";

function lerCache(): Record<string, Pais | null> {
  try {
    return JSON.parse(localStorage.getItem(CACHE) ?? "{}");
  } catch {
    return {};
  }
}
function gravarCache(c: Record<string, Pais | null>) {
  try {
    localStorage.setItem(CACHE, JSON.stringify(c));
  } catch {
    /* sem armazenamento */
  }
}

export const bandeira = (codigo?: string) =>
  codigo && /^[A-Z]{2}$/.test(codigo)
    ? String.fromCodePoint(...[...codigo].map((c) => 0x1f1a5 + c.charCodeAt(0)))
    : "🌍";

type Achado = { autor: string; titulo?: string };
/** undefined = não deu para perguntar (tenta de novo depois); null = ninguém sabe ainda */
async function paisPeloLivro({ autor, titulo }: Achado): Promise<Pais | null | undefined> {
  const q = new URLSearchParams({ autor });
  if (titulo) q.set("titulo", titulo);
  const r = await fetch(`/api/autoria?${q}`);
  if (!r.ok) return undefined;
  return ((await r.json()) as { pais: Pais | null }).pais;
}

/** o que as bases abertas não conhecem, perguntado de uma vez só à IA; só para quem tem conta */
async function paisesPelaIA(faltam: Achado[]): Promise<Record<string, Pais | null> | null> {
  const comTitulo = faltam.filter((f) => f.titulo).slice(0, 40);
  const token = comTitulo.length ? (await supabase?.auth.getSession())?.data.session?.access_token : undefined;
  if (!token) return null;
  const r = await fetch("/api/ia/autoria", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ livros: comTitulo }) });
  if (!r.ok) return null;
  return ((await r.json()) as { paises: Record<string, Pais | null> }).paises;
}

/** um livro da estante de cada autoria: é por ele que se sabe de qual pessoa se trata */
async function comTitulos(autores: string[]): Promise<Achado[]> {
  const { usePerfil } = await import("@/lib/perfil-store");
  const livros = usePerfil.getState().livros;
  return autores.map((autor) => ({ autor, titulo: livros.find((l) => l.autor?.toLowerCase() === autor.toLowerCase())?.titulo }));
}

/** os países de várias autoras (de 5 em 5, guardando no aparelho) */
export async function paisesDasAutoras(autores: string[]) {
  const cache = lerCache();
  const nomes = [...new Set(autores)].filter((a) => a && !a.startsWith("autoria") && !(simples(a) in CONFERIDAS) && !(a.toLowerCase() in cache));
  if (nomes.length) {
    const faltam = await comTitulos(nomes);
    const semResposta: Achado[] = [];
    for (let i = 0; i < faltam.length; i += 5) {
      const lote = faltam.slice(i, i + 5);
      const r = await Promise.all(lote.map((f) => paisPeloLivro(f).catch(() => undefined)));
      lote.forEach((f, k) => {
        if (r[k]) cache[f.autor.toLowerCase()] = r[k]!;
        else if (r[k] === null) semResposta.push(f);
      });
      gravarCache(cache);
    }
    const pelaIA = semResposta.length ? await paisesPelaIA(semResposta).catch(() => null) : null;
    // só fica guardado como "ninguém sabe" o que a IA também não soube
    for (const f of semResposta) if (pelaIA && f.autor in pelaIA) cache[f.autor.toLowerCase()] = pelaIA[f.autor];
    gravarCache(cache);
  }
  for (const a of autores) if (a && CONFERIDAS[simples(a)]) cache[a.toLowerCase()] = CONFERIDAS[simples(a)];
  return cache;
}

// ───────── gênero de quem escreveu (o que está declarado no Wikidata) ─────────

/**
 * Categorias de autoria. Vêm só do que está declarado no Wikidata (P21,
 * "sexo ou gênero") — nunca do nome. Sem dado, fica "desconhecido".
 */
export type GeneroAutoria = "feminina" | "masculina" | "nao-binaria" | "outra";

const CACHE_GENERO = "bookside-autoria-genero-v1";
const GENEROS_WD: Record<string, GeneroAutoria> = {
  Q6581072: "feminina", // mulher
  Q1052281: "feminina", // mulher trans
  Q6581097: "masculina", // homem
  Q2449503: "masculina", // homem trans
  Q48270: "nao-binaria", // não binário
  Q505371: "nao-binaria", // agênero
  Q1097630: "outra", // intersexo
  Q18116794: "nao-binaria", // gênero fluido
};

function lerCacheGenero(): Record<string, GeneroAutoria | null> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_GENERO) ?? "{}");
  } catch {
    return {};
  }
}
function gravarCacheGenero(c: Record<string, GeneroAutoria | null>) {
  try {
    localStorage.setItem(CACHE_GENERO, JSON.stringify(c));
  } catch {
    /* sem armazenamento */
  }
}

async function generoDaAutora(autor: string): Promise<GeneroAutoria | null> {
  const busca = (await fetch(
    `${API}&action=wbsearchentities&type=item&limit=5&language=pt&uselang=pt&search=${encodeURIComponent(autor)}`,
  ).then((r) => r.json())) as { search?: { id: string }[] };
  const ids = (busca.search ?? []).map((s) => s.id);
  if (!ids.length) return null;
  const ents = (await fetch(
    `${API}&action=wbgetentities&props=claims&ids=${ids.join("|")}`,
  ).then((r) => r.json())) as { entities?: Record<string, Ent> };
  // a primeira que é pessoa (P31 = Q5); escritoras com obra (P800) têm preferência
  const pessoas = ids
    .map((id) => ents.entities?.[id])
    .filter((e) =>
      e?.claims?.P31?.some(
        (c) => (c.mainsnak?.datavalue?.value as { id?: string })?.id === "Q5",
      ),
    );
  const pessoa = pessoas.find((e) => e?.claims?.P800?.length) ?? pessoas[0];
  const id = (pessoa?.claims?.P21?.[0]?.mainsnak?.datavalue?.value as {
    id?: string;
  })?.id;
  if (!id) return null;
  return GENEROS_WD[id] ?? "outra";
}

/** o gênero declarado de várias autorias (de 3 em 3, guardando no aparelho); sem dado = null */
export async function generosDasAutoras(autores: string[]) {
  const cache = lerCacheGenero();
  const faltam = [...new Set(autores)].filter(
    (a) => a && !a.startsWith("autoria") && !(a.toLowerCase() in cache),
  );
  for (let i = 0; i < faltam.length; i += 3) {
    const lote = faltam.slice(i, i + 3);
    const r = await Promise.all(
      lote.map((a) => generoDaAutora(a).catch(() => undefined)),
    );
    lote.forEach((a, k) => {
      if (r[k] !== undefined) cache[a.toLowerCase()] = r[k]!;
    });
    gravarCacheGenero(cache);
  }
  return cache;
}
