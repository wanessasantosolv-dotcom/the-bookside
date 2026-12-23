"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import Link from "next/link";
import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Voltar } from "@/components/Voltar";
import { ComConta } from "@/components/social/Estados";
import { ConversaPublicacao } from "@/components/comunidade/ConversaPublicacao";

function Publicacao() {
  const { id } = useParams<{ id: string }>();
  const daComunidade = useSearchParams().get("de") === "comunidade";
  const classeVoltar = "-ml-2 flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo";
  return (
    <AppShell aba={daComunidade ? "comunidade" : "inicio"}>
      <div className="largura-app flex flex-1 flex-col lg:bg-jornal lg:px-12 lg:py-8">
        <div className="flex flex-1 flex-col lg:max-w-[720px]">
          <header className="flex items-center justify-between px-6 pt-2 lg:px-0 lg:pt-0">
            {daComunidade ? (
              <Link href={`/comunidade#publicacao-${id}`} scroll={false} className={classeVoltar}>‹ comunidade</Link>
            ) : <Voltar padrao="/comunidade" className={classeVoltar} />}
            <span className="text-[11px] font-semibold tracking-[.16em] text-bordo uppercase">publicação</span>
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
