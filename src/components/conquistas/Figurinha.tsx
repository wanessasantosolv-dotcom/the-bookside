import { arteDaFigurinha } from "@/lib/arte-figurinhas";
import css from "./mural.module.css";

/** a figurinha de uma conquista, sem borda; `vaga` é o lugar ainda por preencher */
export function Figurinha({ id, vaga = false, className = "" }: { id: string; vaga?: boolean; className?: string }) {
  const arte = arteDaFigurinha(id);
  return (
    <svg xmlns="http://www.w3.org/2000/svg" aria-hidden viewBox="0 0 100 100" className={`block ${vaga ? "bg-papel" : ""} ${className}`}>
      {vaga ? null : <rect width="100" height="100" fill={arte.f} />}
      {/* traços do próprio app (src/lib/arte-figurinhas.ts), nada escrito por pessoas */}
      <g className={vaga ? css.vaga : undefined} dangerouslySetInnerHTML={{ __html: arte.d }} />
    </svg>
  );
}
