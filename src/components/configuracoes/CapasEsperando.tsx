"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import lavado from "@/components/ui/Lavado.module.css";
import { capasPendentes, souAdminDasCapas, type CapaSugerida } from "@/lib/capas-comunidade";

/** só para quem aprova: as capas que estão na fila, no alto das novidades */
export function CapasEsperando() {
  const [capas, setCapas] = useState<CapaSugerida[]>([]);
  useEffect(() => {
    let vivo = true;
    void souAdminDasCapas().then(async (sou) => { const l = sou ? await capasPendentes() : []; if (vivo) setCapas(l); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  if (!capas.length) return null;
  return (
    <Link href="/capas-sugeridas" className={`${lavado.amarelo} flex min-h-20 items-center gap-4 rounded-3xl p-4`}>
      <span aria-hidden className="flex flex-none -space-x-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {capas.slice(0, 3).map((c) => <img key={c.id} src={c.url} alt="" className="h-14 w-10 rounded-md object-cover shadow-md" />)}
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-[15px] leading-tight font-semibold">{capas.length === 1 ? "uma capa esperando você" : `${capas.length} capas esperando você`}</b>
        <span className="mt-0.5 block truncate text-[13px]">{capas[0].titulo}{capas.length > 1 ? " e outras" : ""}</span>
      </span>
      <svg aria-hidden viewBox="0 0 24 24" className="size-5 flex-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>
    </Link>
  );
}
