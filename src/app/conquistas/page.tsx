"use client";

import { AppShell } from "@/components/AppShell";
import { ColecaoConquistas } from "@/components/conquistas/Conquistas";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Topo } from "@/components/ui/Topo";

/** a coleção de conquistas: as que a pessoa já tem e as que faltam */
export default function ConquistasPage() {
  const hidratado = useHidratado();
  return (
    <AppShell aba="perfil">
      <div className="flex-1 bg-creme text-ameixa">
        <Topo padrao="/perfil" className="largura-app mx-auto w-full max-w-[1000px] px-5 pt-2 lg:pt-6">conquistas</Topo>
        {hidratado ? <ColecaoConquistas /> : null}
      </div>
    </AppShell>
  );
}
