import type { Perfil } from "@/lib/perfil-store";

export function destinoDoPerfil(perfil: Pick<Perfil, "onboardingConcluido" | "nome" | "usuario" | "tratamento">) {
  if (perfil.onboardingConcluido) return "/inicio";
  return perfil.nome.trim() && perfil.usuario.trim() && perfil.tratamento ? "/criar-perfil/objetivo" : "/criar-perfil/nome";
}
