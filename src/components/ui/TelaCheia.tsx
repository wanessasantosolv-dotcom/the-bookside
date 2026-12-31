"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { olharDe } from "@/components/compartilhar/Modelos";
import { useCores } from "@/lib/corDaCapa";
import { useModoEscuro } from "@/lib/modo-escuro";

/** o fundo lavado nas cores de uma capa e a cor dos blocos em cima dele, no claro e no escuro */
export function useFundoDaCapa(capa?: string) {
  const escuro = useModoEscuro();
  const { css } = olharDe({ tipo: "capa" }, escuro ? "escuro" : "claro", useCores(capa));
  return { css, bloco: useBloco() };
}
/** no escuro o bloco clareia o fundo; na cor do cartão, ele sumiria */
export function useBloco() {
  return { "--bloco": useModoEscuro() ? "rgba(255,255,255,.1)" : "rgba(255,253,248,.8)" } as CSSProperties;
}

/** uma tela inteira, sem o menu do app: as criações em passos e a ficha de leitura */
export function TelaCheia({ fundo, classeDoFundo = "", veu = true, estilo, topo, rodape, chave, children }: { /** sem fundo, fica no creme do app */ fundo?: string; classeDoFundo?: string; /** cores próprias de quem usa */ estilo?: CSSProperties; /** um véu creme que acalma as cores */ veu?: boolean; topo?: ReactNode; rodape?: ReactNode; /** muda a cada passo: a tela volta para o alto */ chave?: string | number; children: ReactNode }) {
  const rolo = useRef<HTMLDivElement>(null);
  useEffect(() => { rolo.current?.scrollTo(0, 0); }, [chave]);
  const comCor = !!fundo || !!classeDoFundo;
  return (
    <div data-topo-proprio data-rodape-acao data-sem-mais className="fixed inset-0 z-[60] bg-creme font-sans text-ameixa" style={{ ...useBloco(), ...estilo }}>
      {/* passa da borda: em alguns iPhones a tela fixa termina antes do fim */}
      {comCor ? <div aria-hidden className={`absolute inset-x-0 top-0 -bottom-32 ${classeDoFundo}`} style={fundo ? { background: fundo } : undefined} /> : null}
      {comCor && veu ? <div aria-hidden className="absolute inset-x-0 top-0 -bottom-32 bg-creme/45" /> : null}
      <div ref={rolo} className="absolute inset-0 overflow-y-auto overscroll-contain [scrollbar-width:none]">
        <main className="mx-auto flex min-h-full w-full max-w-[540px] flex-col px-5 pt-[max(14px,env(safe-area-inset-top))] pb-[max(18px,env(safe-area-inset-bottom))] lg:py-10">
          {topo}
          {children}
          {rodape ? <div className="mt-auto pt-8">{rodape}</div> : null}
        </main>
      </div>
    </div>
  );
}
