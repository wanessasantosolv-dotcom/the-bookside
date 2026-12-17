"use client";

import Link from "next/link";
import { useEffect, useRef, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { CapaDoLivro, statusDe, NOME_STATUS, type AcaoDoMenu } from "@/components/estantes/Biblioteca";
import { tituloLimpo } from "@/lib/titulo-limpo";
import type { LivroSalvo } from "@/lib/perfil-store";

/** apertar e segurar a capa abre o menu de ações; um toque curto continua abrindo a ficha */
export function useSegurarLivro(aoSegurar?: (l: LivroSalvo) => void) {
  const tempo = useRef<ReturnType<typeof setTimeout> | null>(null);
  const segurou = useRef(false);
  const inicio = useRef<[number, number]>([0, 0]);
  const cancelar = () => { if (tempo.current) clearTimeout(tempo.current); tempo.current = null; };
  useEffect(() => cancelar, []);
  if (!aoSegurar) return () => ({});
  return (l: LivroSalvo) => ({
    onPointerDown: (e: PointerEvent) => {
      segurou.current = false;
      inicio.current = [e.clientX, e.clientY];
      cancelar();
      tempo.current = setTimeout(() => { segurou.current = true; try { navigator.vibrate?.(12); } catch { /* sem vibração */ } aoSegurar(l); }, 450);
    },
    onPointerMove: (e: PointerEvent) => { if (Math.abs(e.clientX - inicio.current[0]) + Math.abs(e.clientY - inicio.current[1]) > 10) cancelar(); },
    onPointerUp: cancelar,
    onPointerLeave: cancelar,
    onPointerCancel: cancelar,
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    onClick: (e: { preventDefault: () => void }) => { if (segurou.current) { e.preventDefault(); segurou.current = false; } },
    style: { WebkitTouchCallout: "none", WebkitUserSelect: "none", userSelect: "none", touchAction: "manipulation" } as React.CSSProperties,
  });
}

/** folha de baixo com o que dá para fazer com o exemplar: marcar a situação em um toque e as demais ações */
export function FolhaDoLivro({ livro, acoes, onFechar }: { livro: LivroSalvo; acoes: AcaoDoMenu[]; onFechar: () => void }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onFechar(); };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [onFechar]);
  const marcar = acoes.filter((a): a is Extract<AcaoDoMenu, { tipo: "botao" }> => a.tipo === "botao" && a.nome.startsWith("mover para "));
  const resto = acoes.filter((a) => !marcar.includes(a as never));
  const item = "flex min-h-12 w-full items-center gap-3 px-4 text-left text-[14px] font-medium text-ameixa active:bg-papel";
  const icone = (nome: string) => nome.includes("exemplar") ? "M4 11l8-7 8 7v9H4z M9 20v-6h6v6" : nome.includes("favorit") ? "M12 20S3 14 3 8a5 5 0 0 1 9-2 5 5 0 0 1 9 2c0 6-9 12-9 12z" : nome.includes("remover") ? "M4 6h16 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7" : nome.includes("avaliar") ? "M12 3l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" : "M4 19V4h14v16H6a2 2 0 0 1 0-4h12";
  const simbolo = (nome: string) => <svg aria-hidden width="19" height="19" className="flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icone(nome)} /></svg>;
  const rotulo = (n: string) => n.replace("mover para ", "").replace(/^lidos$/, "lido").replace(/^quero ler$/, "quero ler");
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`ações de ${tituloLimpo(livro.titulo)}`} onContextMenu={(e) => e.preventDefault()} style={{ WebkitTouchCallout: "none", WebkitUserSelect: "none", userSelect: "none" }} className="fixed inset-0 z-[90] flex items-end justify-center bg-black/40" onClick={(e) => { if (e.target === e.currentTarget) onFechar(); }}>
      <div className="max-h-[82dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[20px] bg-creme pb-[calc(14px+env(safe-area-inset-bottom,0px))] shadow-[0_-10px_30px_#0004]">
        <div className="mx-auto mt-2 h-1 w-9 rounded-full bg-linha" />
        <div className="flex items-center gap-3 px-4 pt-3 pb-2">
          <div className="w-11 flex-none"><CapaDoLivro livro={livro} altura={64} className="!w-full" /></div>
          <div className="min-w-0">
            <p className="font-sans font-semibold truncate text-[18px] leading-tight text-ameixa">{tituloLimpo(livro.titulo)}</p>
            <p className="truncate text-[13px] text-cinza">{livro.autor} · {NOME_STATUS[statusDe(livro)]}</p>
          </div>
        </div>
        {marcar.length ? (
          <div className="flex gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
            {marcar.map((a) => (
              <button key={a.nome} type="button" onClick={() => { a.onClick(); onFechar(); }} className="h-9 flex-none rounded-full border border-linha bg-creme-quente px-4 text-[13px] font-semibold text-bordo active:bg-papel">{rotulo(a.nome)}</button>
            ))}
          </div>
        ) : null}
        <ul className="mt-1 divide-y divide-linha border-t border-linha">
          {resto.map((a) => (
            <li key={a.nome}>
              {a.tipo === "link"
                ? <Link href={a.href} onClick={onFechar} className={item}>{simbolo(a.nome)}{a.nome}</Link>
                : <button type="button" onClick={() => { a.onClick(); onFechar(); }} className={`${item} ${a.perigo ? "!text-[#b3261e]" : ""}`}>{simbolo(a.nome)}{a.nome}</button>}
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
