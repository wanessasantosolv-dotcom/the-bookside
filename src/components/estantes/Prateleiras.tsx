"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CapaDoLivro, Lombada, medidasDaLombada } from "@/components/estantes/Biblioteca";
import { MarcaLido } from "@/components/listas/Lidos";
import { useSegurarLivro } from "@/components/estantes/SegurarLivro";
import { tituloLimpo } from "@/lib/titulo-limpo";
import type { LivroSalvo } from "@/lib/perfil-store";

/** o desenho das prateleiras (capas, lombadas ou mistas, e o móvel): usado na sua estante e na estante pública */
export type Composicao = "capas" | "lombadas" | "mista";

type GrupoMisto = { tipo: "lombada" | "capa" | "pilha"; livros: LivroSalvo[]; largura: number };
const alturaDeitado = (altura: number, i: number) => Math.round(altura * (.72 + (i % 3) * .09));
const GAP_MISTO = 4;

function gruposMistos(livros: LivroSalvo[], altura: number, limite: number, composicao:Composicao, gap:number) {
  const itens: GrupoMisto[] = [];
  for (let i = 0; i < livros.length;) {
    const livro = livros[i];
    if (composicao==="mista" && i % 7 === 3 && livros.length - i >= 2) {
      const ls = livros.slice(i, i + 3);
      const largura = Math.max(...ls.map((l, j) => medidasDaLombada(l, alturaDeitado(altura, j)).h));
      if (largura <= limite) {
        itens.push({ tipo: "pilha", livros: ls, largura });
        i += ls.length;
        continue;
      }
    }
    const capa = composicao==="capas" || composicao==="mista" && i % 7 === 1;
    itens.push({ tipo: capa ? "capa" : "lombada", livros: [livro], largura: capa ? Math.ceil(altura * 2 / 3) : medidasDaLombada(livro, altura).w });
    i++;
  }

  const filas: GrupoMisto[][] = [];
  let fila: GrupoMisto[] = [];
  let usado = 0;
  for (const item of itens) {
    if (fila.length && usado + gap + item.largura > limite) {
      filas.push(fila);
      fila = [];
      usado = 0;
    }
    usado += (fila.length ? gap : 0) + item.largura;
    fila.push(item);
  }
  if (fila.length) filas.push(fila);
  return filas;
}

export function PrateleirasArrumadas({ livros, altura, acabamento, composicao, movel, aoSegurar }: { aoSegurar: (l: LivroSalvo) => void; livros: LivroSalvo[]; altura: number; acabamento: readonly [string, string, string]; composicao:Composicao; movel:boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const segurar = useSegurarLivro(aoSegurar);
  const [largura, setLargura] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => setLargura(el.clientWidth);
    medir();
    const observer = new ResizeObserver(medir);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const limite = Math.max(1, largura - 24);
  const gap = composicao==="capas" ? (largura >= 640 ? 16 : 8) : GAP_MISTO;
  // no celular, com capas, a altura se ajusta à largura medida de verdade (móvel incluso): a prateleira fecha com 4 ou 5 capas, sem sobra do lado
  const n = largura >= 400 ? 5 : 4;
  const alt = largura && largura < 640 && composicao==="capas" ? Math.floor((limite - (n - 1) * gap - 2) / n / (2 / 3)) : altura;
  const filas = largura ? gruposMistos(livros, alt, limite, composicao, gap) : [];
  return <div ref={ref} className={movel?"min-w-0 space-y-3":"min-w-0 space-y-7 sm:space-y-10"}>
    {filas.map((fila, k) => <div key={k} className="min-w-0">
      <ul aria-label={`Prateleira ${k+1}`} className="relative z-[1] flex items-end px-3 pt-3" style={{ minHeight: alt + 12, gap }}>
        {fila.map((g, i) => {
          const l = g.livros[0];
          return g.tipo === "pilha" ? <li key={i} className="flex-none" style={{ width: g.largura }}>
            <ul className="flex flex-col items-center justify-end gap-px" aria-label="Livros deitados">
              {g.livros.map((livro, j) => {
                const a = alturaDeitado(altura, j);
                const m = medidasDaLombada(livro, a);
                const escala = Math.min(1, 22 / m.w);
                return <li key={j}>
                  <Link {...segurar(livro)} href={`/livro/${livro.id}`} title={tituloLimpo(livro.titulo)} aria-label={tituloLimpo(livro.titulo)} className="relative block rounded-sm hover:brightness-110 focus-visible:outline-offset-2" style={{ width: m.h, height: m.w * escala }}>
                    <span className="absolute left-0 top-0" style={{ transformOrigin: "top left", transform: `translateY(${m.w * escala}px) rotate(-90deg) scaleX(${escala})` }}><Lombada livro={livro} altura={a} /></span>
                  </Link>
                </li>;
              })}
            </ul>
          </li> : <li key={i} className="flex-none" style={{ width: g.largura }}>
            <Link {...segurar(l)} href={`/livro/${l.id}`} title={tituloLimpo(l.titulo)} aria-label={`${tituloLimpo(l.titulo)}, de ${l.autor}`} className="relative block origin-bottom rounded-sm transition-transform hover:-translate-y-1 focus-visible:outline-offset-2 motion-reduce:transition-none">
              {g.tipo === "capa" ? <><MarcaLido titulo={tituloLimpo(l.titulo)} /><CapaDoLivro livro={l} altura={alt} className="mx-auto !max-w-full" /></> : <Lombada livro={l} altura={altura} />}
            </Link>
          </li>;
        })}
      </ul>
      <div aria-hidden className="-mt-[5px]"><div className="h-[6px]" style={{ background: acabamento[0], clipPath: "polygon(3% 0,97% 0,100% 100%,0 100%)" }} /><div className="h-[12px] rounded-b-sm" style={{ background: `linear-gradient(${acabamento[1]},${acabamento[2]})`, boxShadow: "0 5px 7px -4px #38251b66" }} /></div>
    </div>)}
  </div>;
}
