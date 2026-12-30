"use client";

import Link from "next/link";
import { Avatar, BotaoSeguir } from "@/components/social/Pessoas";
import { Titulo } from "@/components/ui/Titulo";
import { nomeDe, sugestoesDePessoas, useConsulta, useMeuId } from "@/lib/social";

/** três pessoas para seguir, na coluna do lado do feed */
export function QuemSeguir() {
  const eu = useMeuId();
  const lista = useConsulta(() => (eu ? sugestoesDePessoas().catch(() => []) : Promise.resolve([])), [eu]).dados?.slice(0, 3);
  if (!lista?.length) return null;
  return (
    <section aria-label="quem seguir" className="rounded-3xl bg-creme-quente p-4">
      <div className="flex items-baseline justify-between gap-3">
        <Titulo>quem seguir</Titulo>
        <Link href="/pessoas" className="text-[13px] font-semibold text-bordo">ver mais</Link>
      </div>
      <ul className="mt-2">
        {lista.map((p) => (
          <li key={p.id} className="flex min-h-14 items-center gap-3">
            <Link href={`/u/${p.usuario}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar pessoa={p} tamanho={36} />
              <span className="min-w-0"><b className="block truncate text-[14px] font-semibold">{nomeDe(p)}</b><span className="block truncate text-[12px] text-cinza">{p.motivo}</span></span>
            </Link>
            <BotaoSeguir id={p.id} seguindo={false} mini />
          </li>
        ))}
      </ul>
    </section>
  );
}
