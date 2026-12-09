"use client";

import { useEffect, useState } from "react";
import { Titulo } from "@/components/ui/Titulo";
import { CartaoDaLista } from "@/components/estantes/CartaoDaLista";
import { carregarListasPublicas, chaveDaLista, curtidasDasListas, type ListaDaComunidade } from "@/lib/listas-comunidade";
import { useMeuId } from "@/lib/social";

/** listas públicas de outras pessoas, as mais curtidas primeiro */
export function ListasDeOutros({ minhasCurtidas }: { minhasCurtidas: (total: Record<string, number>, eu: string) => void }) {
  const eu = useMeuId();
  const [listas, setListas] = useState<ListaDaComunidade[]>([]);
  const [curtidas, setCurtidas] = useState<Record<string, number>>({});

  useEffect(() => {
    let ativo = true;
    void (async () => {
      const todas = (await carregarListasPublicas()).filter((l) => l.livros.length);
      const total = (await curtidasDasListas([...todas.map((l) => l.dono), ...(eu ? [eu] : [])], eu))?.total;
      if (!ativo) return;
      if (total) {
        setCurtidas(total);
        if (eu) minhasCurtidas(total, eu);
      }
      setListas(todas.filter((l) => l.dono !== eu));
    })().catch(() => {});
    return () => {
      ativo = false;
    };
  }, [eu, minhasCurtidas]);

  if (!listas.length) return null;
  const total = (l: ListaDaComunidade) => curtidas[chaveDaLista(l.dono, l.estante.id)] ?? 0;
  const ordenadas = [...listas].sort((a, b) => total(b) - total(a)).slice(0, 8);
  return (
    <section className="mt-10">
      <Titulo>{ordenadas.some(total) ? "mais curtidas" : "de outros leitores"}</Titulo>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
        {ordenadas.map((l, i) => (
          <CartaoDaLista
            key={chaveDaLista(l.dono, l.estante.id)}
            href={`/descobrir?criador=${l.dono}&estante=${l.estante.id}`}
            nome={l.estante.nome}
            info={`por ${l.criador}${total(l) ? ` · ♡ ${total(l)}` : ""}`}
            livros={l.livros}
            indice={i + 1}
          />
        ))}
      </ul>
    </section>
  );
}
