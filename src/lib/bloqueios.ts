"use client";

import { create } from "zustand";
import { supabase } from "@/lib/supabase";

type Estado = { ids: Set<string>; carregado: boolean };
export const useBloqueios = create<Estado>(() => ({ ids: new Set(), carregado: false }));

let carregando: Promise<Set<string>> | null = null;

/** quem eu bloqueei. Se o banco ainda não tem a tabela, ninguém está bloqueado. */
export function bloqueados(): Promise<Set<string>> {
  if (useBloqueios.getState().carregado) return Promise.resolve(useBloqueios.getState().ids);
  if (!supabase) return Promise.resolve(new Set());
  carregando ??= (async () => {
    try {
      const { data, error } = await supabase!.from("bloqueios").select("bloqueado");
      const ids = new Set<string>(error ? [] : (data ?? []).map((r) => r.bloqueado as string));
      useBloqueios.setState({ ids, carregado: true });
      return ids;
    } catch {
      return new Set<string>();
    } finally {
      carregando = null;
    }
  })();
  return carregando;
}

export async function bloquearPessoa(id: string) {
  if (!supabase) throw new Error("sem conta");
  const { error } = await supabase.rpc("bloquear_pessoa", { p_id: id });
  if (error) throw error;
  useBloqueios.setState((s) => ({ ids: new Set(s.ids).add(id), carregado: true }));
}

export async function desbloquearPessoa(id: string) {
  if (!supabase) throw new Error("sem conta");
  const { error } = await supabase.from("bloqueios").delete().eq("bloqueado", id);
  if (error) throw error;
  useBloqueios.setState((s) => {
    const ids = new Set(s.ids);
    ids.delete(id);
    return { ids, carregado: true };
  });
}
