"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Madeira, MADEIRAS } from "@/components/estantes/BlocoDaEstante";
import { AbrirLivro } from "@/components/clube/AbrirLivro";
import { CapaDoLivro } from "@/components/estantes/Biblioteca";
import { JeitoDeVer, type Jeito } from "@/components/estantes/CabecaDaEstante";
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

const CHAVE_JEITO = "bookside-clube-jeito";
/** a forma de ver as pastas do clube: vale para todas elas e fica lembrada neste aparelho */
function useJeitoDoClube(): [Jeito, (j: Jeito) => void] {
  const [jeito, setJeito] = useState<Jeito>("prateleira");
  useEffect(() => {
    try {
      const j = localStorage.getItem(CHAVE_JEITO);
      if (j === "grade" || j === "movel" || j === "lista") setJeito(j);
    } catch { /* sem armazenamento */ }
  }, []);
  return [jeito, (j) => {
    setJeito(j);
    try { localStorage.setItem(CHAVE_JEITO, j); } catch { /* sem armazenamento */ }
  }];
}

export function CapaDoClube({ livro, altura }: { livro: LivroDoClube; altura: number }) {
  return <CapaDoLivro livro={livro.livro} altura={altura} className="!block" />;
}

/** Os livros de uma pasta do clube, nas mesmas formas de ver da biblioteca pessoal (prateleira, móvel, grade e lista), sem ações da ficha pessoal. */
export function PrateleirasDoClube({ livros, legenda, semLink = false, aoLado, abaixo }: {
  livros: LivroDoClube[];
  legenda?: (livro: LivroDoClube) => ReactNode;
  /** sugestões ainda não têm página no clube: abrem a página do livro */
  semLink?: boolean;
  /** o que fica na linha das formas de ver e logo abaixo dela */
  aoLado?: ReactNode;
  abaixo?: ReactNode;
}) {
  const madeira = useMadeiraDoClube();
  const [jeito, mudarJeito] = useJeitoDoClube();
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
  const util = Math.max(1, largura - 24 - (jeito === "movel" ? 14 : 0));
  const porAndar = largura < 640 ? (largura >= 400 ? 5 : 4) : Math.max(4, Math.floor((util + gap) / (100 + gap)));
  const altura = Math.max(1, Math.min(150, Math.floor((util - (porAndar - 1) * gap) / porAndar * 1.5)));
  const estilo = { gridTemplateColumns: `repeat(${porAndar}, ${altura * 2 / 3}px)`, gap };
  const movel = jeito === "movel";
  const [, , frente, sombra] = MADEIRAS[madeira] ?? MADEIRAS[0];
  const capa = (l: LivroDoClube, h: number) => semLink
    ? <AbrirLivro livro={l.livro} className="block"><CapaDoClube livro={l} altura={h} /></AbrirLivro>
    : <Link href={`/clubes/${l.clube_id}/livro/${l.id}`} title={tituloLimpo(l.livro.titulo)} aria-label={`${tituloLimpo(l.livro.titulo)}, de ${l.livro.autor}`} className="block origin-bottom rounded-sm transition-transform hover:-translate-y-1 focus-visible:outline-offset-2 motion-reduce:transition-none"><CapaDoClube livro={l} altura={h} /></Link>;
  const colunas = largura < 640 ? 3 : Math.max(4, Math.floor((largura + 20) / 160));
  const alturaGrade = Math.floor((largura - (colunas - 1) * 12) / colunas * 1.5);
  return <div className="min-w-0">
    <div className="mt-2 mb-4 flex items-center"><JeitoDeVer valor={jeito} onMudar={mudarJeito} />{aoLado}</div>
    {abaixo}
    <div ref={ref} className="min-w-0">
      {jeito === "grade" ? (
        <ul className="grid gap-x-3 gap-y-6" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}>
          {livros.map(l => <li key={l.id} className="min-w-0">{capa(l, alturaGrade)}{legenda ? <div className="mt-2">{legenda(l)}</div> : null}</li>)}
        </ul>
      ) : jeito === "lista" ? (
        <ul>
          {livros.map(l => <li key={l.id} className="flex items-center gap-4 py-3">
            <div className="flex-none">{capa(l, 84)}</div>
            <div className="min-w-0 flex-1">{legenda ? legenda(l) : <p className="text-[15px] font-semibold text-tinta">{tituloLimpo(l.livro.titulo)}</p>}</div>
          </li>)}
        </ul>
      ) : (
        <div className={movel ? "space-y-3 rounded-sm border-[7px] pt-3" : "space-y-8 sm:space-y-10"} style={movel ? { borderColor: frente, background: sombra, boxShadow: "inset 0 4px 16px #00000035" } : undefined}>
          {Array.from({ length: Math.ceil(livros.length / porAndar) }, (_, i) => {
            const fila = livros.slice(i * porAndar, (i + 1) * porAndar);
            return <div key={i}>
              <ul aria-label={`Prateleira ${i + 1}`} className="grid items-end px-3 pt-3" style={estilo}>
                {fila.map(l => <li key={l.id} className="min-w-0">{capa(l, altura)}</li>)}
              </ul>
              <Madeira indice={madeira} />
              {legenda && !movel ? <div className="mt-2 grid px-3" style={estilo}>{fila.map(l => <div key={l.id} className="min-w-0">{legenda(l)}</div>)}</div> : null}
            </div>;
          })}
        </div>
      )}
    </div>
  </div>;
}
