"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent as Ponteiro } from "react";
import { createPortal } from "react-dom";
import { CapaAuto } from "@/components/CapaAuto";
import { Avatar } from "@/components/social/Pessoas";
import type { LivroSalvo } from "@/lib/perfil-store";
import { EMOJIS, mostrar } from "@/lib/reacoes";
import { nomeDe, type PessoaResumo } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

export { EMOJIS, mostrar };

const ESPERA = 320;

/**
 * Segurar abre na hora (e o dedo pode deslizar até a reação); um toque ou o
 * teclado abrem também. Arrastar a fileira antes disso não abre nada.
 */
export function useSegurar(abrir: (id: string) => void) {
  const [segurando, setSegurando] = useState(false);
  const relogio = useRef<number | undefined>(undefined);
  const inicio = useRef({ x: 0, y: 0 });
  const preso = useRef(false);
  const parar = () => window.clearTimeout(relogio.current);

  useEffect(() => {
    // com o dedo preso, a página não rola
    const travar = (e: TouchEvent) => {
      if (preso.current) e.preventDefault();
    };
    const soltar = () => {
      parar();
      setSegurando(false);
      // o clique que o navegador dispara ao soltar vem logo depois
      window.setTimeout(() => (preso.current = false), 50);
    };
    window.addEventListener("touchmove", travar, { passive: false });
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    return () => {
      parar();
      window.removeEventListener("touchmove", travar);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
    };
  }, []);

  return {
    segurando,
    alvo: (id: string) => ({
      onPointerDown: (e: Ponteiro) => {
        if (e.button !== 0) return;
        parar();
        inicio.current = { x: e.clientX, y: e.clientY };
        relogio.current = window.setTimeout(() => {
          preso.current = true;
          setSegurando(true);
          navigator.vibrate?.(12);
          abrir(id);
        }, ESPERA);
      },
      onPointerMove: (e: Ponteiro) => {
        if (Math.hypot(e.clientX - inicio.current.x, e.clientY - inicio.current.y) > 10) parar();
      },
      onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
      onClick: () => {
        parar();
        if (!preso.current) abrir(id);
      },
    }),
  };
}

/** o painel por cima da tela, com as reações flutuando sobre a capa */
export function PainelReagir({ pessoa, livro, minha, segurando, aoEscolher, aoFechar }: {
  pessoa: PessoaResumo;
  livro: LivroSalvo;
  minha?: string;
  segurando: boolean;
  aoEscolher: (emoji: string) => void;
  aoFechar: () => void;
}) {
  const [sobre, setSobre] = useState<string | null>(null);
  const [voando, setVoando] = useState<string | null>(null);
  const escolheu = useRef(false);
  const fecharTimer = useRef<number | undefined>(undefined);
  const caixa = useRef<HTMLDivElement>(null);
  const escolher = (e: string) => {
    if (escolheu.current) return;
    escolheu.current = true;
    const tirando = minha === e;
    aoEscolher(e);
    if (tirando) return aoFechar();
    setVoando(e);
    fecharTimer.current = window.setTimeout(aoFechar, 700);
  };
  const ref = useRef(escolher);
  ref.current = escolher;

  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    caixa.current?.focus();
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && aoFechar();
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("keydown", tecla);
      window.clearTimeout(fecharTimer.current);
      antes?.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só ao abrir
  }, []);

  useEffect(() => {
    if (!segurando) return;
    const emoji = (e: PointerEvent) => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-emoji]")?.dataset.emoji ?? null;
    const mover = (e: PointerEvent) => setSobre(emoji(e));
    const soltar = (e: PointerEvent) => {
      const x = emoji(e);
      setSobre(null);
      if (x) ref.current(x);
    };
    window.addEventListener("pointermove", mover);
    // na captura: roda antes do aviso de que o dedo saiu, que desmonta este ouvinte
    window.addEventListener("pointerup", soltar, true);
    return () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar, true);
    };
  }, [segurando]);

  const nome = nomeDe(pessoa).split(" ")[0];
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 sm:p-6 select-none [-webkit-touch-callout:none]">
      {/* o fundo só fecha com um toque novo, não ao soltar o dedo que abriu */}
      <button type="button" aria-label="Fechar" tabIndex={-1} onPointerDown={aoFechar} className="absolute inset-0 bg-[#28151f]/90 backdrop-blur-sm" />
      <div ref={caixa} style={{ outline: "none" }} role="dialog" aria-modal="true" aria-label={`reagir à leitura de ${nomeDe(pessoa)}`} tabIndex={-1} className="surgir relative flex w-full max-w-[340px] max-h-[85dvh] overflow-y-auto flex-col items-center text-center text-[#F6F0E5] outline-none">
        <button type="button" onClick={aoFechar} aria-label="Fechar reações" className="mb-2 self-end min-h-11 min-w-11 rounded-full border border-[#F6F0E5]/50 text-xl">×</button>
        <div role="group" aria-label="reações" className="mb-5 grid w-full max-w-[300px] grid-cols-6 gap-1 rounded-[24px] bg-creme-quente p-2 shadow-xl">
          {EMOJIS.map((e) => (
            <button key={e} type="button" data-emoji={e} aria-pressed={minha === e} aria-label={`reagir com ${mostrar(e)}`} onClick={() => escolher(e)} className={`grid aspect-square w-full min-w-0 place-items-center rounded-full text-[clamp(20px,6vw,28px)] leading-none transition-transform duration-150 hover:scale-110 ${sobre === e ? "scale-125" : ""} ${minha === e ? "bg-rosa-claro/50" : ""}`}>
              {mostrar(e)}
            </button>
          ))}
        </div>
        <div className="relative w-[150px]">
          <CapaAuto livro={livro} className="w-full shadow-2xl [&>span:last-child]:hidden" />
          {voando ? <span aria-hidden className="subir-emoji pointer-events-none absolute inset-x-0 top-1/3 text-[64px]">{mostrar(voando)}</span> : null}
        </div>
        <span className="mt-4 flex items-center gap-2 text-[15px]"><Avatar pessoa={pessoa} tamanho={28} /><b>{nome}</b> está lendo</span>
        <p className="mt-1 font-revista text-[19px] leading-snug">{tituloLimpo(livro.titulo)}</p>
        <div className="mt-4 flex gap-3 text-[13px] font-bold">
          <Link href={`/livro/${livro.id}`} onClick={aoFechar} className="flex min-h-10 items-center rounded-full border border-[#F6F0E5]/50 px-4">ver o livro</Link>
          <Link href={pessoa.usuario ? `/u/${pessoa.usuario}` : "/pessoas"} onClick={aoFechar} className="flex min-h-10 items-center rounded-full border border-[#F6F0E5]/50 px-4">ver o perfil</Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}
