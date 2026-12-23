"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ComConta } from "@/components/social/Estados";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { FormularioDesafio } from "@/components/desafios/FormularioDesafio";
function Novo() {
  const p = useSearchParams();
  return (
    <FormularioDesafio
      modeloId={p.get("modelo") ?? undefined}
      clubePedido={p.get("clube") ?? undefined}
    />
  );
}
export default function NovoDesafioPage() {
  return (
    <AppShell aba="clubes" menuCelular={false}>
      <ComConta>
        <Suspense
          fallback={<Carregamento painel texto="abrindo novo desafio…" forma="ficha" />}
        >
          <Novo />
        </Suspense>
      </ComConta>
    </AppShell>
  );
}
