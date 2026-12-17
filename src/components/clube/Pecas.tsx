"use client";

import { Titulo } from "@/components/ui/Titulo";
import { Voltar } from "@/components/Voltar";
import type { ReactNode } from "react";
import { Avatar } from "@/components/social/Pessoas";
import type { PessoaResumo } from "@/lib/social";

/** Bolinhas sobrepostas com as fotos de quem está no clube. */
export function Avatares({
  pessoas,
  max = 5,
  tamanho = 26,
}: {
  pessoas: PessoaResumo[];
  max?: number;
  tamanho?: number;
}) {
  const resto = pessoas.length - max;
  return (
    <span className="flex flex-none" aria-hidden>
      {pessoas.slice(0, max).map((p, i) => (
        <Avatar
          key={p.id}
          pessoa={p}
          tamanho={tamanho}
          className={`border-2 border-creme ${i ? "-ml-2" : ""}`}
        />
      ))}
      {resto > 0 ? (
        <span
          className="-ml-2 flex items-center justify-center rounded-full border-2 border-creme bg-linha text-[10px] font-semibold text-cinza"
          style={{ width: tamanho, height: tamanho }}
        >
          +{resto}
        </span>
      ) : null}
    </span>
  );
}

/** Topo das telas de formulário do clube: voltar, rótulo, título e frase. */
export function TopoForm({
  voltar,
  rotulo,
  titulo,
  frase,
}: {
  voltar: { href: string; r: string };
  rotulo: string;
  titulo: string;
  frase?: string;
}) {
  return (
    <>
      <header className="flex items-center justify-between px-6 pt-2 lg:px-0 lg:pt-0">
        <Voltar
          padrao={voltar.href}
          rotulo={voltar.r}
          sempre={voltar.r === "cancelar"}
          className="-ml-2 flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo"
        />
        <span className="text-xs font-medium text-cinza">
          {rotulo}
        </span>
      </header>
      {titulo ? (
        <Titulo nivel="tela" className="mt-3 px-6 lg:px-0">
          {titulo}
        </Titulo>
      ) : null}
      {frase ? (
        <p className="mt-1.5 px-6 text-sm leading-relaxed text-cinza lg:px-0">
          {frase}
        </p>
      ) : null}
    </>
  );
}

/** Botão principal preso embaixo (no celular) / normal no computador. */
export function Rodape({ children }: { children: ReactNode }) {
  return (
    <div data-rodape-acao className="sticky bottom-[var(--altura-menu)] z-10 mt-auto flex gap-2.5 bg-gradient-to-t from-creme via-creme to-creme/0 px-6 pt-6 pb-[calc(16px+max(0px,calc(env(safe-area-inset-bottom,0px)-var(--altura-menu,0px))))] lg:static lg:bg-none lg:px-0">
      {children}
    </div>
  );
}

export const rotuloCampo =
  "text-xs font-semibold text-ameixa";
export const campo =
  "mt-2 w-full rounded-md border border-linha bg-creme-quente px-4 py-3 text-[15px] outline-none placeholder:text-cinza/60 focus:border-bordo";
export const botaoPrincipal =
  "flex min-h-11 flex-1 items-center justify-center rounded-pill bg-bordo px-5 text-[14px] font-semibold text-creme disabled:opacity-50";
export const botaoContorno =
  "flex min-h-11 items-center justify-center rounded-pill border border-bordo px-5 text-[14px] font-semibold text-bordo disabled:opacity-50";

