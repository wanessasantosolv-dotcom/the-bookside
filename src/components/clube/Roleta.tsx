"use client";

import { useEffect, useRef, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import type { LivroDoClube } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

const FATIAS = ["#ECAABB", "#D5DD76", "#8297D1", "#F1DFA0", "#692536", "#59634F"];

/**
 * A roleta do sorteio: fatias nas cores da marca, capas das sugestões e um
 * marcador de página como ponteiro. Gira uma vez e entrega o livro sorteado.
 */
export function Roleta({ livros, aoSortear }: { livros: LivroDoClube[]; aoSortear: (l: LivroDoClube) => void }) {
  const n = livros.length;
  const passo = 360 / Math.max(1, n);
  const [rot, setRot] = useState(0);
  const [girando, setGirando] = useState(false);
  const [saiu, setSaiu] = useState<LivroDoClube | null>(null);
  const fim = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (fim.current && clearTimeout(fim.current)), []);
  const fatias = livros.map((_, i) => `${FATIAS[i % FATIAS.length]} ${i * passo}deg ${(i + 1) * passo}deg`).join(", ");
  const comCapa = n <= 10;

  function girar() {
    if (girando || !n) return;
    const reduzido = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const alvo = Math.floor(Math.random() * n);
    const ang = 360 - (alvo * passo + passo / 2);
    setRot((r) => r + 360 * 5 + ((((ang - (r % 360)) % 360) + 360) % 360));
    setGirando(true);
    setSaiu(null);
    fim.current = setTimeout(
      () => {
        setGirando(false);
        setSaiu(livros[alvo]);
        aoSortear(livros[alvo]);
      },
      reduzido ? 50 : 4500,
    );
  }

  return (
    <div className="text-center">
      <div className="relative mx-auto aspect-square w-full max-w-[280px]">
        <svg aria-hidden viewBox="0 0 24 44" className="absolute top-[-10px] left-1/2 z-20 h-11 w-6 -translate-x-1/2">
          <path d="M2 0h20v40l-10-8-10 8z" fill="var(--color-bordo)" />
        </svg>
        <div className="absolute inset-0 rounded-full shadow-[0_0_0_1px_var(--color-linha),0_0_0_8px_var(--color-creme),0_0_0_9px_var(--color-linha)]" />
        <div
          role="img"
          aria-label={`Roleta com ${livros.map((l) => l.livro.titulo).join(", ")}`}
          className="absolute inset-0 overflow-hidden rounded-full motion-safe:transition-transform motion-safe:duration-[4400ms] motion-safe:ease-[cubic-bezier(.15,.7,.18,1)]"
          style={{ transform: `rotate(${rot}deg)`, background: `conic-gradient(${fatias})` }}
        >
          {livros.map((l, i) => (
            <span key={l.id} className="absolute top-1/2 left-1/2 block" style={{ transform: `rotate(${i * passo + passo / 2}deg)`, width: 0, height: 0 }}>
              <span className="absolute block" style={{ width: comCapa ? 42 : 66, left: comCapa ? -21 : -33, top: comCapa ? -104 : -106 }}>
                {comCapa ? (
                  <CapaAuto livro={l.livro} className="w-full shadow-[0_3px_8px_-3px_rgba(56,37,44,.55)] [&>span:last-child]:hidden" />
                ) : (
                  <span className="block truncate text-center font-revista text-[10px] text-ameixa">{tituloLimpo(l.livro.titulo)}</span>
                )}
              </span>
            </span>
          ))}
        </div>
        <span aria-hidden className="absolute top-1/2 left-1/2 z-10 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-creme bg-bordo font-revista text-[24px] text-creme italic">
          b
        </span>
      </div>
      <p aria-live="polite" className="mt-5 min-h-6 text-[14px] text-tinta">
        {saiu ? (
          <>
            Saiu <span className="font-revista text-[18px] text-ameixa">{tituloLimpo(saiu.livro.titulo)}</span>
          </>
        ) : girando ? (
          "Girando…"
        ) : null}
      </p>
      <button
        type="button"
        onClick={girar}
        disabled={girando || !n}
        className={`mt-3 inline-flex min-h-11 items-center justify-center rounded-pill px-6 text-[14px] font-semibold disabled:opacity-60 ${saiu ? "border border-bordo/40 text-bordo" : "bg-bordo text-creme"}`}
      >
        {girando ? "Girando…" : saiu ? "Girar de novo" : "Girar a roleta"}
      </button>
    </div>
  );
}
