"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { EstrelaFesta } from "@/components/Celebracao";
import type { LivroDoClube } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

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
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-creme text-ameixa backdrop:bg-black/55 sm:inset-0 sm:m-auto sm:h-auto sm:max-h-[92dvh] sm:w-[calc(100%_-_32px)] sm:max-w-[460px] sm:rounded-[28px]">
      <div className="mx-auto flex min-h-full w-full max-w-[460px] flex-col px-5 pt-[max(16px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] sm:min-h-0 sm:p-5">
        <header className="mb-3 flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-[13px] font-semibold text-cinza">{clube}</p>
          <button type="button" onClick={fechar} disabled={ocupado} aria-label="Fechar resultado do sorteio" className="grid size-11 flex-none place-items-center rounded-full border border-linha text-xl text-bordo disabled:opacity-50">×</button>
        </header>
        <section className="relative isolate overflow-hidden rounded-[26px] bg-rosa-fundo px-5 pt-7 pb-6 text-center">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-60">
            <EstrelaFesta className="absolute top-[19%] left-[10%] size-9 rotate-12 text-bordo motion-safe:animate-[brilha_3s_ease-in-out_infinite]" />
            <EstrelaFesta className="absolute top-[41%] right-[12%] size-8 -rotate-12 text-bordo motion-safe:animate-[brilha_3s_.5s_ease-in-out_infinite]" />
            <EstrelaFesta className="absolute top-[8%] right-[16%] size-4 text-bordo/60" />
            <EstrelaFesta className="absolute top-[61%] left-[17%] size-4 text-bordo/60" />
          </div>
          <p className="text-[12px] font-bold uppercase tracking-[.16em] text-bordo">A roleta decidiu!</p>
          <h2 id={id} style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }} className="mt-1 text-[29px] font-medium leading-tight text-ameixa">E o livro é...</h2>
          <div className="relative mx-auto mt-6 w-[132px] motion-safe:animate-subir sm:w-[150px]">
            <div aria-hidden className="absolute -inset-4 -z-10 rounded-full bg-bordo/10 blur-2xl" />
            <CapaAuto livro={livro} className="w-full rounded-[6px] shadow-xl" />
          </div>
          <h3 className="mt-5 break-words text-[24px] font-semibold leading-tight text-ameixa">{tituloLimpo(livro.titulo)}</h3>
          {livro.autor ? <p className="mt-1 text-[14px] text-cinza">{livro.autor}</p> : null}
          {livro.paginas ? <p className="mt-1 text-[12px] text-cinza">{livro.paginas} páginas</p> : null}
        </section>
        {organizo ? (
          <div className="mt-5">
            <h3 className="text-[16px] font-semibold text-ameixa">Quando vamos ler?</h3>
            <div className="mt-3">{datas}</div>
            {erro ? <p role="alert" className="mt-3 text-[13px] text-erro">{erro}</p> : null}
            <button type="button" disabled={ocupado || !datasValidas} onClick={confirmar} className="mt-4 min-h-12 w-full rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme disabled:opacity-50">{ocupado ? "salvando…" : "Confirmar leitura do clube"}</button>
            <button type="button" onClick={fechar} disabled={ocupado} className="mt-2 min-h-11 w-full text-[14px] font-semibold text-bordo disabled:opacity-50">Voltar ao clube</button>
          </div>
        ) : (
          <div className="mt-5 text-center">
            <p className="text-[14px] leading-relaxed text-cinza">Quem organiza o clube vai confirmar as datas da próxima leitura.</p>
            <button type="button" onClick={fechar} className="mt-5 min-h-12 w-full rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">Voltar ao clube</button>
          </div>
        )}
      </div>
    </dialog>
  );
}
