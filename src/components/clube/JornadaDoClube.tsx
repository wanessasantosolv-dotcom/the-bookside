"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { Carimbo } from "@/components/clube/Carimbo";
import { emOrdemDeSelos, type SeloDoClube } from "@/components/clube/selos";
import { useSelosDoClube } from "@/components/clube/useSelosDoClube";
import lavado from "@/components/ui/Lavado.module.css";
import { Titulo } from "@/components/ui/Titulo";

/** As conquistas do clube: a próxima, as que já vieram e as que faltam. */

const num = (n: number) => n.toLocaleString("pt-BR");
const mes = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { month: "short", year: "numeric" }).replaceAll(".", "").replace(" de ", " ");
const falta = (s: SeloDoClube) => (s.meta > 1 ? `${num(Math.min(s.valor, s.meta))} de ${num(s.meta)}` : s.como);

function Selos({ lista }: { lista: SeloDoClube[] }) {
  return (
    <ul className="mt-4 grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
      {lista.map((s) => (
        <li key={s.id} title={s.como} className="flex flex-col items-center text-center">
          <Carimbo selo={s} tamanho={84} />
          <span className={`mt-2 line-clamp-2 text-[13px] leading-tight ${s.ganhou ? "font-semibold text-texto-post" : "text-cinza"}`}>{s.nome}</span>
          <span className="mt-0.5 text-[12px] leading-snug text-cinza">{s.ganhou ? (s.quando ? mes(s.quando) : "conquistado") : falta(s)}</span>
        </li>
      ))}
    </ul>
  );
}

export function JornadaDoClube() {
  const { lista } = useSelosDoClube();
  const { ganhos, faltam } = emOrdemDeSelos(lista);
  const proximo = faltam[0];
  if (!lista.length) return <Carregamento texto="buscando os selos…" className="mt-6" />;
  return (
    <div className="mx-auto w-full max-w-[820px] space-y-8 px-4 pt-4 pb-6 lg:px-0">
      {proximo ? (
        <section aria-label="o próximo selo" className={`${lavado.azul} flex items-center gap-4 rounded-3xl p-4`}>
          <Carimbo selo={proximo} tamanho={64} />
          <div className="min-w-0 flex-1">
            <p className="text-[12px]">o próximo</p>
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[17px] leading-tight font-semibold">{proximo.nome}</p>
              {proximo.meta > 1 ? <p className="flex-none text-[13px] font-semibold tabular-nums">{falta(proximo)}</p> : null}
            </div>
            {proximo.meta > 1 ? <span aria-hidden className="mt-3 block h-2 overflow-hidden rounded-full bg-current/15"><span className="block h-full rounded-full bg-current" style={{ width: `${Math.min(100, (proximo.valor / proximo.meta) * 100)}%` }} /></span> : <p className="mt-1 text-[13px]">{proximo.como}</p>}
          </div>
        </section>
      ) : null}
      {ganhos.length ? (
        <section aria-labelledby="selos-ganhos">
          <div className="flex items-baseline justify-between gap-3"><Titulo id="selos-ganhos">nossos selos</Titulo><p className="text-[14px] text-cinza">{ganhos.length} de {lista.length}</p></div>
          <Selos lista={ganhos} />
        </section>
      ) : null}
      {faltam.length > 1 ? (
        <section aria-labelledby="selos-faltam">
          <Titulo id="selos-faltam">ainda faltam</Titulo>
          <Selos lista={faltam.slice(1)} />
        </section>
      ) : null}
    </div>
  );
}
