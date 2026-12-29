"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import { Carregamento } from "@/components/ui/EstadoVisual";

/** A comunidade agora é o feed do início; os endereços antigos continuam levando ao lugar certo. */
export function Comunidade() {
  const router = useRouter();
  useEffect(() => {
    const { search, hash } = window.location;
    const aba = new URLSearchParams(search).get("aba");
    if (aba === "desafios") router.replace("/juntos?ver=desafios");
    else if (aba === "junto" || aba === "clubes") router.replace("/juntos");
    else router.replace(`/inicio${search}${hash}`, { scroll: false });
  }, [router]);
  return <AppShell aba="inicio"><Carregamento painel texto="abrindo o feed…" forma="inicio" /></AppShell>;
}
