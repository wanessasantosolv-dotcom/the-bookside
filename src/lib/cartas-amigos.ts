"use client";

import { meusClubes } from "@/lib/clubes";
import { CARTAS, ehCarta, type CartaId, type Forma } from "@/lib/entrelinhas";
import { idsQueSigo, meuId, type PessoaResumo } from "@/lib/social";
import { supabase } from "@/lib/supabase";

/*
 * As cartas das outras pessoas, sempre só as que cada uma escolheu mostrar no
 * perfil (cartaLiteraria). Respostas e pontos nunca saem da conta de ninguém.
 */
export type PessoaComCarta = { pessoa: PessoaResumo; carta: CartaId; forma: Forma | null };

async function cartasDe(ids: string[]): Promise<PessoaComCarta[]> {
  if (!supabase || !ids.length) return [];
  const { data, error } = await supabase.from("perfis_publicos").select("id,usuario,nome,foto,carta:dados->cartaLiteraria").in("id", ids);
  if (error) throw error;
  return (data ?? []).flatMap((p) => {
    const c = p.carta as { carta?: string; forma?: Forma } | null;
    return ehCarta(c?.carta) ? [{ pessoa: { id: p.id, usuario: p.usuario, nome: p.nome, foto: p.foto }, carta: c.carta, forma: c.forma ?? null }] : [];
  });
}

/** quem eu sigo e mostra a carta */
export async function cartasDosAmigos() {
  return cartasDe([...(await idsQueSigo())].slice(0, 300));
}

/** o meu clube com mais gente, com as cartas de quem mostra */
export async function cartasDoClube(): Promise<{ nome: string; cartas: PessoaComCarta[] } | null> {
  const clubes = (await meusClubes()).filter((c) => c.membros.length > 1).sort((a, b) => b.membros.length - a.membros.length);
  const c = clubes[0];
  if (!c) return null;
  const eu = meuId();
  const cartas = await cartasDe(c.membros.filter((id) => id !== eu));
  return cartas.length ? { nome: c.nome, cartas } : null;
}

/** quantas pessoas mostram cada carta (supabase/cartas-no-bookside-2026-12-09.sql) */
export async function contagemDasCartas(): Promise<Record<CartaId, number> | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("cartas_no_bookside");
  if (error || !data) return null;
  const conta = Object.fromEntries(CARTAS.map((c) => [c, 0])) as Record<CartaId, number>;
  for (const r of data as { carta: string; quantas: number }[]) if (ehCarta(r.carta)) conta[r.carta] = Number(r.quantas);
  return Object.values(conta).some(Boolean) ? conta : null;
}
