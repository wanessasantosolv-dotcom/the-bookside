"use client";

import { useEffect, useState } from "react";
import { useModoEscuro } from "@/components/Aparencia";
import { estiloDoPerfil } from "@/lib/tema";
import { AppShell } from "@/components/AppShell";
import { CalendarioDeLeitura } from "@/components/perfil/CalendarioDeLeitura";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Voltar } from "@/components/Voltar";
import { usePerfil } from "@/lib/perfil-store";

export default function CalendarioPage() {
  const hidratado = useHidratado();
  const livros = usePerfil((s) => s.livros);
  const tema = usePerfil((s) => s.tema);
  const modoEscuro = useModoEscuro();
  const [ano,setAno]=useState<number|undefined>(undefined);
  useEffect(()=>{const y=Number(new URLSearchParams(window.location.search).get("ano"));if(Number.isInteger(y)&&y>=1900&&y<=new Date().getFullYear())setAno(y)},[]);
  return (
    <AppShell aba="jornada">
      {hidratado ? (
        <div style={estiloDoPerfil(tema, modoEscuro)} className="largura-app flex flex-1 flex-col bg-creme text-ameixa px-4 pt-2 pb-10 sm:px-6 lg:px-12 lg:pt-8">
          <div className="mx-auto w-full max-w-[760px] lg:mx-0 lg:max-w-none">
            <Voltar padrao="/numeros" rotulo="Jornada" className="-ml-2 flex min-h-11 w-fit items-center px-2 text-[13px] font-semibold text-bordo" />
            <CalendarioDeLeitura key={ano??"atual"} livros={livros} anoSelecionado={ano} />
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
