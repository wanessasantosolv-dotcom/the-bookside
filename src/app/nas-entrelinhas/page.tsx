"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { Suspense } from "react";
import { Oraculo } from "@/components/entrelinhas/Oraculo";

export default function NasEntrelinhasPage() {
  return (
    <Suspense fallback={<Carregamento tela texto="abrindo nas entrelinhas…"/>}>
      <Oraculo />
    </Suspense>
  );
}
