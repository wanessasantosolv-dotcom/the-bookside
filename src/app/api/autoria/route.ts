import { NextResponse, type NextRequest } from "next/server";
import { cidadania, escolherAutoria, idsDe, mesmoTitulo, primeiraAutoria, simples, type Ent, type Pais } from "@/lib/autoria";

/**
 * De onde é quem escreveu um livro. Primeiro pela obra: a Open Library diz quem é a autoria daquele
 * título e, em muitas fichas, o código da pessoa no Wikidata, sem confundir com quem tem o mesmo nome.
 * Sem isso, procura pelo nome. A resposta fica no cache da rede e serve a todo mundo.
 */
export const runtime = "nodejs";
export const maxDuration = 30;

const WD = "https://www.wikidata.org/w/api.php?format=json";
const pedir = async <T,>(url: string): Promise<T> => {
  const r = await fetch(url, { headers: { "User-Agent": "TheBookside/1.0 (+https://the-bookside.vercel.app)" }, signal: AbortSignal.timeout(7000) });
  if (!r.ok) throw new Error(`${new URL(url).hostname} ${r.status}`);
  return (await r.json()) as T;
};
const entidades = async (ids: string[], props = "claims") => (await pedir<{ entities?: Record<string, Ent> }>(`${WD}&action=wbgetentities&props=${props}&languages=pt-br|pt|en&ids=${ids.join("|")}`)).entities ?? {};

/** a pessoa do Wikidata que a Open Library liga à autoria deste livro */
async function pelaObra(autor: string, titulo: string): Promise<Ent | null> {
  const q = new URLSearchParams({ title: titulo.replace(/\(.*?\)/g, "").trim(), author: autor, fields: "title,author_name,author_key", limit: "8" });
  const { docs = [] } = await pedir<{ docs?: { title?: string; author_name?: string[]; author_key?: string[] }[] }>(`https://openlibrary.org/search.json?${q}`);
  const chaves = new Set<string>();
  for (const d of docs) {
    // traduções têm outro título, mas a busca já casou: o título só serve para desempatar
    const k = (d.author_name ?? []).findIndex((n) => simples(n) === simples(autor));
    if (k >= 0 && d.author_key?.[k]) chaves.add(`${mesmoTitulo(d.title ?? "", titulo) ? 0 : 1}:${d.author_key[k]}`);
  }
  for (const chave of [...chaves].sort().slice(0, 3).map((c) => c.slice(2))) {
    const ficha = await pedir<{ remote_ids?: { wikidata?: string } }>(`https://openlibrary.org/authors/${encodeURIComponent(chave)}.json`);
    const id = ficha.remote_ids?.wikidata;
    if (!id || !/^Q\d+$/.test(id)) continue;
    const ent = (await entidades([id]))[id];
    if (ent && idsDe(ent, "P31").includes("Q5") && cidadania(ent)) return ent;
  }
  return null;
}
async function peloNome(autor: string): Promise<Ent | null> {
  const { search = [] } = await pedir<{ search?: { id: string; label?: string; match?: { text?: string } }[] }>(`${WD}&action=wbsearchentities&type=item&limit=7&language=pt&uselang=pt&search=${encodeURIComponent(autor)}`);
  if (!search.length) return null;
  const ents = await entidades(search.map((s) => s.id));
  return escolherAutoria(autor, search.flatMap((s) => (ents[s.id] ? [{ nome: s.match?.text ?? s.label ?? "", ent: ents[s.id] }] : [])));
}
async function paisDe(pessoa: Ent): Promise<Pais | null> {
  const id = cidadania(pessoa);
  if (!id) return null;
  const e = (await entidades([id], "labels|claims"))[id];
  const nome = e?.labels?.["pt-br"]?.value ?? e?.labels?.pt?.value ?? e?.labels?.en?.value;
  const codigo = e?.claims?.P297?.[0]?.mainsnak?.datavalue?.value;
  return nome ? { nome, ...(typeof codigo === "string" ? { codigo } : {}) } : null;
}

export async function GET(req: NextRequest) {
  const autor = primeiraAutoria((req.nextUrl.searchParams.get("autor") ?? "").slice(0, 160));
  const titulo = (req.nextUrl.searchParams.get("titulo") ?? "").trim().slice(0, 200);
  if (autor.length < 2) return NextResponse.json({ pais: null });
  let falhou = false;
  const tentar = (p: Promise<Ent | null>) => p.catch(() => { falhou = true; return null; });
  try {
    const obra = titulo ? await tentar(pelaObra(autor, titulo)) : null;
    const pessoa = obra ?? await tentar(peloNome(autor));
    const pais = pessoa ? await paisDe(pessoa) : null;
    // base fora do ar não é "não sabemos": o app pergunta de novo depois
    if (!pais && falhou) return NextResponse.json({ erro: "bases fora do ar" }, { status: 502 });
    return NextResponse.json({ pais, fonte: pais ? (obra ? "obra" : "nome") : null }, { headers: { "Cache-Control": `public, s-maxage=${pais ? 7776000 : 604800}, stale-while-revalidate=7776000` } });
  } catch {
    return NextResponse.json({ erro: "bases fora do ar" }, { status: 502 });
  }
}
