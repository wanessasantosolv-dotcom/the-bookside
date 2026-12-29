import { Estrela } from "@/components/numeros/jornada/Pecas";

/** a nota em cinco estrelinhas, com a metade quando tem */
export function Notinha({ nota, className = "" }: { nota: number; className?: string }) {
  return (
    <span role="img" aria-label={`nota ${String(nota).replace(".", ",")} de 5`} className={`flex items-center justify-center gap-px ${className}`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const cheia = Math.max(0, Math.min(1, nota - i));
        return (
          <span key={i} className="relative block size-3 flex-none">
            <Estrela className="absolute inset-0 size-3 opacity-20" />
            {cheia ? <span className="absolute inset-0" style={{ clipPath: `inset(0 ${(1 - cheia) * 100}% 0 0)` }}><Estrela className="block size-3" /></span> : null}
          </span>
        );
      })}
    </span>
  );
}
