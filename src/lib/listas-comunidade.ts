import type { EstantePropria, LivroSalvo } from "@/lib/perfil-store";
import { supabase } from "@/lib/supabase";

/** uma lista pública de outra pessoa (ou minha), como aparece para a comunidade */
export type ListaDaComunidade = { dono: string; criador: string; estante: EstantePropria; livros: LivroSalvo[] };

export const chaveDaLista = (dono: string, lista: string) => `${dono}:${lista}`;

export async function carregarListasPublicas(): Promise<ListaDaComunidade[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("perfis_publicos")
    .select("id,nome,usuario,estantes:dados->estantesProprias,livros:dados->livros")
    .not("usuario", "is", null)
    .order("atualizado_em", { ascending: false })
    .limit(100);
  if (error) throw error;
  const resultado: ListaDaComunidade[] = [];
  for (const p of data ?? []) {
    const estantes = (p.estantes ?? []) as unknown as EstantePropria[];
    const livros = (p.livros ?? []) as unknown as LivroSalvo[];
    for (const e of estantes) {
      if (e.publica !== true) continue;
      const itens = new Map<string, LivroSalvo>();
      for (const l of [...(e.livros ?? []), ...livros.filter((l) => l.estantes?.includes(e.id))])
        itens.set(l.id, { id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, paginas: l.paginas });
      resultado.push({ dono: p.id, criador: p.nome || p.usuario || "leitor", estante: e, livros: [...itens.values()] });
    }
  }
  return resultado;
}

/** quantas curtidas cada lista tem (chave: dono:lista). null quando não dá para ler. */
export async function curtidasDasListas(donos: string[]): Promise<Record<string, number> | null> {
  if (!supabase || !donos.length) return null;
  const { data, error } = await supabase.from("curtidas_estantes").select("dono,estante").in("dono", [...new Set(donos)]);
  if (error) return null;
  const total: Record<string, number> = {};
  for (const c of data ?? []) total[chaveDaLista(c.dono, c.estante)] = (total[chaveDaLista(c.dono, c.estante)] ?? 0) + 1;
  return total;
}
