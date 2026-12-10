"use client";

import type { ReactNode } from "react";
import { useModoEscuro } from "@/components/Aparencia";
import { usePerfil } from "@/lib/perfil-store";
import { estanteDoPerfil } from "@/lib/temas";

/**
 * Aplica o estilo de estante escolhido em editar perfil às estantes da própria pessoa.
 * No "automático" nada muda. Fica só em volta destas telas, para não alcançar
 * as estantes de outras pessoas nem as dos clubes.
 */
export function SuaEstante({ children }: { children: ReactNode }) {
  const escolha = usePerfil((s) => s.estiloEstante ?? "auto");
  const tema = usePerfil((s) => s.tema);
  const escuro = useModoEscuro();
  const { estilo, atributo } = estanteDoPerfil(escolha, tema, escuro);
  if (escolha === "auto") return <>{children}</>;
  return (
    <div className="contents" style={estilo} data-previa-estante={atributo}>
      {children}
    </div>
  );
}
