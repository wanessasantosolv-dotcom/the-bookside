"use client";

import { useParams, usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { CalendarioDoClube } from "@/components/clube/CalendarioDoClube";
import { CartaDoClube } from "@/components/clube/CartaDoClube";
import { ClubeProvedor } from "@/components/clube/Contexto";
import { PeleDoClube } from "@/components/clube/Pele";
import { TopoDoClube } from "@/components/clube/Topo";
import { ComConta } from "@/components/social/Estados";

/** Todas as telas de um clube carregam o clube uma vez só, aqui. */
export default function ClubeLayout({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const rota = usePathname();
  // ajustes e boas-vindas têm topo próprio
  const comTopo = !/\/(ajustes|bem-vinda)$/.test(rota);
  return (
    <AppShell aba="clubes">
      <div className="mx-auto flex w-full max-w-[720px] flex-1 flex-col pb-10 lg:max-w-[1120px] lg:px-10">
        {/* o clube tem as próprias ações: sem o + flutuante por cima */}
        <span data-rodape-acao hidden />
        <ComConta>
          <ClubeProvedor id={id}>
            <PeleDoClube>
              {comTopo ? (
                <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-6 lg:pt-3 xl:grid-cols-[290px_minmax(0,1fr)]">
                  <aside className="hidden space-y-3 lg:block">
                    <CartaDoClube alta />
                    <CalendarioDoClube />
                  </aside>
                  <div className="flex min-w-0 flex-1 flex-col lg:self-stretch">
                    <TopoDoClube />
                    {children}
                  </div>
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
