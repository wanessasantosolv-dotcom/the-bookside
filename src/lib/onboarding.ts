import type { Perfil } from "@/lib/perfil-store";

export function destinoDoPerfil(perfil: Pick<Perfil, "onboardingConcluido" | "nome" | "usuario">) {
  if (perfil.onboardingConcluido) return "/inicio";
  return perfil.nome.trim() && perfil.usuario.trim() ? "/criar-perfil/gostos" : "/criar-perfil/nome";
}
