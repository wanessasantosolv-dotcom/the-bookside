import { guardado, livrosDe } from "@/lib/estantes-publicas";
import { livrosDaLista } from "@/lib/listas";
import type { EstantePropria, LivroSalvo } from "@/lib/perfil-store";
import { supabase } from "@/lib/supabase";

/** uma lista pública de outra pessoa (ou minha), como aparece para a comunidade */
export type ListaDaComunidade = { dono: string; criador: string; estante: EstantePropria; livros: LivroSalvo[] };

export const chaveDaLista = (dono: string, lista: string) => `${dono}:${lista}`;

/** só o que a lista mostra: nada de baixar a estante inteira de cada pessoa */
const CAMPOS: (keyof LivroSalvo)[] = ["id", "titulo", "autor", "capa", "paginas", "estantes"];

/** as listas públicas dos perfis mais recentes ou, com `dono`, só as dessa pessoa */
async function buscarListas(dono?: string): Promise<ListaDaComunidade[]> {
  if (!supabase) return [];
  const base = supabase.from("perfis_publicos").select("id,nome,usuario,estantes:dados->estantesProprias").not("usuario", "is", null);
  const { data, error } = await (dono ? base.eq("id", dono) : base.order("atualizado_em", { ascending: false }).limit(100));
  if (error) throw error;
  const perfis = (data ?? [])
    .map((p) => ({ ...p, publicas: ((p.estantes ?? []) as unknown as EstantePropria[]).filter((e) => e.publica === true) }))
    .filter((p) => p.publicas.length);
  const livros = await livrosDe(perfis.map((p) => p.id), { campos: CAMPOS });
  return perfis.flatMap((p) =>
    p.publicas.map((e) => ({
      dono: p.id,
      criador: p.nome || p.usuario || "leitor",
      estante: e,
      livros: livrosDaLista(e, livros.get(p.id) ?? []).map((l) => ({ id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, paginas: l.paginas })),
    })),
  );
}

/** guardadas por alguns minutos: abrir estantes e descobrir não baixa tudo de novo */
export const carregarListasPublicas = () => guardado("listas-publicas", 3 * 60_000, () => buscarListas());

/** uma lista aberta por link que não está entre as mais recentes */
export async function carregarListaPublica(dono: string, estante: string) {
  return (await buscarListas(dono)).find((l) => l.estante.id === estante) ?? null;
}

export type Curtidas = { total: Record<string, number>; minhas: Set<string> };

/** as curtidas de várias listas numa consulta só (em páginas de mil). null quando não dá para ler. */
export async function curtidasDasListas(donos: string[], eu: string | null): Promise<Curtidas | null> {
  if (!supabase || !donos.length) return null;
  const total: Record<string, number> = {};
  const minhas = new Set<string>();
  const unicos = [...new Set(donos)];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase.from("curtidas_estantes").select("dono,estante,autor").in("dono", unicos).order("dono").order("estante").order("autor").range(de, de + 999);
    if (error) return null;
    for (const c of data ?? []) {
      const k = chaveDaLista(c.dono, c.estante);
      total[k] = (total[k] ?? 0) + 1;
      if (c.autor === eu) minhas.add(k);
    }
    if ((data?.length ?? 0) < 1000) return { total, minhas };
  }
}
