import { Estrela } from "@/components/numeros/jornada/Pecas";

/** a folhinha de calendário do encontro: com o dia marcado, ou com a estrela esperando a data */
export function Folhinha({ mes, dia, grande }: { mes: string; dia?: number; grande?: boolean }) {
  return (
    <span aria-hidden className={`inline-block flex-none -rotate-[4deg] overflow-hidden bg-white text-center shadow-md ${grande ? "w-[116px] rounded-2xl" : "w-[52px] rounded-[12px]"}`}>
      <span className={`block bg-bordo text-creme ${grande ? "py-2 text-[12px]" : "py-1 text-[11px]"}`}>{grande ? mes : mes.slice(0, 3)}</span>
      <span className={`grid place-items-center ${grande ? "h-[76px]" : "h-9"}`}>
        {dia ? <span className={`font-revista text-bordo ${grande ? "text-[34px]" : "text-[22px]"}`}>{dia}</span> : <Estrela className={`text-rosa-claro ${grande ? "size-11" : "size-5"}`} />}
      </span>
    </span>
  );
}
