"use client";

import { useClube } from "@/components/clube/Contexto";

/* O mês do clube: hoje, o fim do prazo e os encontros. Fica na coluna ao lado, no computador. */

const dois = (n: number) => String(n).padStart(2, "0");

export function CalendarioDoClube() {
  const { lendo, encontros } = useClube();
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = hoje.getMonth();
  const doMes = (d: Date) => d.getFullYear() === ano && d.getMonth() === mes;
  const prazo = lendo?.prazo ? new Date(`${lendo.prazo.slice(0, 10)}T12:00:00`) : null;
  const diaPrazo = prazo && doMes(prazo) ? prazo.getDate() : null;
  const dosEncontros = encontros.map((e) => new Date(e.quando)).filter(doMes).sort((a, b) => a.getTime() - b.getTime());
  const comEncontro = new Set(dosEncontros.map((d) => d.getDate()));
  const vazios = new Date(ano, mes, 1).getDay();
  const dias = new Date(ano, mes + 1, 0).getDate();
  const nomeDoMes = hoje.toLocaleDateString("pt-BR", { month: "long" });
  return (
    <section aria-label={`calendário de ${nomeDoMes}`} className="rounded-[18px] bg-creme-quente px-3.5 py-3">
      <p className="font-revista text-[16px] text-ameixa italic">{nomeDoMes}</p>
      <div className="mt-1 grid grid-cols-7 text-center text-[11.5px]">
        {["d", "s", "t", "q", "q", "s", "s"].map((d, i) => (
          <span key={i} className="text-[10px] text-cinza">{d}</span>
        ))}
        {Array.from({ length: vazios }, (_, i) => <span key={`v${i}`} />)}
        {Array.from({ length: dias }, (_, i) => {
          const n = i + 1;
          const marca = comEncontro.has(n)
            ? "bg-[color-mix(in_srgb,var(--club-estrela,#ecaabb)_70%,transparent)] font-semibold text-ameixa"
            : n === diaPrazo
              ? "bg-bordo font-semibold text-creme"
              : n === hoje.getDate()
                ? "border border-bordo text-ameixa"
                : "text-ameixa";
          const nota = comEncontro.has(n) ? "encontro" : n === diaPrazo ? "fim do prazo" : n === hoje.getDate() ? "hoje" : undefined;
          return (
            <span key={n} title={nota} aria-label={nota ? `${n}, ${nota}` : undefined} className={`mx-auto grid size-[23px] place-items-center rounded-full ${marca}`}>
              {n}
            </span>
          );
        })}
      </div>
      <ul className="mt-1.5 flex flex-wrap gap-x-3 text-[11.5px] text-cinza">
        {diaPrazo ? <li><span className="text-bordo">●</span> {dois(diaPrazo)} · fim do prazo</li> : null}
        {dosEncontros.map((d) => (
          <li key={d.toISOString()}>
            <span className="text-[var(--club-estrela,#ecaabb)]">●</span> {dois(d.getDate())} · encontro
          </li>
        ))}
        {!diaPrazo && !dosEncontros.length ? <li>nada marcado este mês.</li> : null}
      </ul>
    </section>
  );
}
