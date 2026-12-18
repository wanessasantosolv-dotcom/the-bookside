"use client";

import { useEffect, useRef } from "react";
import { Painel } from "@/components/compartilhar/Painel";
import type { IdCor } from "@/components/compartilhar/paletas";
import { Arte, type DadosArte, type IdArte } from "./Artes";

const COR: Record<IdArte, IdCor> = { favoritados: "rosa", ano: "amarelo", meses: "azul", generos: "rosa", marcantes: "areia", paises: "verde", formatos: "oliva" };

/** a tela aberta da jornada como imagem, para o story, o post ou o rolo da câmera */
export function Compartilhar({ id, fechar, ...dados }: DadosArte & { id: IdArte; fechar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    caixa.current?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      fechar();
    };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [fechar]);
  return (
    <div className="absolute inset-0 z-10 flex flex-col justify-end lg:flex-row">
      <button type="button" aria-label="Fechar compartilhar" tabIndex={-1} onClick={fechar} className="absolute inset-0 bg-black/40" />
      <div ref={caixa} tabIndex={-1} role="dialog" aria-label="Compartilhar" className="pb-[var(--altura-menu)] relative flex max-h-full w-full animate-subir flex-col overflow-y-auto rounded-t-3xl bg-creme px-5 text-ameixa outline-none lg:h-full lg:max-w-[440px] lg:rounded-none">
        <header className="flex flex-none items-center justify-between gap-3 pt-2">
          <h3 className="text-[22px] font-bold tracking-[-.02em]">compartilhar</h3>
          <button type="button" onClick={fechar} className="min-h-11 text-[15px] font-semibold text-bordo">fechar</button>
        </header>
        <Painel nome={`${id}-${dados.n.ano}`} versao={`${id}-${dados.n.ano}-${dados.n.total}`} corInicial={COR[id]} escala={0.94} arte={({ ref, pal, formato }) => <Arte ref={ref} id={id} formato={formato} pal={pal} {...dados} />} />
      </div>
    </div>
  );
}
