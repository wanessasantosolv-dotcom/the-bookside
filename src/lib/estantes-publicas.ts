"use client";

import { visiveis } from "@/lib/ocultos";
import type { LivroSalvo } from "@/lib/perfil-store";
import { supabase } from "@/lib/supabase";

/*
 * Os livros das outras pessoas, gastando pouco: o banco manda só os livros e os campos
 * que a tela usa (função livros_de, em supabase/gastar-menos-dados-2026-12-09.sql).
 * Sem a função no banco, vale o jeito antigo, com a resposta guardada por meia hora.
 */

const CACHE = "bookside-dados";
const MINUTO = 60_000;

/** guarda a resposta no aparelho por um tempo; sem suporte a cache, busca sempre */
export async function guardado<T>(chave: string, validade: number, buscar: () => Promise<T>): Promise<T> {
  let cache: Cache | null = null;
  const endereco = `/_dados/${encodeURIComponent(chave)}`;
  try {
    cache = await caches.open(CACHE);
    const r = await cache.match(endereco);
    if (r) {
      const { em, dados } = (await r.json()) as { em: number; dados: T };
      if (Date.now() - em < validade) return dados;
    }
  } catch {
    cache = null;
  }
  const dados = await buscar();
  try {
    await cache?.put(endereco, new Response(JSON.stringify({ em: Date.now(), dados })));
  } catch {
    /* sem espaço: segue sem guardar */
  }
  return dados;
}

/** ao sair da conta, nada do que foi guardado fica no aparelho */
export function esquecerGuardados() {
  try {
    void caches.delete(CACHE).catch(() => {});
  } catch {
    /* navegador sem cache */
  }
}

/** um nome curto para uma lista de ids (muda se a lista mudar) */
export const resumoDe = (ids: string[]) => {
  let h = 5381;
  for (const c of [...ids].sort().join()) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return `${ids.length}-${h.toString(36)}`;
};

/** título comparável: sem acento, pontuação nem maiúsculas (igual ao da função no banco) */
export const chaveDeTitulo = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

type Filtro = {
  campos?: (keyof LivroSalvo)[];
  status?: NonNullable<LivroSalvo["status"]>[];
  /** só estes livros: pelo id ou, se vier o título, também por ele */
  livros?: { id: string; titulo?: string }[];
};

let semFuncao = false;

export async function livrosDe(ids: string[], { campos, status, livros }: Filtro): Promise<Map<string, LivroSalvo[]>> {
  const unicos = [...new Set(ids)];
  if (!supabase || !unicos.length) return new Map();
  const db = supabase;
  const chaves = livros?.flatMap((l) => (l.titulo ? [chaveDeTitulo(l.titulo)] : [])).filter(Boolean);
  if (!semFuncao) {
    const partes = await Promise.all(
      Array.from({ length: Math.ceil(unicos.length / 200) }, (_, i) =>
        db.rpc("livros_de", {
          p_ids: unicos.slice(i * 200, (i + 1) * 200),
          // "oculto" sempre vem junto: é o que deixa o app esconder o livro
          p_campos: campos ? [...campos, "oculto"] : null,
          p_status: status ?? null,
          p_livros: livros?.map((l) => l.id) ?? null,
          p_chaves: chaves?.length ? chaves : null,
        }),
      ),
    );
    const erro = partes.find((p) => p.error)?.error;
    if (!erro) return new Map(partes.flatMap((p) => (p.data ?? []) as { id: string; livros: LivroSalvo[] }[]).map((p) => [p.id, visiveis(p.livros ?? [])]));
    if (erro.code !== "PGRST202" && erro.code !== "42883") throw erro;
    semFuncao = true;
  }
  const linhas = await guardado(`estantes|${resumoDe(unicos)}`, 30 * MINUTO, async () => {
    const { data, error } = await db.from("perfis_publicos").select("id,livros:dados->livros").in("id", unicos);
    if (error) throw error;
    return (data ?? []) as unknown as { id: string; livros: LivroSalvo[] | null }[];
  });
  return new Map(
    linhas.map((p) => [
      p.id,
      visiveis(Array.isArray(p.livros) ? p.livros : []).filter(
        (l) =>
          (!status || (l.status && status.includes(l.status))) &&
          (!livros || livros.some((x) => x.id === l.id) || !!chaves?.includes(chaveDeTitulo(l.titulo ?? ""))),
      ),
    ]),
  );
}
