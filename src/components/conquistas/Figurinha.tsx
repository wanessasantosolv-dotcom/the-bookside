import { arteDaFigurinha } from "@/lib/arte-figurinhas";

/** a figurinha de uma conquista: quadrada, com a borda branca do adesivo; `vaga` é o lugar ainda vazio */
export function Figurinha({ id, vaga = false, className = "" }: { id: string; vaga?: boolean; className?: string }) {
  const arte = arteDaFigurinha(id);
  if (vaga) return (
    <svg xmlns="http://www.w3.org/2000/svg" aria-hidden viewBox="0 0 112 112" className={`block ${className}`}>
      <rect x="3" y="3" width="106" height="106" rx="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 5" opacity=".35" />
      {/* traços do próprio app (src/lib/arte-figurinhas.ts), nada escrito por pessoas */}
      <g transform="translate(17 17) scale(.78)" opacity=".2" style={{ filter: "grayscale(1)" }} dangerouslySetInnerHTML={{ __html: arte.d }} />
    </svg>
  );
  return (
    <svg xmlns="http://www.w3.org/2000/svg" aria-hidden viewBox="0 0 112 112" className={`block ${className}`}>
      <rect width="112" height="112" rx="20" fill="#fff" />
      <rect x="6" y="6" width="100" height="100" rx="15" fill={arte.f} />
      <g transform="translate(6 6)" dangerouslySetInnerHTML={{ __html: arte.d }} />
    </svg>
  );
}
