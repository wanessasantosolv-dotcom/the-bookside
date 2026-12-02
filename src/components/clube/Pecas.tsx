"use client";

import { usePainelClube } from "@/components/clube/PaineisDoClube";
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
  const painel=usePainelClube();
  if(painel)return frase?<p className="mt-3 text-sm text-cinza">{frase}</p>:null;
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
        <h1 className="mt-3 px-6 font-revista text-[26px] leading-tight text-ameixa lg:px-0 lg:text-[30px]">
          {titulo}
        </h1>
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
  const painel=usePainelClube();
  if(painel)return <div className="mt-4 flex gap-2 border-t border-linha pt-3">{children}</div>;
  return (
    <div data-rodape-acao className="sticky bottom-[var(--altura-menu)] z-10 mt-auto flex gap-2.5 bg-gradient-to-t from-creme via-creme to-creme/0 px-6 pt-6 pb-4 lg:static lg:bg-none lg:px-0">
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

/**
 * Seletor de 0,5 a 5 estrelas, com meia estrela: a metade esquerda de cada
 * estrela vale meia, a direita vale inteira. Teclado: setas andam de meia em meia.
 * Tocar de novo na nota escolhida apaga.
 */
export function EstrelasInput({
  valor,
  onMudar,
  rotulo,
  pequeno,
}: {
  valor: number;
  onMudar: (n: number) => void;
  rotulo: string;
  pequeno?: boolean;
}) {
  const escolher = (n: number) => onMudar(valor === n ? 0 : n);
  const tamanho = pequeno ? "size-8 text-base" : "size-10 text-2xl";
  return (
    <div
      role="radiogroup"
      aria-label={rotulo}
      className="flex"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          onMudar(Math.min(5, valor + 0.5));
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          onMudar(Math.max(0, valor - 0.5));
        }
      }}
    >
      {[1, 2, 3, 4, 5].map((n) => {
        const cheia = valor >= n;
        const meia = !cheia && valor >= n - 0.5;
        return (
          <span
            key={n}
            className={`relative flex items-center justify-center ${tamanho}`}
          >
            {/* o desenho: estrela vazia com a parte cheia por cima */}
            <span aria-hidden className="relative leading-none text-bege">
              ☆
              <span
                className="absolute inset-0 overflow-hidden text-bordo"
                style={{ width: cheia ? "100%" : meia ? "50%" : "0%" }}
              >
                ★
              </span>
            </span>
            {/* as duas metades, cada uma um botão */}
            <button
              type="button"
              role="radio"
              aria-checked={valor === n - 0.5}
              aria-label={`${String(n - 0.5).replace(".", ",")} ${n - 0.5 <= 1 ? "estrela" : "estrelas"}`}
              tabIndex={valor === n - 0.5 || (n === 1 && !valor) ? 0 : -1}
              onClick={() => escolher(n - 0.5)}
              className="absolute inset-y-0 left-0 w-1/2"
            />
            <button
              type="button"
              role="radio"
              aria-checked={valor === n}
              aria-label={`${n} ${n === 1 ? "estrela" : "estrelas"}`}
              tabIndex={valor === n ? 0 : -1}
              onClick={() => escolher(n)}
              className="absolute inset-y-0 right-0 w-1/2"
            />
          </span>
        );
      })}
    </div>
  );
}
