"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import Link from "next/link";
import { useRef } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Avatar } from "@/components/social/Pessoas";
import { Titulo } from "@/components/ui/Titulo";
import { lembrarLivros } from "@/lib/catalogo";
import { percentualDoLivro } from "@/lib/progresso-pessoal";
import { lendoEntreAmigas, nomeDe, useConsulta, useMeuId } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

/* Quem os amigos estão lendo, numa linha só que se arrasta. Tocar na capa abre o livro; no nome, o perfil. */

const chave = (x: { pessoa: { id: string }; livro: { id: string } }) => `${x.pessoa.id}:${x.livro.id}`;

export function AmigosLendo() {
  const eu = useMeuId();
  const consulta = useConsulta(async () => {
    const lendo = await lendoEntreAmigas();
    lembrarLivros(lendo.map((x) => x.livro));
    return lendo.slice(0, 20);
  }, [eu]);
  const trilho = useRef<HTMLUListElement>(null);
  const lista = consulta.dados ?? [];

  if (consulta.erro) return null;
  return (
    <section aria-labelledby="amigos-lendo">
      <div className="flex min-h-9 items-center justify-between px-5 lg:px-0">
        <Titulo id="amigos-lendo">amigos lendo</Titulo>
        <div className="flex items-center gap-1">
          {lista.length > 4 ? (
            <span className="hidden gap-1 lg:flex">
              <button type="button" aria-label="Ver leituras anteriores" onClick={() => trilho.current?.scrollBy({ left: -trilho.current.clientWidth * 0.8, behavior: "smooth" })} className="grid size-9 place-items-center rounded-full border border-linha text-bordo hover:bg-linha/40">‹</button>
              <button type="button" aria-label="Ver mais leituras" onClick={() => trilho.current?.scrollBy({ left: trilho.current.clientWidth * 0.8, behavior: "smooth" })} className="grid size-9 place-items-center rounded-full border border-linha text-bordo hover:bg-linha/40">›</button>
            </span>
          ) : null}
          <Link href="/amigos-lendo" className="flex min-h-9 items-center px-1 text-[13px] font-bold text-bordo">ver todos</Link>
        </div>
      </div>
      {consulta.carregando && !lista.length ? (
        <Carregamento texto="buscando leituras…" className="h-[132px]" />
      ) : lista.length ? (
        <>
          <ul ref={trilho} className="mt-1 flex snap-x gap-3 overflow-x-auto overscroll-x-contain scroll-smooth px-5 pt-1 pb-1 [scrollbar-width:none] lg:gap-4 lg:px-0 lg:pt-2 lg:pb-2">
            {lista.map((x) => {
              const pct = percentualDoLivro(x.livro);
              const nome = nomeDe(x.pessoa).split(" ")[0];
              return (
                <li key={chave(x)} className="w-[68px] flex-none text-center lg:w-[94px]">
                  <Link href={`/livro/${x.livro.id}`} aria-label={`${nomeDe(x.pessoa)} está lendo ${tituloLimpo(x.livro.titulo)}`} className="relative block w-full lg:mx-auto select-none [-webkit-touch-callout:none] transition-transform active:scale-95 [&_img]:pointer-events-none">
                    <CapaAuto livro={x.livro} className={`w-full [&>span:last-child]:hidden`} />
                  </Link>
                  {x.pessoa.usuario ? (
                    <Link href={`/u/${encodeURIComponent(x.pessoa.usuario)}`} aria-label={`ver o perfil de ${nomeDe(x.pessoa)}`} className="mt-1 block min-h-11 rounded-lg pt-1">
                      <span className="flex justify-center"><Avatar pessoa={x.pessoa} tamanho={22} /></span>
                      <span className="mt-1 block truncate text-[12px]">{nome}</span>
                    </Link>
                  ) : (
                    <span className="mt-1 block pt-1">
                      <span className="flex justify-center"><Avatar pessoa={x.pessoa} tamanho={22} /></span>
                      <span className="mt-1 block truncate text-[12px]">{nome}</span>
                    </span>
                  )}
                  {pct !== null ? <span className="block text-[11px] text-cinza tabular-nums">{Math.round(pct)}%</span> : null}
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="mt-1 px-5 text-[15px] text-cinza lg:px-0">
          Ninguém que você segue está lendo agora. <Link href="/pessoas" className="font-semibold text-bordo">encontrar pessoas</Link>
        </p>
      )}
    </section>
  );
}
