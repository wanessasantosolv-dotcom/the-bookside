const branchesDasPropostas = ["homologação", "feat/inicio-direcoes-visuais"];
const bancoDeHomologacao = "pjvujkqdgomqtbvbxmlc.supabase.co";

export const previewDoInicio =
  process.env.NEXT_PUBLIC_VERCEL_ENV === "preview" &&
  branchesDasPropostas.includes(process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF ?? "");

export function usaBancoDaHomologacao(url?: string) {
  try {
    const destino = new URL(url ?? "");
    return destino.protocol === "https:" && destino.hostname === bancoDeHomologacao;
  } catch {
    return false;
  }
}

export function configuracaoSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const publicavel = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const chave = previewDoInicio ? publicavel : anon || publicavel;

  if (!url || !chave || (previewDoInicio && !usaBancoDaHomologacao(url))) return null;
  return { url, chave };
}

export const laboratorioDeLombadas =
  process.env.NEXT_PUBLIC_VERCEL_ENV === "preview" &&
  process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF === "homologação";
