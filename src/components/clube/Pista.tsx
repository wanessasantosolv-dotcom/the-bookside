import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import type { PessoaResumo } from "@/lib/social";

/*
 * A leitura do clube como uma corrida: uma pista só, com cada pessoa no ponto em que está
 * e a estrela na chegada. Quem está muito perto de outra pessoa desce de raia.
 */

export type Corredor = { id: string; pessoa: PessoaResumo; nome: string; pct: number; pagina: number; souEu: boolean };

/** distância mínima (em %) para duas pessoas dividirem a mesma raia */
const FOLGA = 17;

export function Pista({ corredores, ritmo }: { corredores: Corredor[]; ritmo: number | null }) {
  const fimDaRaia: number[] = [];
  const postos = [...corredores]
    .sort((a, b) => a.pct - b.pct || Number(b.souEu) - Number(a.souEu))
    .map((c) => {
      let raia = fimDaRaia.findIndex((fim) => c.pct - fim >= FOLGA);
      if (raia < 0) raia = fimDaRaia.length;
      fimDaRaia[raia] = c.pct;
      return { ...c, raia };
    });
  const raias = Math.max(1, fimDaRaia.length);
  return (
    <div className="relative mx-6" style={{ height: 30 + raias * 50 }}>
      {/* a pista */}
      <div className="absolute inset-x-0 top-[15px] h-1.5 -translate-y-1/2 rounded-full bg-linha">
        {ritmo !== null ? <span aria-hidden title="ritmo de hoje" className="absolute -top-1 h-3.5 w-[2px] rounded bg-oliva" style={{ left: `${ritmo}%` }} /> : null}
      </div>
      <span aria-hidden title="chegada" className="absolute top-[15px] right-0 translate-x-1/2 -translate-y-1/2 text-bordo"><Estrela className="size-5" /></span>
      <ul>
        {postos.map((c) => {
          const marca = c.pct >= 100 ? "chegou" : c.pct ? `${c.pct}%` : c.pagina ? `pág. ${c.pagina}` : "0%";
          return (
            <li key={c.id} className="absolute flex w-14 -translate-x-1/2 flex-col items-center" style={{ left: `${c.pct}%`, top: c.raia * 50, zIndex: postos.length - c.raia }}>
              <span className={`rounded-full border-2 ${c.souEu ? "border-bordo" : "border-creme-quente"}`}><Avatar pessoa={c.pessoa} tamanho={26} /></span>
              <span className={`w-full truncate text-center text-[11px] leading-tight ${c.souEu ? "font-semibold text-bordo" : "text-tinta"}`}>{c.nome}</span>
              <span className="text-[11px] leading-tight text-cinza">{marca}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
