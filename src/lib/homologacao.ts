const branchDoRedesign = "feat/inicio-direcoes-visuais";
const bancoDeHomologacao = "pjvujkqdgomqtbvbxmlc.supabase.co";

export const previewDoInicio =
  process.env.NEXT_PUBLIC_VERCEL_ENV === "preview" &&
  process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF === branchDoRedesign;

export function usaBancoDaHomologacao(url?: string) {
  try {
    const destino = new URL(url ?? "");
    return destino.protocol === "https:" && destino.hostname === bancoDeHomologacao;
  } catch {
    return false;
  }
}
