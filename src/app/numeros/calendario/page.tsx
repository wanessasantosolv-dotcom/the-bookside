"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CalendarioDeLeitura } from "@/components/perfil/CalendarioDeLeitura";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Voltar } from "@/components/Voltar";
import { usePerfil } from "@/lib/perfil-store";

export default function CalendarioPage() {
  const hidratado = useHidratado();
  const livros = usePerfil((s) => s.livros);
  const [ano,setAno]=useState<number|undefined>(undefined);
  useEffect(()=>{const y=Number(new URLSearchParams(window.location.search).get("ano"));if(Number.isInteger(y)&&y>=1900&&y<=new Date().getFullYear())setAno(y)},[]);
  return (
    <AppShell aba="perfil">
      {hidratado ? (
        <div className="flex flex-1 flex-col px-4 pt-2 pb-10 sm:px-6 lg:bg-jornal lg:px-12 lg:pt-8">
          <div className="mx-auto w-full max-w-[760px]">
            <Voltar padrao="/numeros" rotulo="Jornada" className="-ml-2 flex min-h-11 w-fit items-center px-2 text-[13px] font-semibold text-bordo" />
            <CalendarioDeLeitura key={ano??"atual"} livros={livros} anoSelecionado={ano} />
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
