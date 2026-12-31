"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { create } from "zustand";
import { avisar as avisarRapido } from "@/lib/aviso";

type Pedido = { texto: string; sim: string; nao: string | null; perigo: boolean; link?: string; responder: (ok: boolean) => void };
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

/** quando a cópia automática falha: mostra o link para copiar (no lugar do prompt do navegador) */
export function mostrarLink(link: string) {
  return abrir({ texto: "copie o link do livro", sim: "copiar link", nao: "fechar", perigo: false, link });
}

/** fica no layout: é quem desenha a janela */
export function Confirmacao() {
  const pedido = usePedido((s) => s.pedido);
  const caminho = usePathname();
  const janela = useRef<HTMLDialogElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);

  // mudou de tela com a janela aberta: fecha sem fazer nada
  useEffect(() => () => usePedido.getState().pedido?.responder(false), [caminho]);

  useEffect(() => {
    if (!pedido) return;
    const antes = document.activeElement as HTMLElement | null;
    // como janela de verdade, fica por cima até das folhas que já estão abertas
    const d = janela.current;
    if (d && !d.open) d.showModal();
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
  // a pergunta vira o título; o que vem depois dela explica
  const corte = pedido.texto.search(/\?["”]?(?=\s)/);
  const fim = corte < 0 ? pedido.texto.length : corte + 1;
  const pergunta = pedido.texto.slice(0, fim), explicacao = pedido.texto.slice(fim).trim();
  const aceitar = async () => {
    if (!pedido.link) return pedido.responder(true);
    try {
      await navigator.clipboard.writeText(pedido.link);
      pedido.responder(true);
      avisarRapido("link copiado");
    } catch {
      campo.current?.select();
      avisarRapido("segure sobre o link para copiar");
    }
  };
  return (
    <dialog
      ref={janela}
      onCancel={(e) => { e.preventDefault(); pedido.responder(false); }}
      role="alertdialog"
      aria-modal="true"
      aria-label={pedido.texto}
      data-confirmacao
      className="fixed inset-0 z-[120] m-0 grid size-full max-h-none max-w-none place-items-center border-0 bg-[#110d11]/50 px-6 backdrop:bg-transparent"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) pedido.responder(false);
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div ref={caixa} className="max-h-[80dvh] w-full max-w-[360px] overflow-y-auto rounded-[28px] bg-creme-quente p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,.5)]">
        <p className="text-[20px] leading-tight font-semibold tracking-tight text-ameixa">{pergunta}</p>
        {explicacao ? <p className="mt-2 text-[15px] leading-normal text-tinta-suave">{explicacao}</p> : null}
        {pedido.link ? (
          <input ref={campo} readOnly value={pedido.link} aria-label="link do livro" onFocus={(e) => e.currentTarget.select()} className="mt-3 h-11 w-full rounded-[12px] border border-bege bg-creme-quente px-3 text-[13px] text-ameixa" />
        ) : null}
        <div className="mt-5 flex flex-col gap-2">
          {pedido.nao && pedido.perigo ? (
            <button type="button" onClick={() => pedido.responder(false)} className="min-h-12 rounded-full bg-papel px-5 text-[15px] font-semibold text-ameixa">{pedido.nao}</button>
          ) : null}
          <button type="button" onClick={aceitar} className="min-h-12 rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">{pedido.sim}</button>
          {pedido.nao && !pedido.perigo ? (
            <button type="button" onClick={() => pedido.responder(false)} className="min-h-12 rounded-full bg-papel px-5 text-[15px] font-semibold text-ameixa">{pedido.nao}</button>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
