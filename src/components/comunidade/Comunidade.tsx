"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CabecalhoInicial } from "@/components/CabecalhoInicial";
import { Mural } from "@/components/comunidade/Mural";
import { ComConta } from "@/components/social/Estados";

/** Comunidade: o que estão publicando, de todo o app ou só dos amigos. Clubes e leituras a dois moram em /juntos. */
export function Comunidade() {
  const router = useRouter();
  const [pronto, setPronto] = useState(false);
  // endereços antigos (clubes, ler junto, desafios) levam para onde cada coisa foi
  useEffect(() => {
    const aba = new URLSearchParams(window.location.search).get("aba");
    if (aba === "desafios") router.replace("/juntos?ver=desafios");
    else if (aba === "junto" || aba === "clubes") router.replace("/juntos");
    else setPronto(true);
  }, [router]);
  return (
    <AppShell aba="comunidade">
      <CabecalhoInicial ativa="comunidade" />
      <div className="largura-app mx-auto w-full max-w-[680px] flex-1 px-5 pt-2 pb-8 lg:px-8 lg:pt-8">
        <ComConta>{pronto ? <Mural /> : null}</ComConta>
      </div>
    </AppShell>
  );
}
