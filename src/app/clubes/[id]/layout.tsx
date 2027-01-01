"use client";

import { useParams, usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { ClubeProvedor } from "@/components/clube/Contexto";
import { PeleDoClube } from "@/components/clube/Pele";
import { TopoDoClube } from "@/components/clube/Topo";
import { ComConta } from "@/components/social/Estados";

/** Todas as telas de um clube carregam o clube uma vez só, aqui. */
export default function ClubeLayout({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const rota = usePathname();
  // ajustes, boas-vindas e as estantes abertas têm topo próprio
  const imersivo = rota.endsWith("/bem-vinda");
  const comTopo = !/\/(ajustes|bem-vinda|estante\/[^/]+)$/.test(rota);
  return (
    <AppShell aba="clubes" imersivo={imersivo}>
      <div className={`mx-auto flex w-full min-w-0 flex-1 flex-col ${imersivo ? "max-w-none" : "largura-app max-w-[720px] pb-10 lg:max-w-[1120px] lg:px-10"}`}>
        {/* o clube tem as próprias ações: sem o + flutuante por cima */}
        <span data-rodape-acao data-sem-mais hidden />
        <ComConta>
          <ClubeProvedor id={id}>
            <PeleDoClube>
              {comTopo ? (
                <div className="flex min-w-0 flex-1 flex-col lg:pt-3">
                  <TopoDoClube />
                  {children}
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
