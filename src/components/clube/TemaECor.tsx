"use client";

import type { ReactNode } from "react";
import { capaIlustrada } from "@/lib/artes-clube";
import { corDoClube, CORES_CLUBE, TEMAS_ILUSTRADOS, type CorClube, type Identidade, type TemaClubeId } from "@/lib/identidade";

/* Primeiro o tema (o desenho), depois a cor: as mesmas escolhas na criação do clube e na identidade. */

/** o anel de quem está escolhido; `sobre` é a cor de trás (o vão do anel) */
export const anel = (on: boolean, sobre = "ring-offset-creme") => (on ? `ring-2 ring-bordo ring-offset-2 ${sobre}` : "");

/** Cada botão mostra o que se ganha ao tocar: quem já escolheu uma cor vê todos os desenhos nela. */
export function Temas({ id, aoMudar, className, altura = "aspect-square", sobre, marcado = true, children }: { id: Identidade | null; aoMudar: (t: TemaClubeId) => void; className: string; altura?: string; sobre?: string; marcado?: boolean; children?: ReactNode }) {
  const escolhida = id?.modo === "simples" ? corDoClube(id) : null;
  return (
    <div role="group" aria-label="Tema do clube" className={className}>
      {TEMAS_ILUSTRADOS.map((t) => {
        const on = marcado && id?.tema === t.id;
        return (
          <button key={t.id} type="button" aria-pressed={on} onClick={() => aoMudar(t.id)} className="min-w-0 text-center">
            <span className={`block rounded-xl ${altura} ${anel(on, sobre)}`} style={{ background: capaIlustrada(t.ilustrado!.desenho, (escolhida ?? t.ilustrado!.cor).tintas, true) }} />
            <span className={`mt-1.5 block text-[12px] leading-tight ${on ? "font-semibold text-ameixa" : "text-cinza"}`}>{t.nome}</span>
          </button>
        );
      })}
      {children}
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
