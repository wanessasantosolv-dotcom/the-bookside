import { MarcadoresSpoiler } from "@/components/leituras/SpoilersNaPista";
import type { MarcoSpoiler } from "@/lib/conversa";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import type { PessoaResumo } from "@/lib/social";

/*
 * A leitura do clube como uma corrida: uma pista só, com cada pessoa no ponto em que está
 * e a estrela na chegada. Quem está perto de outra pessoa aparece junto, num grupo.
 */

export type Corredor = { id: string; pessoa: PessoaResumo; nome: string; pct: number; pagina: number; souEu: boolean };

/** quem está mais perto que isto (em %) aparece junto, num grupo só */
const FOLGA = 30;

/** `marcas` são as páginas onde há recado guardado para você */
export function Pista({ corredores, marcas = [], total = 0, aoMarco }: { corredores: Corredor[]; marcas?: MarcoSpoiler[]; total?: number; aoMarco?: (m: MarcoSpoiler) => void }) {
  const grupos: Corredor[][] = [];
  for (const c of [...corredores].sort((a, b) => a.pct - b.pct || Number(b.souEu) - Number(a.souEu))) {
    const grupo = grupos[grupos.length - 1];
    if (grupo && c.pct - grupo[0].pct < FOLGA) grupo.push(c);
    else grupos.push([c]);
  }
  return (
    <div className="mx-6">
      {aoMarco ? <MarcadoresSpoiler marcos={marcas} total={total} aoEscolher={aoMarco} /> : null}
      <div className="relative h-20">
      {/* a pista */}
      <div className="absolute inset-x-0 top-[15px] h-1 -translate-y-1/2 rounded-full bg-linha" />
      <div className="absolute left-0 top-[15px] h-1 -translate-y-1/2 rounded-full bg-bordo/70 transition-[width] motion-reduce:transition-none" style={{width: `${corredores.find(c => c.souEu)?.pct ?? 0}%`}} />
      <span aria-hidden title="chegada" className="absolute top-[15px] right-0 translate-x-1/2 -translate-y-1/2 text-bordo"><Estrela className="size-5" /></span>
      <ul>
        {grupos.map((grupo) => {
          const eu = grupo.find((c) => c.souEu);
          const primeiro = eu ?? grupo[grupo.length - 1];
          const meio = grupo[0].pct; // os grupos começam a pelo menos FOLGA um do outro
          const marcaDe = (c: Corredor) => (c.pct >= 100 ? "★ terminou" : c.pct ? `${c.pct}%` : c.pagina ? `pág. ${c.pagina}` : "0%");
          // a marca é a de quem dá nome ao grupo (antes era uma faixa "0–11%", que ninguém entendia)
          const marca = marcaDe(primeiro);
          // nas pontas o grupo se apoia na borda, para não sair do cartão
          const apoio = meio < 15 ? "-translate-x-[15px] items-start" : meio > 85 ? "-translate-x-[calc(100%-15px)] items-end" : "-translate-x-1/2 items-center";
          return (
            <li key={grupo[0].id} className={`absolute top-0 flex flex-col ${apoio}`} style={{ left: `${meio}%` }}>
              <span className="flex -space-x-2">
                {[primeiro, ...grupo.filter((c) => c !== primeiro)].slice(0, 3).map((c, i) => (
                  <span key={c.id} style={{ zIndex: 3 - i }} className={`relative rounded-full border-2 bg-creme ${c.souEu ? "border-bordo" : "border-creme-quente"}`}><Avatar pessoa={c.pessoa} tamanho={26} /></span>
                ))}
              </span>
              <span className={`max-w-[76px] truncate text-[11px] leading-tight ${eu ? "font-bold text-bordo" : "text-ameixa"}`}>{primeiro.nome}{grupo.length > 1 ? ` +${grupo.length - 1}` : ""}</span>
              <span className="text-[11px] leading-tight whitespace-nowrap text-cinza">{marca}</span>
            </li>
          );
        })}
      </ul>
      </div>
    </div>
  );
}
