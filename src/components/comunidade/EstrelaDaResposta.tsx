import { useId } from "react";
import { VALENDO } from "@/lib/ate-aqui";

/* a mesma estrela, cada vez mais cheia, para "até aqui, está valendo?": vazia, pela metade, inteira e explodindo.
   são só destas respostas; as estrelas das notas continuam como sempre. */

const pontas = (cx: number, cy: number, r: number, giro = 0) =>
  Array.from({ length: 14 }, (_, i) => {
    const a = (i * Math.PI) / 7 - Math.PI / 2 + giro, raio = i % 2 ? r * 0.5 : r;
    return `${(cx + Math.cos(a) * raio).toFixed(2)},${(cy + Math.sin(a) * raio).toFixed(2)}`;
  }).join(" ");

export const COR_DA_RESPOSTA = ["#8f9bc4", "#dd9358", "#e9b44c", "#e0563f"] as const;
const redondo = { strokeLinecap: "round", strokeLinejoin: "round" } as const;

const ESTRELA = pontas(20, 20, 14.5);
const RAIOS = Array.from({ length: 7 }, (_, i) => {
  const a = (i * 2 * Math.PI) / 7 - Math.PI / 2 + Math.PI / 7, p = (r: number) => `${(20 + Math.cos(a) * r).toFixed(1)} ${(20 + Math.sin(a) * r).toFixed(1)}`;
  return `M${p(16.5)}L${p(19.5)}`;
}).join("");

/** nivel: de 1 (arrastado) a 4 (viciante) */
export function EstrelaDaResposta({ nivel, className = "size-6" }: { nivel: number; className?: string }) {
  const cor = COR_DA_RESPOSTA[nivel - 1];
  const metade = useId();
  return (
    <svg aria-hidden viewBox="0 0 40 40" className={`flex-none overflow-visible ${className}`}>
      {nivel === 4 ? <>
        <polygon points={pontas(20, 20, 12.5)} fill={cor} stroke={cor} strokeWidth={2.2} {...redondo} />
        <path d={RAIOS} fill="none" stroke={cor} strokeWidth={2.2} {...redondo} />
      </> : <polygon points={ESTRELA} fill={cor} fillOpacity={nivel === 3 ? 1 : 0.2} stroke={cor} strokeWidth={2.4} {...redondo} />}
      {nivel === 2 ? <>
        <clipPath id={metade}><rect y="20.5" width="40" height="20" /></clipPath>
        <polygon points={ESTRELA} fill={cor} clipPath={`url(#${metade})`} />
      </> : null}
    </svg>
  );
}

/** o que a pessoa está achando, fora do cartão do livro */
export function Achando({ nivel, className = "" }: { nivel?: number; className?: string }) {
  const nome = VALENDO[(nivel ?? 0) - 1];
  return nome ? <p className={`flex items-center gap-2 text-[13px] leading-none ${className}`}><EstrelaDaResposta nivel={nivel!} className="size-6" /><span>achando <b className="font-semibold">{nome}</b></span></p> : null;
}
