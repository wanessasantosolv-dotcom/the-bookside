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

/** Todas as telas de um clube carregam o clube uma vez só, aqui. */
export default function ClubeLayout({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const rota = usePathname();
  // ajustes e boas-vindas têm topo próprio
  const comTopo = !/\/(ajustes|bem-vinda)$/.test(rota);
  // na jornada as pessoas e os selos já aparecem grandes, no meio
  const comCartoes = !/\/(jornada|conquistas|pessoas|ano)$/.test(rota);
  return (
    <AppShell aba="clubes">
      <div className={`mx-auto flex w-full max-w-[720px] flex-1 flex-col pb-10 ${comTopo ? "lg:max-w-[1600px] lg:px-8" : "lg:max-w-[1120px] lg:px-10"}`}>
        {/* o clube tem as próprias ações: sem o + flutuante por cima */}
        <span data-rodape-acao hidden />
        <ComConta>
          <ClubeProvedor id={id}>
            <PeleDoClube>
              {comTopo ? (
                /* no computador: a carta e o calendário ficam parados; só o meio rola */
                <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-6 lg:pt-3 xl:grid-cols-[320px_minmax(0,1fr)_290px]">
                  <aside className="sticky top-3 hidden max-h-[calc(100dvh-24px)] space-y-3 overflow-y-auto lg:block">
                    <CartaDoClube alta />
                    <div className="xl:hidden">
                      <CalendarioDoClube />
                    </div>
                    {comCartoes ? (
                      <div className="space-y-3 xl:hidden">
                        <LateralDoClube />
                      </div>
                    ) : null}
                  </aside>
                  <div className="flex min-w-0 flex-1 flex-col lg:self-stretch">
                    <TopoDoClube />
                    {children}
                  </div>
                  <aside className="sticky top-3 hidden max-h-[calc(100dvh-24px)] space-y-3 overflow-y-auto xl:block">
                    <CalendarioDoClube />
                    {comCartoes ? <LateralDoClube /> : null}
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
