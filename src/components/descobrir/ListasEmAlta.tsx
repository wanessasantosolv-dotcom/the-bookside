"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GradeDeListas } from "@/components/listas/Pecas";
import { enderecoDaLista } from "@/components/listas/Listas";
import { Titulo } from "@/components/ui/Titulo";
import { carregarListasPublicas, chaveDaLista, curtidasDasListas, type ListaDaComunidade } from "@/lib/listas-comunidade";
import { useMeuId } from "@/lib/social";

/** as listas públicas mais salvas; o resto fica na aba listas */
export function ListasEmAlta() {
  const eu = useMeuId();
  const [duas, setDuas] = useState<{ l: ListaDaComunidade; n: number }[]>([]);
  useEffect(() => {
    let ativo = true;
    void (async () => {
      const todas = (await carregarListasPublicas()).filter((l) => l.livros.length && l.dono !== eu);
      const total = (await curtidasDasListas(todas.map((l) => l.dono), eu))?.total ?? {};
      if (ativo) setDuas(todas.map((l) => ({ l, n: total[chaveDaLista(l.dono, l.estante.id)] ?? 0 })).sort((a, b) => b.n - a.n).slice(0, 2));
    })().catch(() => {});
    return () => {
      ativo = false;
    };
  }, [eu]);
  if (!duas.length) return null;
  return (
    <section aria-labelledby="listas-em-alta" className="min-w-0">
      <div className="mb-1 flex items-center justify-between gap-2">
        <Titulo id="listas-em-alta">listas {duas.some((x) => x.n) ? "em alta" : "de leitores"}</Titulo>
        <Link href="/listas?ver=comunidade" className="flex min-h-11 items-center text-[13px] font-bold text-bordo">ver todas</Link>
      </div>
      <GradeDeListas itens={duas.map(({ l, n }) => ({ chave: chaveDaLista(l.dono, l.estante.id), href: enderecoDaLista(l.dono, l.estante.id), nome: l.estante.nome, info: `${l.criador}${n ? ` · salva por ${n}` : ` · ${l.livros.length} ${l.livros.length === 1 ? "livro" : "livros"}`}`, livros: l.livros, tom: l.estante.tom }))} />
    </section>
  );
}
