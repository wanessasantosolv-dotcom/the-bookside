"use client";

import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { TrocarCapa } from "@/components/TrocarCapa";
import { useClube } from "@/components/clube/Contexto";
import { trocarCapaNoClube, type LivroDoClube } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

/* A capa de um livro do clube. Quem organiza toca nela para trocar, e vale para todo mundo. */
export function CapaDoClube({ l, className }: { l: LivroDoClube; className: string }) {
  const { organizo, recarregar } = useClube();
  const [trocando, setTrocando] = useState(false);
  const [erro, setErro] = useState(false);
  const capa = <CapaAuto livro={l.livro} className={className} />;
  if (!organizo) return capa;
  return (
    <div className="flex flex-none flex-col items-center">
      <button type="button" onClick={() => setTrocando(true)} aria-label={`trocar a capa de ${tituloLimpo(l.livro.titulo)}`}>
        {capa}
        <span className="mt-1 block min-h-8 content-center text-[12px] font-semibold text-bordo">trocar capa</span>
      </button>
      {erro ? <p role="alert" className="text-[12px] text-erro">não salvou</p> : null}
      {trocando ? (
        <TrocarCapa
          titulo={tituloLimpo(l.livro.titulo)}
          autor={l.livro.autor}
          atual={l.livro.capa}
          onFechar={() => setTrocando(false)}
          onEscolher={async (nova) => {
            setErro(false);
            try {
              await trocarCapaNoClube(l, nova);
              recarregar();
            } catch {
              setErro(true);
            }
          }}
        />
      ) : null}
    </div>
  );
}
