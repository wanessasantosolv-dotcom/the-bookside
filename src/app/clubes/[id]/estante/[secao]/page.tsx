"use client";

import { notFound, useParams } from "next/navigation";
import { Lidos } from "@/components/clube/Estante";
import { EstanteEstamosLendo, EstanteQueremos } from "@/components/clube/Escolhas";
import { OQueAmamos } from "@/components/clube/OQueAmamos";

export default function EstanteAbertaDoClube() {
  const { secao } = useParams<{ secao: string }>();
  if (secao === "lendo") return <EstanteEstamosLendo />;
  if (secao === "queremos-ler") return <EstanteQueremos />;
  if (secao === "lidos") return <Lidos />;
  if (secao === "amados") return <OQueAmamos />;
  notFound();
}
