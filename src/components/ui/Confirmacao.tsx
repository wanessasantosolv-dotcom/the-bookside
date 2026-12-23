"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { create } from "zustand";

type Pedido = { texto: string; sim: string; nao: string | null; perigo: boolean; responder: (ok: boolean) => void };
const usePedido = create<{ pedido: Pedido | null }>(() => ({ pedido: null }));

function abrir(p: Omit<Pedido, "responder">) {
  // um pedido por vez: o que estava aberto conta como "não"
  usePedido.getState().pedido?.responder(false);
  return new Promise<boolean>((resolve) => {
    const responder = (ok: boolean) => {
      usePedido.setState({ pedido: null });
      resolve(ok);
    };
    usePedido.setState({ pedido: { ...p, responder } });
  });
}

/** pergunta de sim ou não na janela do app (no lugar do confirm do navegador) */
export function confirmar(texto: string, { sim = "confirmar", nao = "cancelar", perigo = false } = {}) {
  return abrir({ texto, sim, nao, perigo });
}

/** um aviso com um botão só (no lugar do alert do navegador) */
export function avisar(texto: string) {
  return abrir({ texto, sim: "entendi", nao: null, perigo: false });
}

/** fica no layout: é quem desenha a janela */
export function Confirmacao() {
  const pedido = usePedido((s) => s.pedido);
  const caminho = usePathname();
  const caixa = useRef<HTMLDivElement>(null);

  // mudou de tela com a janela aberta: fecha sem fazer nada
  useEffect(() => () => usePedido.getState().pedido?.responder(false), [caminho]);

  useEffect(() => {
    if (!pedido) return;
    const antes = document.activeElement as HTMLElement | null;
    const botoes = () => [...(caixa.current?.querySelectorAll("button") ?? [])];
    botoes()[0]?.focus();
    // o teclado fica na janela: o Esc daqui não pode fechar o que está por baixo
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        pedido.responder(false);
      } else if (e.key === "Tab") {
        e.preventDefault();
        e.stopPropagation();
        const b = botoes();
        b[(b.indexOf(document.activeElement as HTMLButtonElement) + 1) % b.length]?.focus();
      }
    };
    window.addEventListener("keydown", tecla, true);
    return () => {
      window.removeEventListener("keydown", tecla, true);
      antes?.focus?.();
    };
  }, [pedido]);

  if (!pedido) return null;
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={pedido.texto}
      data-confirmacao
      className="fixed inset-0 z-[120] grid place-items-center bg-[#2a0f18]/55 px-6"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) pedido.responder(false);
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div ref={caixa} className="max-h-[80dvh] w-full max-w-[340px] overflow-y-auto rounded-[24px] border border-linha bg-creme p-5 shadow-[0_24px_60px_-24px_#00000080]">
        <p className="text-center text-[16px] leading-relaxed text-ameixa">{pedido.texto}</p>
        <div className="mt-5 flex flex-col gap-2">
          {pedido.nao && pedido.perigo ? (
            <button type="button" onClick={() => pedido.responder(false)} className="min-h-11 rounded-full border border-bordo/40 px-5 text-[14px] font-semibold text-bordo">{pedido.nao}</button>
          ) : null}
          <button type="button" onClick={() => pedido.responder(true)} className="min-h-11 rounded-full bg-bordo px-5 text-[14px] font-semibold text-creme">{pedido.sim}</button>
          {pedido.nao && !pedido.perigo ? (
            <button type="button" onClick={() => pedido.responder(false)} className="min-h-11 rounded-full px-5 text-[14px] font-semibold text-bordo">{pedido.nao}</button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
