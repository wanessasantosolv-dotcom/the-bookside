import type { Perfil } from "@/lib/perfil-store";

/** depois de entrar: quem já terminou o cadastro vai para o início; os outros, para o único passo que falta */
export function destinoDoPerfil(perfil: Pick<Perfil, "onboardingConcluido">) {
  return perfil.onboardingConcluido ? "/inicio" : "/criar-perfil/nome";
}
