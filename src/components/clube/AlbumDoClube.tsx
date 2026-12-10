import type { SeloDoClube } from "@/components/clube/Conquistas";
import { Estrela } from "@/components/numeros/jornada/Pecas";

// o que vai desenhado em cada figurinha
const MIOLO: Record<string, string> = { l1: "1", l5: "5", l10: "10", p5k: "5k", todos: "♥", notas: "★", e1: "1º", e5: "5º", ano: "1 ano" };
const GIRO = ["-rotate-3", "-rotate-2", "-rotate-3", "rotate-0", "rotate-0"];

/** os selos como um álbum: o que o clube já conquistou fica colado, o resto espera no lugar */
export function AlbumDoClube({ lista }: { lista: SeloDoClube[] }) {
  const ganhos = lista.filter((s) => s.valor >= s.meta).length;
  return (
    <section className="mt-3 rounded-[22px] bg-creme-quente px-4 py-4">
      <p className="flex items-baseline justify-between gap-3">
        <span className="font-revista text-[20px] text-ameixa italic">o álbum do clube</span>
        <span className="text-[12px] text-cinza">{ganhos} de {lista.length}</span>
      </p>
      <ul className="mt-3 grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-5">
        {lista.map((s, i) => {
          const ganhou = s.valor >= s.meta;
          return (
            <li key={s.id} title={s.como} className="flex flex-col items-center text-center">
              <span className={`grid h-[88px] w-[74px] place-items-center rounded-xl border-2 border-dashed font-revista ${MIOLO[s.id]?.length > 2 ? "text-[19px]" : "text-[30px]"} ${ganhou ? `border-bordo text-bordo ${GIRO[i % GIRO.length]}` : "border-linha text-cinza opacity-60"}`}>
                {MIOLO[s.id] ?? <Estrela className="size-8" />}
              </span>
              <span className={`mt-1.5 text-[12px] leading-tight ${ganhou ? "font-semibold text-tinta" : "text-cinza"}`}>{s.nome.toLowerCase()}</span>
              {!ganhou && s.meta > 1 ? <span className="text-[11px] text-cinza">{Math.min(s.valor, s.meta).toLocaleString("pt-BR")} de {s.meta.toLocaleString("pt-BR")}</span> : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
