"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Janela } from "@/components/estantes/AcoesDoLivro";
import { FormEmprestar } from "@/components/livro/FormEmprestar";
import { avisar } from "@/lib/aviso";
import css from "./Livro.module.css";
import type { LivroSalvo } from "@/lib/perfil-store";

const bonita = (iso: string) => {
  const [a, m, d] = iso.split("-");
  return a && m && d ? `${d}/${m}/${a}` : iso;
};

/** "tenho este livro" e "emprestei para…": alimentam as estantes "meus livros" e "emprestados". */
export function MeuExemplar({
  livro,
  fora = false,
  onMudar,
}: {
  livro: LivroSalvo;
  /** o livro não está em nenhuma lista de leitura */
  fora?: boolean;
  onMudar: (d: Partial<LivroSalvo>) => void;
}) {
  const [emprestando, setEmprestando] = useState(false);
  const tenho = !!livro.possuido || !!livro.emprestado;
  const emp = livro.emprestado;

  const botao = "min-h-9 rounded-full px-4 text-[12px] font-semibold";
  return (
    <section aria-label="meu exemplar" className="px-4 py-3 text-ameixa">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-sans text-[15px] leading-tight font-normal">meu exemplar</h2>
          <p className="mt-1 text-[13px] text-cinza">
            {emp ? `emprestado para ${emp.para} desde ${bonita(emp.em)}` : tenho ? (fora ? "guardado só em meus livros" : "está na sua casa") : fora ? "tem em casa? guarde só em meus livros" : "você tem este livro?"}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={tenho}
          aria-label="tenho este livro"
          disabled={!!emp}
          onClick={() => onMudar({ possuido: !livro.possuido })}
          className={`relative after:absolute after:-inset-2.5 h-6 w-10 flex-none rounded-full transition-colors disabled:opacity-60 ${tenho ? "bg-bordo" : "bg-linha"}`}
        >
          <span className={`absolute top-[3px] size-[18px] rounded-full bg-creme transition-all ${tenho ? "left-[19px]" : "left-[3px]"}`} />
        </button>
      </div>

      {tenho ? (
        <div className="mt-3">
          {emp ? (
            <button type="button" onClick={() => onMudar({ emprestado: undefined, possuido: true })} className={`${botao} bg-bordo text-creme`}>
              voltou pra mim
            </button>
          ) : emprestando ? (
            <FormEmprestar aoCancelar={() => setEmprestando(false)} aoEmprestar={(emprestado) => { onMudar({ emprestado, possuido: true }); setEmprestando(false); }} />
          ) : (
            <button type="button" onClick={() => setEmprestando(true)} className={`${botao} border border-bordo text-bordo`}>
              emprestei para alguém
            </button>
          )}
        </div>
      ) : null}
    </section>
  );
}

/** embaixo do título: um toque diz que o livro está em casa; outro abre o empréstimo */
export function ExemplarNoTopo({ livro, fora, onMudar }: { livro: LivroSalvo; fora: boolean; onMudar: (d: Partial<LivroSalvo>) => void }) {
  const [aberto, setAberto] = useState(false);
  const emp = livro.emprestado;
  const tenho = !!livro.possuido || !!emp;
  return (
    <>
      <button type="button" aria-haspopup={tenho ? "dialog" : undefined} onClick={() => { if (tenho) return setAberto(true); onMudar({ possuido: true }); avisar("guardado em meus livros"); }}
        className={`flex min-h-11 max-w-full items-center gap-2 rounded-full px-4 text-[15px] font-semibold ${tenho ? css.cheio : css.pilula}`}>
        <svg aria-hidden viewBox="0 0 24 24" className="size-[19px] flex-none" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={tenho && !emp ? "M5 12.500l4.500 4.500L19 7" : "M4 11 12 4.500 20 11v8.500h-5.500V14h-5v5.500H4z"} /></svg>
        <span className="truncate">{emp ? `com ${emp.para}` : tenho ? "tenho em casa" : "tem em casa?"}</span>
      </button>
      {aberto ? createPortal(<Janela titulo={emp ? "está emprestado" : "este livro é seu"} onFechar={() => setAberto(false)}>
        <div className="-mx-4"><MeuExemplar livro={livro} fora={fora} onMudar={(d) => { onMudar(d); if (d.possuido === false) setAberto(false); }} /></div>
        <button type="button" autoFocus onClick={() => setAberto(false)} className="mt-3 min-h-12 w-full rounded-full bg-papel text-[15px] font-semibold text-ameixa">pronto</button>
      </Janela>, document.body) : null}
    </>
  );
}
