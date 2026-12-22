"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Madeira, MADEIRAS } from "@/components/estantes/BlocoDaEstante";
import { CapaDoLivro } from "@/components/estantes/Biblioteca";
import type { LivroDoClube } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** Herda apenas o acabamento geral da biblioteca, sem escrever preferências pessoais. */
export function useMadeiraDoClube() {
  const [madeira, setMadeira] = useState(0);
  useEffect(() => {
    try {
      const indice = JSON.parse(localStorage.getItem("bookside-estantes-indice-v1") ?? "{}").madeira;
      if (Number.isInteger(indice) && MADEIRAS[indice]) setMadeira(indice);
    } catch { /* acabamento padrão */ }
  }, []);
  return madeira;
}

export function CapaDoClube({ livro, altura }: { livro: LivroDoClube; altura: number }) {
  return <CapaDoLivro livro={livro.livro} altura={altura} className="!block" />;
}

/** Prateleiras flutuantes como na biblioteca pessoal, sem ações da ficha pessoal. */
export function PrateleirasDoClube({ livros, legenda, semLink = false }: {
  livros: LivroDoClube[];
  legenda?: (livro: LivroDoClube) => ReactNode;
  semLink?: boolean;
}) {
  const madeira = useMadeiraDoClube();
  const ref = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(320);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => setLargura(el.clientWidth || 320);
    medir();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", medir);
      return () => window.removeEventListener("resize", medir);
    }
    const observer = new ResizeObserver(medir);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const gap = largura < 640 ? 8 : 16;
  const util = Math.max(1, largura - 24);
  const porAndar = largura < 640 ? (largura >= 400 ? 5 : 4) : Math.max(4, Math.floor((util + gap) / (100 + gap)));
  const altura = Math.max(1, Math.min(150, Math.floor((util - (porAndar - 1) * gap) / porAndar * 1.5)));
  const estilo = { gridTemplateColumns: `repeat(${porAndar}, ${altura * 2 / 3}px)`, gap };
  return <div ref={ref} className="min-w-0 space-y-7 sm:space-y-10">
    {Array.from({ length: Math.ceil(livros.length / porAndar) }, (_, i) => {
      const fila = livros.slice(i * porAndar, (i + 1) * porAndar);
      return <div key={i}>
        <ul aria-label={`Prateleira ${i + 1}`} className="grid items-end px-3 pt-3" style={estilo}>
          {fila.map(l => <li key={l.id} className="min-w-0">
            {semLink ? <span title={tituloLimpo(l.livro.titulo)}><CapaDoClube livro={l} altura={altura} /></span> :
              <Link href={`/clubes/${l.clube_id}/livro/${l.id}`} title={tituloLimpo(l.livro.titulo)} aria-label={`${tituloLimpo(l.livro.titulo)}, de ${l.livro.autor}`} className="block origin-bottom rounded-sm transition-transform hover:-translate-y-1 focus-visible:outline-offset-2 motion-reduce:transition-none"><CapaDoClube livro={l} altura={altura} /></Link>}
          </li>)}
        </ul>
        <Madeira indice={madeira} />
        {legenda ? <div className="mt-2 grid px-3" style={estilo}>{fila.map(l => <div key={l.id} className="min-w-0">{legenda(l)}</div>)}</div> : null}
      </div>;
    })}
  </div>;
}
