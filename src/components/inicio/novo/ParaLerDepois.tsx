"use client";

import Link from "next/link";
import { useMemo } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { Titulo } from "@/components/ui/Titulo";
import { corDoLivro } from "@/lib/cores";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** os livros que você guardou, numa fileira de capas */
export function ParaLerDepois() {
  const livros = usePerfil((s) => s.livros);
  const lista = useMemo(() => livros.filter((l) => l.status === "quero").sort((a, b) => (b.adicionadoEm ?? "").localeCompare(a.adicionadoEm ?? "")).slice(0, 30), [livros]);
  if (!lista.length) return null;
  return (
    <section aria-labelledby="para-ler-depois">
      <div className="flex min-h-9 items-center justify-between">
        <Titulo id="para-ler-depois">para ler depois</Titulo>
        <Link href="/estantes/quero-ler" className="text-[13px] font-bold text-bordo">ver a lista</Link>
      </div>
      {/* arrasta para o lado; a próxima capa aparece pela metade para avisar */}
      <ul className="-mx-4 mt-1 flex snap-x scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:scroll-px-0 lg:gap-4 lg:px-0 [&::-webkit-scrollbar]:hidden">
        {lista.map((l) => (
          <li key={l.id} className="w-[21.5%] max-w-[104px] flex-none snap-start lg:w-[94px]"><Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)}><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" /></Link></li>
        ))}
      </ul>
    </section>
  );
}
