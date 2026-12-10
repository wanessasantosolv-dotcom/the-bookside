"use client";

import { useParams, usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { CalendarioDoClube } from "@/components/clube/CalendarioDoClube";
import { CartaDoClube } from "@/components/clube/CartaDoClube";
import { ClubeProvedor } from "@/components/clube/Contexto";
import { LateralDoClube } from "@/components/clube/LateralDoClube";
import { PeleDoClube } from "@/components/clube/Pele";
import { TopoDoClube } from "@/components/clube/Topo";
import { ComConta } from "@/components/social/Estados";
import { useColuna } from "@/lib/coluna";

/** Todas as telas de um clube carregam o clube uma vez só, aqui. */
export default function ClubeLayout({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const rota = usePathname();
  const coluna = useColuna();
  // ajustes e boas-vindas têm topo próprio
  const comTopo = !/\/(ajustes|bem-vinda)$/.test(rota);
  // na jornada as pessoas e os selos já aparecem grandes, no meio
  const comCartoes = !/\/(jornada|conquistas|pessoas|ano)$/.test(rota);
  return (
    <AppShell aba="clubes">
      <div className={`mx-auto flex w-full max-w-[720px] flex-1 flex-col pb-10 ${comTopo ? "lg:max-w-[1600px] lg:px-8 lg:pb-0" : "lg:max-w-[1120px] lg:px-10"}`}>
        {/* o clube tem as próprias ações: sem o + flutuante por cima */}
        <span data-rodape-acao hidden />
        <ComConta>
          <ClubeProvedor id={id}>
            <PeleDoClube>
              {comTopo ? (
                /* no computador: a carta e o calendário ficam parados; só o meio rola */
                <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-6 lg:pt-3 xl:grid-cols-[320px_minmax(0,1fr)_290px]">
                  <aside className="sticky top-3 hidden max-h-[calc(100dvh-24px)] space-y-3 overflow-y-auto [scrollbar-width:none] lg:block">
                    {/* em tela média a carta é a baixa, para o que está embaixo aparecer */}
                    <CartaDoClube alta={coluna === "largo"} />
                    <div className="xl:hidden">
                      <CalendarioDoClube />
                    </div>
                    {comCartoes && coluna === "medio" ? (
                      <div className="space-y-3">
                        <LateralDoClube />
                      </div>
                    ) : null}
                  </aside>
                  <div className="flex min-w-0 flex-1 flex-col lg:min-h-[calc(100dvh-var(--topo)-var(--altura-menu)-24px)] lg:self-stretch">
                    <TopoDoClube />
                    {children}
                  </div>
                  <aside className="sticky top-3 hidden h-[calc(100dvh-24px)] flex-col gap-2.5 overflow-y-auto [scrollbar-width:none] xl:flex [&>*]:flex-none [&>*:last-child]:flex-1">
                    <CalendarioDoClube />
                    {comCartoes && coluna === "largo" ? <LateralDoClube /> : null}
                  </aside>
                </div>
              ) : (
                children
              )}
            </PeleDoClube>
          </ClubeProvedor>
        </ComConta>
      </div>
    </AppShell>
  );
}
