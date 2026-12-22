"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useClube } from "@/components/clube/Contexto";
import { Lidos } from "@/components/clube/Estante";
import { EstanteEstamosLendo, EstanteQueremos } from "@/components/clube/Escolhas";
import { OQueAmamos } from "@/components/clube/OQueAmamos";

export default function EstanteAbertaDoClube() {
  const { secao } = useParams<{ secao: string }>();
  const { clube } = useClube();
  const conteudo = secao === "lendo" ? <EstanteEstamosLendo emPrateleiras />
    : secao === "queremos-ler" ? <EstanteQueremos emPrateleiras />
    : secao === "lidos" ? <Lidos />
    : secao === "amados" ? <OQueAmamos />
    : null;
  if (!conteudo) notFound();
  return <div className="min-w-0 px-4 pt-4 lg:px-0">
    <Link href={`/clubes/${clube.id}/estante`} className="mb-3 inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-bordo">
      <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
      voltar à estante
    </Link>
    {conteudo}
  </div>;
}
