"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import lavado from "@/components/ui/Lavado.module.css";
import { useTintaDaEscolha } from "@/components/clube/MolduraDaEscolha";
import type { LivroDoClube } from "@/lib/clubes";
import { RevelacaoDoLivro } from "./RevelacaoDoLivro";

/** A revelação da roleta é uma tela própria, compartilhada por todos os membros. */
export function ResultadoDoSorteio({ livro, clube, organizo, datas, ocupado, datasValidas, erro, confirmar, fechar }: {
  livro: LivroDoClube["livro"];
  clube: string;
  organizo: boolean;
  datas: ReactNode;
  ocupado: boolean;
  datasValidas: boolean;
  erro: string | null;
  confirmar: () => void;
  fechar: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const no = dialogo.current;
    const anterior = document.body.style.overflow;
    no?.showModal();
    document.body.style.overflow = "hidden";
    return () => { no?.close(); document.body.style.overflow = anterior; };
  }, []);

  return (
    <dialog ref={dialogo} aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); if (!ocupado) fechar(); }}
      style={useTintaDaEscolha("azul")} className={`fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none overflow-y-auto overscroll-contain text-ameixa backdrop:bg-black/55 sm:inset-0 sm:m-auto sm:h-auto sm:max-h-[92dvh] sm:w-[calc(100%_-_32px)] sm:max-w-[460px] sm:rounded-[30px] ${lavado.azul}`}>
      <div className="mx-auto flex min-h-full w-full max-w-[460px] flex-col px-5 pt-[max(16px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] sm:min-h-0 sm:p-5">
        <header className="mb-3 flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-[13px] font-semibold">{clube}</p>
          <button type="button" onClick={fechar} disabled={ocupado} aria-label="Fechar resultado do sorteio" className="grid size-11 flex-none place-items-center rounded-full bg-(--bloco) text-xl disabled:opacity-50">×</button>
        </header>
        <section className="py-4">
          <h2 id={id} className="sr-only">a roleta decidiu</h2>
          <RevelacaoDoLivro livro={livro} selo={livro.paginas ? `${livro.paginas} páginas` : null} />
        </section>
        {organizo ? (
          <div className="mt-auto rounded-[26px] bg-(--bloco) p-5">
            <h3 className="!text-[16px] !font-semibold !text-inherit">quando vamos ler?</h3>
            <div className="mt-3">{datas}</div>
            {erro ? <p role="alert" className="mt-3 text-[13px] text-erro">{erro}</p> : null}
            <button type="button" disabled={ocupado || !datasValidas} onClick={confirmar} className="mt-4 min-h-12 w-full rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme disabled:opacity-50">{ocupado ? "salvando…" : "começar a leitura"}</button>
            <button type="button" onClick={fechar} disabled={ocupado} className="mt-2 min-h-11 w-full text-[15px] font-semibold disabled:opacity-50">voltar ao clube</button>
          </div>
        ) : (
          <div className="mt-5 text-center">
            <p className="text-[15px] leading-relaxed">quem organiza vai marcar as datas da leitura.</p>
            <button type="button" onClick={fechar} className="mt-5 min-h-12 w-full rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">voltar ao clube</button>
          </div>
        )}
      </div>
    </dialog>
  );
}
