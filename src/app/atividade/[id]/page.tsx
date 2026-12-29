"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import Link from "next/link";
import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Titulo } from "@/components/ui/Titulo";
import { SetaVoltar, Voltar } from "@/components/Voltar";
import { ComConta } from "@/components/social/Estados";
import { ConversaPublicacao } from "@/components/comunidade/ConversaPublicacao";

function Publicacao() {
  const { id } = useParams<{ id: string }>();
  const daComunidade = useSearchParams().get("de") === "comunidade";
  return (
    <AppShell aba={daComunidade ? "comunidade" : "inicio"}>
      <div className="largura-app flex flex-1 flex-col mx-auto w-full max-w-[720px] lg:max-w-[1120px] lg:px-10 lg:py-6">
        <div className="flex flex-1 flex-col">
          <header className="flex min-h-14 items-center gap-2 px-5 lg:mb-4 lg:px-0">
            {daComunidade ? (
              <Link href={`/comunidade#publicacao-${id}`} scroll={false} aria-label="voltar para a comunidade" className="-ml-3 grid size-11 flex-none place-items-center rounded-full"><SetaVoltar /></Link>
            ) : <Voltar padrao="/comunidade" />}
            <Titulo nivel="tela">publicação</Titulo>
          </header>
          <ComConta>
            <ConversaPublicacao key={id} id={id} daComunidade={daComunidade} />
          </ComConta>
        </div>
      </div>
    </AppShell>
  );
}

export default function AtividadePage() {
  return <Suspense fallback={<Carregamento painel texto="abrindo a publicação…" forma="conversa"/>}><Publicacao /></Suspense>;
}
