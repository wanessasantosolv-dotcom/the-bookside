"use client";

import { Titulo } from "@/components/ui/Titulo";
import { AppShell } from "@/components/AppShell";
import { ColecaoConquistas } from "@/components/conquistas/Conquistas";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Voltar } from "@/components/Voltar";

/** a coleção de conquistas: as que a pessoa já tem e as que faltam */
export default function ConquistasPage() {
  const hidratado = useHidratado();
  return (
    <AppShell aba="perfil">
      <div className="flex-1 bg-creme text-ameixa">
        <header className="largura-app mx-auto flex h-14 w-full max-w-[1000px] items-center gap-1 pr-2 pl-1 lg:h-20">
          <Voltar padrao="/perfil" className="grid size-11 place-items-center text-ameixa"><span className="sr-only">voltar</span><svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg></Voltar>
          <Titulo nivel="tela">conquistas</Titulo>
        </header>
        {hidratado ? <ColecaoConquistas /> : null}
      </div>
    </AppShell>
  );
}
