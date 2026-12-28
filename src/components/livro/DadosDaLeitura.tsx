"use client";

import { useState } from "react";
import { dataParcial } from "@/lib/estantes";
import { formatos } from "@/lib/formatos";
import { diasDeLeitura } from "@/lib/numeros";
import type { FormatoLivro, LivroSalvo, StatusLivro } from "@/lib/perfil-store";

const data = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" }) : null);
const link = "min-h-11 text-left text-[13px] font-semibold text-bordo";

function Linha({ nome, valor }: { nome: string; valor: string | null | undefined }) {
  if (!valor) return null;
  return <div className="flex min-h-12 items-center justify-between gap-4 px-4"><dt className="text-[15px]">{nome}</dt><dd className="text-right text-[15px] text-cinza">{valor}</dd></div>;
}

/** datas, formato e leituras anteriores: o que é da pessoa sobre esta leitura */
export function DadosDaLeitura({ livro, status, onFormato, onCancelarReleitura, onCorrigirDuplicata }: {
  livro: LivroSalvo;
  status: StatusLivro;
  onFormato: (f: FormatoLivro | undefined) => void;
  onCancelarReleitura: () => void;
  onCorrigirDuplicata: (indice: number, manterAnterior: boolean) => void;
}) {
  const [historico, setHistorico] = useState(false);
  const releituras = livro.releituras ?? [];
  const relendo = status !== "lido" && releituras.length > 0;
  const dias = status === "lido" ? diasDeLeitura(livro) : null;
  return (
    <section aria-label="dados da leitura">
      <dl className="divide-y divide-linha overflow-hidden rounded-3xl bg-creme-quente text-ameixa">
        {status === "quero" ? <Linha nome="na sua lista desde" valor={data(livro.adicionadoEm)} /> : null}
        {status !== "quero" ? <Linha nome="começou" valor={data(livro.iniciadoEm)} /> : null}
        {status === "lido" ? <Linha nome="terminou" valor={dataParcial(livro) ?? data(livro.lidoEm) ?? "sem data"} /> : null}
        {dias ? <Linha nome="tempo de leitura" valor={dias === 1 ? "1 dia" : `${dias} dias`} /> : null}
        {status === "pausado" || status === "abandonado" ? <Linha nome={status === "pausado" ? "pausado desde" : "abandonado em"} valor={data(livro.paradoEm ?? livro.atualizadoEm)} /> : null}
        {status !== "quero" ? (
          <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 px-4 py-2">
            <dt className="text-[15px]">formato</dt>
            <dd role="radiogroup" aria-label="formato da leitura" className="flex gap-1">
              {formatos.map((f) => {
                const on = livro.formato === f.id;
                return <button key={f.id} type="button" role="radio" aria-checked={on} onClick={() => onFormato(on ? undefined : f.id)} className={`min-h-11 rounded-full px-3 text-[13px] font-semibold ${on ? "bg-bordo text-creme" : "text-cinza hover:text-bordo"}`}>{f.curto}</button>;
              })}
            </dd>
          </div>
        ) : null}
      </dl>
      {releituras.length ? (
        <div className="mt-1 flex flex-wrap gap-x-5 px-4">
          <button type="button" aria-expanded={historico} onClick={() => setHistorico((v) => !v)} className={link}>{historico ? "esconder leituras anteriores" : `leituras anteriores (${releituras.length})`}</button>
          {relendo ? <button type="button" onClick={onCancelarReleitura} className={link}>cancelar releitura</button> : null}
        </div>
      ) : null}
      {historico ? (
        <ol className="mt-1 divide-y divide-linha rounded-3xl bg-creme-quente px-4 text-[13px] text-ameixa">
          {releituras.map((r, i) => (
            <li key={i} className="flex flex-wrap justify-between gap-2 py-3">
              <span>{i + 1}ª leitura · {data(r.iniciadoEm) ?? "?"} → {dataParcial(r) ?? data(r.lidoEm) ?? "sem data"}</span>
              <span className="text-ouro">{r.nota ? `${r.nota.toLocaleString("pt-BR", { minimumFractionDigits: 1 })} ★` : ""}</span>
              {status === "lido" ? <details className="basis-full">
                <summary className="w-fit cursor-pointer py-2 underline">corrigir registro duplicado</summary>
                <p className="mt-1">qual conclusão quer manter para esta leitura?</p>
                <div className="flex flex-wrap gap-x-4">
                  <button type="button" className={link} onClick={() => onCorrigirDuplicata(i, true)}>manter anterior · {dataParcial(r) ?? data(r.lidoEm) ?? "sem data"}</button>
                  <button type="button" className={link} onClick={() => onCorrigirDuplicata(i, false)}>manter atual · {dataParcial(livro) ?? data(livro.lidoEm) ?? "sem data"}</button>
                </div>
              </details> : null}
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
