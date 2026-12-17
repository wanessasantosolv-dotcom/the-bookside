"use client";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, type ReactNode } from "react";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { useNuvem } from "@/lib/nuvem";

/** Com o Supabase ligado, as telas do app pedem login. Sem Supabase (modo local), não faz nada. */
export function ExigeConta({ children }: { children: ReactNode }) {
  const router = useRouter();
  const estado = useNuvem((s) => s.estado);
  const id = useNuvem((s) => s.usuario?.id);
  useEffect(() => {
    if (estado === "sem-conta") router.replace("/entrar");
  }, [estado, router]);
  // Não monta componentes com os dados antigos enquanto autentica outra conta.
  if (estado !== "desligada" && (!id || estado === "carregando")) return <Carregamento tela marca texto="abrindo seu perfil…" />;
  return <Fragment key={id ?? "local"}>{children}</Fragment>;
}
