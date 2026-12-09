import type { Perfil } from "@/lib/perfil-store";
import { supabase } from "@/lib/supabase";

/*
 * Quem é a pessoa: gênero, nascimento e cidade, perguntados no cadastro. Ficam
 * nos dados privados da conta (Auth), nunca em perfis.dados, que outras pessoas
 * logadas podem ler. O perfil guarda só a forma (m/f) do nome da carta do teste.
 */
export const GENEROS_PESSOA = [
  ["mulher", "mulher"],
  ["homem", "homem"],
  ["nao-binario", "não binário"],
  ["nao-dizer", "prefiro não dizer"],
] as const;
export type GeneroPessoa = (typeof GENEROS_PESSOA)[number][0];

export type DadosPessoais = { genero: GeneroPessoa | null; nascimento: string; cidade: string };

/** nascimento em AAAA-MM-DD; vazio quando a pessoa não informou */
export function dadosDaConta(usuario: { user_metadata?: Record<string, unknown> } | null): DadosPessoais {
  const m = usuario?.user_metadata ?? {};
  return {
    genero: GENEROS_PESSOA.find(([id]) => id === m.genero)?.[0] ?? null,
    nascimento: typeof m.nascimento === "string" ? m.nascimento : "",
    cidade: typeof m.cidade === "string" ? m.cidade : "",
  };
}

export const IDADE_MINIMA = 13;

/** o que há de errado com a data, ou null se está tudo certo */
export function erroNoNascimento(data: string, hoje = new Date()): string | null {
  const [a, m, d] = data.split("-").map(Number);
  const dia = new Date(a, m - 1, d);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || dia.getMonth() !== m - 1 || a < 1900 || dia > hoje) return "confira a data de nascimento.";
  if (new Date(a + IDADE_MINIMA, m - 1, d) > hoje) return `o bookside é para quem tem ${IDADE_MINIMA} anos ou mais.`;
  return null;
}

/** quem nasceu em 29 de fevereiro comemora no dia 28 nos anos comuns */
export function fazAniversario(nascimento: string, hoje = new Date()) {
  if (!nascimento) return false;
  const [, m, d] = nascimento.split("-").map(Number);
  const bissexto = new Date(hoje.getFullYear(), 1, 29).getMonth() === 1;
  return hoje.getMonth() + 1 === m && hoje.getDate() === (m === 2 && d === 29 && !bissexto ? 28 : d);
}

/** fora do feminino, vale o masculino, como no resto dos textos do app */
export const formaDoGenero = (g: GeneroPessoa): NonNullable<Perfil["tratamento"]> => (g === "mulher" ? "f" : "m");

/** guarda na conta e diz se deu certo; sem conta (modo local), não há onde guardar */
export async function guardarDadosPessoais(dados: Partial<DadosPessoais>): Promise<boolean> {
  if (!supabase) return true;
  try {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return true;
    const { error } = await supabase.auth.updateUser({ data: dados });
    return !error;
  } catch {
    return false;
  }
}
