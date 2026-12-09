import type { Perfil } from "@/lib/perfil-store";
import { supabase } from "@/lib/supabase";

/*
 * O gênero de quem usa o app, perguntado no cadastro. Fica nos dados privados
 * da conta (Auth), nunca em perfis.dados, que outras pessoas logadas podem ler.
 * O perfil guarda só a forma (m/f) do nome dos resultados do teste.
 */
export const GENEROS_PESSOA = [
  ["mulher", "mulher"],
  ["homem", "homem"],
  ["nao-binario", "não binário"],
  ["nao-dizer", "prefiro não dizer"],
] as const;
export type GeneroPessoa = (typeof GENEROS_PESSOA)[number][0];

export function generoDaConta(usuario: { user_metadata?: Record<string, unknown> } | null): GeneroPessoa | null {
  const g = usuario?.user_metadata?.genero;
  return GENEROS_PESSOA.find(([id]) => id === g)?.[0] ?? null;
}

/** fora do feminino, vale o masculino, como no resto dos textos do app */
export const formaDoGenero = (g: GeneroPessoa): NonNullable<Perfil["tratamento"]> => (g === "mulher" ? "f" : "m");

/** guarda na conta; sem conta (modo local), não há onde guardar e fica só a forma */
export async function guardarGenero(genero: GeneroPessoa) {
  if (!supabase) return;
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session) await supabase.auth.updateUser({ data: { genero } });
  } catch {
    /* sem internet: a forma já ficou no perfil; dá para escolher de novo em editar perfil */
  }
}
