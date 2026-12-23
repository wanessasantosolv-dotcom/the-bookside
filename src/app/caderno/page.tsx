"use client";

import type { CSSProperties } from "react";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { AppShell } from "@/components/AppShell";
import { Caderno } from "@/components/caderno/Caderno";
import { useHidratado } from "@/components/PerfilHidratacao";
import { usePerfil } from "@/lib/perfil-store";

/** Caderno de leitura: só para a própria conta (privado). Acesso pelo perfil e pela jornada. */
export default function CadernoPage() {
  const hidratado = useHidratado();
  const email = usePerfil((s) => s.email);
  return (
    <AppShell aba="perfil" imersivo menuCelular={false} style={{ "--topo": "0px", "--altura-menu": "0px" } as CSSProperties}>
      <div className="flex-1 bg-[#e4e1d8]">
        {!hidratado ? <Carregamento painel texto="abrindo seu caderno…" forma="conversa"/> : !email ? <p className="p-6 text-[14px] text-cinza">Entre na sua conta para abrir seu caderno de leitura.</p> : <Caderno />}
      </div>
    </AppShell>
  );
}
