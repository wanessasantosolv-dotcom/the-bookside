"use client";

import { create } from "zustand";
import { supabase } from "@/lib/supabase";

type Estado = { ids: Set<string>; carregado: boolean; mudos: Set<string>; mudosCarregado: boolean };
export const useBloqueios = create<Estado>(() => ({ ids: new Set(), carregado: false, mudos: new Set(), mudosCarregado: false }));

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

let carregandoMudos: Promise<Set<string>> | null = null;

/** quem eu silenciei (só some do meu feed; a pessoa não sabe) */
export function silenciados(): Promise<Set<string>> {
  if (useBloqueios.getState().mudosCarregado) return Promise.resolve(useBloqueios.getState().mudos);
  if (!supabase) return Promise.resolve(new Set());
  carregandoMudos ??= (async () => {
    try {
      const { data, error } = await supabase!.from("silenciados").select("silenciado");
      const mudos = new Set<string>(error ? [] : (data ?? []).map((r) => r.silenciado as string));
      useBloqueios.setState({ mudos, mudosCarregado: true });
      return mudos;
    } catch {
      return new Set<string>();
    } finally {
      carregandoMudos = null;
    }
  })();
  return carregandoMudos;
}

/** bloqueadas + silenciadas: o que os feeds e as listas escondem de mim */
export async function ocultos(): Promise<Set<string>> {
  const [b, s] = await Promise.all([bloqueados(), silenciados()]);
  return new Set([...b, ...s]);
}

export async function silenciarPessoa(id: string) {
  if (!supabase) throw new Error("sem conta");
  const { error } = await supabase.from("silenciados").insert({ silenciado: id });
  if (error && error.code !== "23505") throw error;
  useBloqueios.setState((s) => ({ mudos: new Set(s.mudos).add(id), mudosCarregado: true }));
}

export async function reativarPessoa(id: string) {
  if (!supabase) throw new Error("sem conta");
  const { error } = await supabase.from("silenciados").delete().eq("silenciado", id);
  if (error) throw error;
  useBloqueios.setState((s) => {
    const mudos = new Set(s.mudos);
    mudos.delete(id);
    return { mudos, mudosCarregado: true };
  });
}

export type MotivoDenuncia = "spam" | "assedio" | "falso" | "improprio" | "outro";

export async function denunciarPessoa(id: string, motivo: MotivoDenuncia, detalhe: string) {
  if (!supabase) throw new Error("sem conta");
  const { error } = await supabase.from("denuncias").insert({ denunciado: id, motivo, detalhe: detalhe.trim().slice(0, 1000) || null });
  if (error) throw error;
}
