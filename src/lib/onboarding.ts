import type { Perfil } from "@/lib/perfil-store";

export function destinoDoPerfil(perfil: Pick<Perfil, "onboardingConcluido" | "nome" | "usuario" | "tratamento">) {
  if (perfil.onboardingConcluido) return "/inicio";
  if (!perfil.nome.trim() || !perfil.usuario.trim()) return "/criar-perfil/nome";
  return perfil.tratamento ? "/criar-perfil/objetivo" : "/criar-perfil/dados";
}
