"use client";

import { type ReactNode } from "react";
import { Emblema } from "@/components/clube/Emblema";
import { estiloDaIdentidade, emblemaDe, paletaDe, comCor } from "@/lib/identidade";
import { corDoClube, CORES_CLUBE, temaDoId, TIPOGRAFIAS, type CorClube, type Identidade, type TemaClubeId, type TipografiaId } from "@/lib/identidade";

/* Primeiro o tema (o desenho), depois a cor: as mesmas escolhas na criação do clube e na identidade. */

/** o anel de quem está escolhido; `sobre` é a cor de trás (o vão do anel) */
export const anel = (on: boolean, sobre = "ring-offset-creme") => (on ? `ring-2 ring-bordo ring-offset-2 ${sobre}` : "");

/** a letra dos títulos do clube (a do tema, se o clube não escolheu outra) */
export const letraDe = (id: Identidade | null) => TIPOGRAFIAS.find((t) => t.id === (id?.tipografia ?? temaDoId(id?.tema).tipografia)) ?? TIPOGRAFIAS[0];

/**
 * Cada botão mostra o que se ganha ao tocar: os temas com desenho aparecem na
 * cor escolhida; os outros, com a capa e a letra deles. `limite` mostra só os
 * primeiros, com um botão para ver o resto.
 */
export function Temas({ id, aoMudar, className, altura = "aspect-square", sobre, marcado = true, children }: { id: Identidade | null; aoMudar: (t: TemaClubeId) => void; className: string; altura?: string; sobre?: string; marcado?: boolean; limite?: number; children?: ReactNode }) {
  const escolhida = id?.modo === "simples" ? corDoClube(id) : null;
  const catalogo = ["the-editor", "caderninho", "dark-academia", "botanical", "constelacao", "cherry-club"] as const;
  const nomes = ["datilografia", "caderninho", "biblioteca clássica", "jardim literário", "entre estrelas", "retrô literário"];
  const lista = catalogo.map(temaDoId);
  return (
    <>
      <div role="group" aria-label="Tema do clube" className={className}>
        {lista.map((t, i) => {
          const base: Identidade = { v: 1, tema: t.id, modo: "tema" };
          const visual = escolhida ? { ...base, ...comCor(escolhida, t.escuro) } : base;
          const estilo = estiloDaIdentidade(visual);
          const on = marcado && id?.tema === t.id;
          const letra = TIPOGRAFIAS.find((x) => x.id === t.tipografia) ?? TIPOGRAFIAS[0];
          return (
            <button key={t.id} type="button" aria-pressed={on} onClick={() => aoMudar(t.id)} className="min-w-0 text-center">
              <span className={`relative flex items-center justify-center rounded-xl ${altura} ${anel(on, sobre)}`} style={{ ...estilo, background: "var(--club-banner)" }}><Emblema e={emblemaDe(visual, "Clube literário")} paleta={paletaDe(visual)} tamanho={48} /></span>
              <span className={`mt-1.5 line-clamp-2 block text-[13px] leading-tight ${on ? "text-ameixa" : "text-cinza"}`} style={{ fontFamily: letra.familia, fontStyle: letra.italico ? "italic" : "normal", fontWeight: on ? Math.max(letra.peso, 600) : letra.peso }}>
                {nomes[i]}
              </span>
            </button>
          );
        })}
        {children}
      </div>
    </>
  );
}

/** a letra dos títulos: cada opção escrita nela mesma, com o nome do clube */
export function Letras({ id, aoMudar, amostra, sobre }: { id: Identidade | null; aoMudar: (t: TipografiaId) => void; amostra: string; sobre?: string }) {
  const atual = letraDe(id);
  return (
    <div role="group" aria-label="Letra dos títulos" className="grid grid-cols-2 gap-2">
      {TIPOGRAFIAS.map((t) => {
        const on = atual.id === t.id;
        return (
          <button key={t.id} type="button" aria-pressed={on} onClick={() => aoMudar(t.id)} className={`min-w-0 rounded-xl bg-creme px-3 py-2.5 text-left ring-1 ring-linha ${anel(on, sobre)}`}>
            <span className="line-clamp-2 block text-[18px] leading-tight text-ameixa" style={{ fontFamily: t.familia, fontStyle: t.italico ? "italic" : "normal", fontWeight: t.peso }}>
              {amostra || "nosso clube"}
            </span>
            <span className={`mt-0.5 block text-[12px] ${on ? "font-semibold text-bordo" : "text-cinza"}`}>{t.nome}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Cores({ id, aoMudar, sobre }: { id: Identidade | null; aoMudar: (c: CorClube) => void; sobre?: string }) {
  const atual = id ? corDoClube(id) : null;
  return (
    <div role="group" aria-label="Cor do clube" className="grid grid-cols-6 gap-2">
      {CORES_CLUBE.map((c) => {
        const on = atual?.id === c.id;
        return (
          <button key={c.id} type="button" aria-pressed={on} onClick={() => aoMudar(c)} className="min-w-0 text-center">
            <span className={`mx-auto block size-11 rounded-full ${on ? anel(on, sobre) : "ring-1 ring-linha"}`} style={{ background: c.tintas.capa }} />
            <span className={`mt-1.5 block text-[12px] leading-tight ${on ? "font-semibold text-ameixa" : "text-cinza"}`}>{c.nome}</span>
          </button>
        );
      })}
    </div>
  );
}

/** fundo claro ou escuro das telas do clube */
export function Fundo({ escuro, aoMudar }: { escuro: boolean; aoMudar: (escuro: boolean) => void }) {
  return (
    <div role="group" aria-label="Fundo do clube" className="inline-flex rounded-pill bg-linha/60 p-1">
      {[false, true].map((e) => (
        <button key={String(e)} type="button" aria-pressed={escuro === e} aria-label={e ? "Fundo escuro" : "Fundo claro"} onClick={() => aoMudar(e)} className={`h-9 rounded-pill px-4 text-[13px] font-semibold ${escuro === e ? "bg-bordo text-creme" : "text-cinza"}`}>
          {e ? "escuro" : "claro"}
        </button>
      ))}
    </div>
  );
}
