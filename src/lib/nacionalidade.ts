"use client";

/**
 * De onde é cada autora: Wikidata (gratuito, sem chave). Procura a pessoa pelo nome,
 * pega a cidadania (P27) e o país (nome em português + código para a bandeira).
 * Nome igual não é a mesma pessoa: só vale quem escreve, e na dúvida fica sem país.
 * Guarda no aparelho para não perguntar de novo.
 */
const CACHE = "bookside-paises-v2";
const API = "https://www.wikidata.org/w/api.php?format=json&origin=*";

export type Pais = { nome: string; codigo?: string };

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

type Ent = {
  claims?: Record<
    string,
    { mainsnak?: { datavalue?: { value?: { id?: string } | string } } }[]
  >;
  labels?: Record<string, { value: string }>;
};

/** autorias que não estão no Wikidata e têm o mesmo nome de outra pessoa que está (conferidas à mão) */
const CONFERIDAS: Record<string, Pais> = {
  "ian fraser": { nome: "Brasil", codigo: "BR" }, // de Salvador, "Cartografia para caminhos incertos"
};
const simples = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** ocupações (P106) de quem publica livros */
const ESCREVE = new Set([
  "Q36180", "Q482980", "Q6625963", "Q49757", "Q214917", "Q1930187", "Q15949613", "Q4853732", "Q11774202", "Q333634", "Q28389", "Q201788", "Q4964182",
  "Q715301", "Q1114448", "Q191633", "Q644687", "Q18844224", "Q15980158", "Q864380", "Q18814623", "Q3579035", "Q12144794", "Q4263842", "Q1607826", "Q27431213",
]);
const idsDe = (e: Ent | undefined, p: string) => (e?.claims?.[p] ?? []).map((c) => (c.mainsnak?.datavalue?.value as { id?: string } | undefined)?.id).filter(Boolean) as string[];

/** entre as pessoas achadas, a que escreveu os livros; null quando mais de uma serviria */
export function escolherAutoria<T extends Ent>(autor: string, achadas: { nome: string; ent: T }[]): T | null {
  const pessoas = achadas.filter((x) => idsDe(x.ent, "P31").includes("Q5") && idsDe(x.ent, "P27").length);
  const iguais = pessoas.filter((x) => simples(x.nome) === simples(autor));
  const escreve = (x: { ent: T }) => idsDe(x.ent, "P106").some((o) => ESCREVE.has(o));
  const grupo = [iguais.filter(escreve), iguais, pessoas.filter(escreve)].find((g) => g.length) ?? [];
  const umPais = (g: typeof grupo) => new Set(g.map((x) => idsDe(x.ent, "P27").at(-1))).size === 1;
  if (!grupo.length) return null;
  if (umPais(grupo)) return grupo[0].ent;
  // nomes iguais, países diferentes: só decide se uma só tem obra conhecida
  const comObra = grupo.filter((x) => x.ent.claims?.P800?.length);
  return comObra.length && umPais(comObra) ? comObra[0].ent : null;
}

async function paisDaAutora(autor: string): Promise<Pais | null> {
  const busca = (await fetch(
    `${API}&action=wbsearchentities&type=item&limit=7&language=pt&uselang=pt&search=${encodeURIComponent(autor)}`,
  ).then((r) => r.json())) as { search?: { id: string; label?: string; match?: { text?: string } }[] };
  const achados = busca.search ?? [];
  if (!achados.length) return null;
  const ents = (await fetch(
    `${API}&action=wbgetentities&props=claims&ids=${achados.map((a) => a.id).join("|")}`,
  ).then((r) => r.json())) as { entities?: Record<string, Ent> };
  const pessoa = escolherAutoria(autor, achados.flatMap((a) => { const ent = ents.entities?.[a.id]; return ent ? [{ nome: a.match?.text ?? a.label ?? "", ent }] : []; }));
  const paisId = (
    pessoa?.claims?.P27?.at(-1)?.mainsnak?.datavalue?.value as { id?: string }
  )?.id;
  if (!paisId) return null;
  const p = (await fetch(
    `${API}&action=wbgetentities&props=labels|claims&languages=pt|en&ids=${paisId}`,
  ).then((r) => r.json())) as { entities?: Record<string, Ent> };
  const ent = p.entities?.[paisId];
  const nome = ent?.labels?.pt?.value ?? ent?.labels?.en?.value;
  const codigo = ent?.claims?.P297?.[0]?.mainsnak?.datavalue?.value;
  return nome
    ? { nome, codigo: typeof codigo === "string" ? codigo : undefined }
    : null;
}

/** os países de várias autoras (devagar, de 5 em 5, guardando no aparelho) */
export async function paisesDasAutoras(autores: string[]) {
  const cache = lerCache();
  const faltam = [...new Set(autores)].filter(
    (a) => a && !a.startsWith("autoria") && !(simples(a) in CONFERIDAS) && !(a.toLowerCase() in cache),
  );
  for (let i = 0; i < faltam.length; i += 5) {
    const lote = faltam.slice(i, i + 5);
    const r = await Promise.all(
      lote.map((a) => paisDaAutora(a).catch(() => undefined)),
    );
    lote.forEach((a, k) => {
      if (r[k] !== undefined) cache[a.toLowerCase()] = r[k]!;
    });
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
