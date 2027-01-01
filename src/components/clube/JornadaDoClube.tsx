"use client";

import { Filtros } from "@/components/ui/Alternar";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { useState } from "react";
import { Carimbo } from "@/components/clube/Carimbo";
import { PainelContextual } from "@/components/PainelContextual";
import { emOrdemDeSelos, type Grupo, type SeloDoClube } from "@/components/clube/selos";
import { useSelosDoClube } from "@/components/clube/useSelosDoClube";
import lavado from "@/components/ui/Lavado.module.css";
import { Titulo } from "@/components/ui/Titulo";

/** Os selos do clube: os que já ganharam, o próximo e, num painel, todos por tema. */

const GRUPOS: Grupo[] = ["leituras", "a gente", "volta ao mundo"];
const num = (n: number) => n.toLocaleString("pt-BR");
const mes = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { month: "short", year: "numeric" }).replaceAll(".", "").replace(" de ", " ");
const falta = (s: SeloDoClube) => (s.meta > 1 ? `${num(Math.min(s.valor, s.meta))} de ${num(s.meta)}` : s.como);

export function JornadaDoClube() {
  const { lista } = useSelosDoClube();
  const { ganhos, faltam } = emOrdemDeSelos(lista);
  const proximo = faltam[0];

  const [grupo, setGrupo] = useState<Grupo>("leituras");
  const [todos, setTodos] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[720px] space-y-6 px-4 pt-4 pb-6 lg:max-w-none lg:px-0">
      {/* os selos: um tema por vez */}
      {lista.length ? (
        <section aria-label="os selos do clube">
          <div className="flex items-baseline justify-between gap-3"><Titulo>nossos selos</Titulo><button type="button" aria-haspopup="dialog" onClick={() => setTodos(true)} className="min-h-11 text-[14px] font-medium text-cinza">ver os {lista.length}</button></div>
          {ganhos.length ? <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pt-1 pb-2 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">{ganhos.map((s) => <li key={s.id} className="w-20 flex-none text-center"><Carimbo selo={s} tamanho={76} /><span className="mt-1 block text-[12px] leading-tight font-semibold">{s.nome}</span></li>)}</ul> : null}
          {proximo ? (
            <div className={`${lavado.azul} mt-4 flex items-center gap-4 rounded-3xl p-4`}>
              <Carimbo selo={proximo} tamanho={64} />
              <div className="min-w-0 flex-1">
                <p className="text-[12px]">o próximo</p>
                <p className="text-[15px] leading-tight font-semibold">{proximo.nome}</p>
                <p className="mt-1 text-[12px]">{falta(proximo)}</p>
                {proximo.meta > 1 ? <span aria-hidden className="mt-2 block h-2 overflow-hidden rounded-full bg-current/15"><span className="block h-full rounded-full bg-current" style={{ width: `${Math.min(100, (proximo.valor / proximo.meta) * 100)}%` }} /></span> : null}
              </div>
            </div>
          ) : null}
          {todos ? <PainelContextual titulo={`selos · ${ganhos.length} de ${lista.length}`} aoFechar={() => setTodos(false)}>
          <Filtros rotulo="tema dos selos" valor={grupo} aoMudar={setGrupo} className="mt-4" opcoes={GRUPOS.map((g) => ({ id: g, nome: g }))} />
          <ul className="mt-4 grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4">
            {lista.filter((s) => s.grupo === grupo).map((s) => (
              <li key={s.id} title={s.como} className="flex flex-col items-center text-center">
                <Carimbo selo={s} tamanho={60} />
                <span className={`mt-1 line-clamp-2 text-[11px] leading-tight ${s.ganhou ? "font-semibold text-ameixa" : "text-cinza"}`}>{s.nome}</span>
                <span className={`text-[11px] leading-snug ${s.ganhou ? "text-texto-post" : "text-cinza"}`}>{s.ganhou ? (s.quando ? mes(s.quando) : "conquistado") : falta(s)}</span>
              </li>
            ))}
          </ul>
          </PainelContextual> : null}
        </section>
      ) : <Carregamento texto="buscando os selos…" className="mt-6"/>}

    </div>
  );
}
