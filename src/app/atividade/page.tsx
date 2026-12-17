"use client";

import { Titulo } from "@/components/ui/Titulo";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { FeedCompleto } from "@/components/feed/FeedCompleto";
import { Publicar } from "@/components/feed/Publicar";
import { ComConta } from "@/components/social/Estados";
import { Voltar } from "@/components/Voltar";

/** todas as atividades de quem você segue, com o publicar (o início mostra só as mais recentes) */
export default function AtividadesPage() {
  const [versao, setVersao] = useState(0);
  useEffect(() => {
    if (window.location.hash === "#publicar")
      document.getElementById("publicar")?.scrollIntoView({ block: "center" });
  }, []);
  return (
    <AppShell aba="inicio">
      <div className="largura-app mx-auto flex w-full max-w-[850px] flex-1 flex-col px-4 pb-10 sm:px-6 lg:px-10 lg:py-8">
        <header className="flex items-center justify-between pt-2 lg:pt-0">
          <Voltar padrao="/inicio" rotulo="Início" className="-ml-2 flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo" />
        </header>
        <div className="mt-2 mb-4 rounded-[24px_50px_24px_24px] bg-descoberta-suave p-5 sm:p-6">
          <Titulo nivel="tela">feed</Titulo>
          <p className="mt-2 text-sm text-descoberta-tinta">Veja o que as pessoas que você segue estão lendo e avaliando.</p>
        </div>
        <ComConta>
          <div id="publicar" className="mb-4 rounded-[22px] bg-diario-suave p-2">
            <Publicar onPublicado={() => setVersao((v) => v + 1)} />
          </div>
          <FeedCompleto versao={versao} />
        </ComConta>
      </div>
    </AppShell>
  );
}
