"use client";

import type { Ref } from "react";
import type { LivroSalvo } from "@/lib/perfil-store";
import { corDoLivro } from "@/lib/cores";
import { SEM_NOME } from "@/lib/ocultos";
import { Estrela, contar, mesDe } from "./Pecas";
import css from "./Jornada.module.css";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const medida = (id: string, mod: number) => { let h = 7; for (const c of id) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h % mod; };

/** o topo da jornada: uma lombada por livro lido, em fila por mês, sobre uma prateleira */
export function EstanteDoAno({ lidos, total, meta, ano, alheia, rotulo, botao, abrir }: {
  lidos: LivroSalvo[]; total: number; meta?: number | null; ano: number; alheia: boolean; rotulo: string;
  botao?: Ref<HTMLButtonElement>; abrir: () => void;
}) {
  const grupos: { mes: number; livros: LivroSalvo[] }[] = [];
  const sem: LivroSalvo[] = [];
  for (const l of lidos) { const m = mesDe(l); if (m < 0) sem.push(l); }
  for (let m = 0; m < 12; m++) { const livros = lidos.filter((l) => mesDe(l) === m); grupos.push({ mes: m, livros }); }
  if (sem.length) grupos.push({ mes: -1, livros: sem });
  const pct = meta ? Math.min(100, Math.round((total / meta) * 100)) : 0;
  let k = 0;
  return (
    <section data-jornada-ano className="inverso relative overflow-hidden rounded-[24px] bg-[#75132c] text-[#f4f3ef]">
      <Estrela cor="#f1dfa0" className="pointer-events-none absolute -right-6 -top-8 size-[150px] opacity-[.12]" />
      <Estrela cor="#f1dfa0" className={`pointer-events-none absolute right-6 top-[74px] size-3.5 ${css.cintila}`} />
      <Estrela cor="#ecaabb" className={`pointer-events-none absolute left-[46%] top-5 size-2.5 ${css.cintila}`} />
      <button ref={botao} type="button" onClick={abrir} aria-label={`${rotulo} em ${ano}. Ver detalhes do ano`} className="relative block w-full px-5 pt-5 text-left">
        <span className="block text-[12px] font-semibold text-[#f6dfe3]">{alheia ? "o ano" : "seu ano"} · {ano}</span>
        <span data-jornada-total className="mt-2 block font-sans text-[clamp(28px,8.6vw,38px)] font-medium leading-[1.1] tracking-[-.035em]">
          {total ? <>{alheia ? "leu" : "você leu"} <em className="font-accent font-semibold text-[#f1dfa0] italic">{contar(total)}</em>{meta ? <> de {meta}</> : null}.</> : <>nenhuma leitura concluída ainda.</>}
        </span>
        {meta ? (
          <span className="mt-3 block h-2 rounded-full bg-[#f4f3ef]/25"><span className={`block h-2 rounded-full bg-[#f1dfa0] ${css.enche}`} style={{ ["--w" as string]: `${pct}%` }} /></span>
        ) : null}
        <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-bold text-[#f1dfa0]">ver detalhes do ano <span aria-hidden>›</span></span>
      </button>
      {total ? (
        <div aria-hidden onClick={abrir} className="relative mt-5 cursor-pointer px-5 pb-5">
          <div className="grid items-end gap-px" style={{ gridTemplateColumns: `repeat(${grupos.length}, minmax(0, 1fr))` }}>
            {grupos.map((g) => (
              <div key={g.mes} className="min-w-0">
                <div className="flex h-[96px] min-w-0 items-end justify-center border-b-[7px] border-[#c98a5e]" style={{ gap: g.livros.length > 3 ? 0 : 1 }}>
                  {g.livros.map((l) => {
                    const i = k++;
                    return <span key={`${l.id}-${i}`} className={`block min-w-0 flex-1 rounded-t-[4px] ${css.lombada}`} style={{ maxWidth: 15, height: 40 + medida(l.id + "h", 45), background: l.titulo === SEM_NOME ? "linear-gradient(#d9b98f 40%, #711427 40% 56%, #d9b98f 56%)" : corDoLivro(l.id), animationDelay: `${Math.min(i, 30) * 70}ms` }} />;
                  })}
                </div>
                <span className="mt-2 block text-center text-[11px] font-semibold leading-none text-[#f6dfe3]/85 sm:text-[11px]">{g.mes < 0 ? "?" : MESES[g.mes]}</span>
              </div>
            ))}
          </div>
        </div>
      ) : <div className="h-5" />}
    </section>
  );
}
