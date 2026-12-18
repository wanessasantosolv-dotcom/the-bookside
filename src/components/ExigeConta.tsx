"use client";

import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, type ReactNode } from "react";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { nuvemPronta, useNuvem } from "@/lib/nuvem";
import { usePerfil } from "@/lib/perfil-store";
import { consumirDestinoCompartilhado, guardarDestinoCompartilhado } from "@/lib/link-compartilhado";
import { TelaAviso } from "@/components/ui/TelaAviso";
import { Botao, BotaoLink } from "@/components/ui/Botao";

/** Com o Supabase ligado, as telas do app pedem login. Sem Supabase (modo local), não faz nada. */
export function ExigeConta({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const onboardingConcluido = usePerfil(s => s.onboardingConcluido);
  const estado = useNuvem((s) => s.estado);
  const id = useNuvem((s) => s.usuario?.id);
  useEffect(() => {
    if (estado === "sem-conta") {
      if (pathname !== "/entrar") {
        guardarDestinoCompartilhado(window.location.pathname + window.location.search);
        router.replace("/entrar");
      }
    } else if (estado === "erro" && !id) {
      guardarDestinoCompartilhado(window.location.pathname + window.location.search);
    } else if (estado === "salvo" && id && onboardingConcluido && pathname === "/inicio") {
      const destino = consumirDestinoCompartilhado();
      if (destino) router.replace(destino);
    }
  }, [estado, id, onboardingConcluido, pathname, router]);
  if (estado === "erro" && (!id || !nuvemPronta())) return <TelaAviso titulo="não conseguimos abrir sua sessão." texto="confira a conexão e tente novamente. se precisar, entre na sua conta."><Botao onClick={() => window.location.reload()}>tentar de novo</Botao><BotaoLink href="/entrar" variante="contorno">ir para o login</BotaoLink></TelaAviso>;
  // Não monta componentes com os dados antigos enquanto autentica outra conta.
  if (estado !== "desligada" && (!id || estado === "carregando")) return <Carregamento tela marca texto="abrindo seu perfil…" />;
  return <Fragment key={id ?? "local"}>{children}</Fragment>;
}
