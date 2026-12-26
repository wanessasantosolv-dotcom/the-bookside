"use client";

import { useState } from "react";
import type { LivroSalvo } from "@/lib/perfil-store";

const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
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
  const [nome, setNome] = useState("");
  const tenho = !!livro.possuido || !!livro.emprestado;
  const emp = livro.emprestado;

  const botao = "min-h-9 rounded-full px-3.5 text-[12px] font-semibold";
  return (
    <section aria-label="meu exemplar" className="mt-4 rounded-[20px] border border-linha bg-papel p-4 text-ameixa">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[18px] leading-tight">meu exemplar</h2>
          <p className="mt-0.5 text-[12px] text-tinta-suave">
            {emp ? `emprestado para ${emp.para} desde ${bonita(emp.em)}` : tenho ? (fora ? "está em meus livros, sem lista de leitura" : "está na sua casa") : fora ? "tem este livro? dá para guardar sem pôr em quero ler" : "você tem este livro?"}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={tenho}
          aria-label="tenho este livro"
          disabled={!!emp}
          onClick={() => onMudar({ possuido: !livro.possuido })}
          className={`relative h-6 w-10 flex-none rounded-full transition-colors disabled:opacity-60 ${tenho ? "bg-bordo" : "bg-linha"}`}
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
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const para = nome.trim();
                if (!para) return;
                onMudar({ emprestado: { para, em: hoje() }, possuido: true });
                setEmprestando(false);
                setNome("");
              }}
            >
              <input
                autoFocus
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="para quem?"
                maxLength={60}
                aria-label="para quem você emprestou"
                className="h-11 min-w-0 flex-1 rounded-full border border-linha bg-creme px-4 text-[14px] outline-none focus:border-bordo"
              />
              <button type="submit" className={`${botao} bg-bordo text-creme`}>emprestar</button>
              <button type="button" onClick={() => setEmprestando(false)} className={`${botao} text-tinta-suave`}>cancelar</button>
            </form>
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
