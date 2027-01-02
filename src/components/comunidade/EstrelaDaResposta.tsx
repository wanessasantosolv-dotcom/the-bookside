import { VALENDO } from "@/lib/ate-aqui";

/* uma estrela para cada resposta de "até aqui, está valendo?": a com sono, a morna, a que brilha e a que pega fogo.
   são só destas respostas; as estrelas das notas continuam como sempre. */

const pontas = (cx: number, cy: number, r: number, giro = 0) =>
  Array.from({ length: 14 }, (_, i) => {
    const a = (i * Math.PI) / 7 - Math.PI / 2 + giro, raio = i % 2 ? r * 0.5 : r;
    return `${(cx + Math.cos(a) * raio).toFixed(2)},${(cy + Math.sin(a) * raio).toFixed(2)}`;
  }).join(" ");

export const COR_DA_RESPOSTA = ["#8f9bc4", "#dd9358", "#e9b44c", "#e0563f"] as const;
const redondo = { strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** nivel: de 1 (arrastado) a 4 (viciante) */
export function EstrelaDaResposta({ nivel, className = "size-6" }: { nivel: number; className?: string }) {
  const cor = COR_DA_RESPOSTA[nivel - 1];
  return (
    <svg aria-hidden viewBox="0 0 40 40" className={`flex-none overflow-visible ${className}`}>
      {nivel === 1 ? <>
        {/* deitadinha, só o contorno, com sono */}
        <polygon points={pontas(16, 25, 12.5, -0.22)} fill={cor} fillOpacity={0.25} stroke={cor} strokeWidth={2.4} {...redondo} />
        <path d="M29 4h8l-8 9h8" fill="none" stroke={cor} strokeWidth={2.2} {...redondo} />
      </> : nivel === 2 ? <>
        {/* cheia até a metade, com um vaporzinho */}
        <clipPath id="morno-metade"><rect x="0" y="25" width="40" height="15" /></clipPath>
        <polygon points={pontas(20, 25, 13)} fill={cor} fillOpacity={0.25} stroke={cor} strokeWidth={2.4} {...redondo} />
        <polygon points={pontas(20, 25, 13)} fill={cor} clipPath="url(#morno-metade)" />
        <path d="M12 9.500c-1.8-2 1.8-3.5 0-6M28 9.500c-1.8-2 1.8-3.5 0-6" fill="none" stroke={cor} strokeWidth={2.2} {...redondo} />
      </> : nivel === 3 ? <>
        {/* inteira e brilhando */}
        <polygon points={pontas(18, 22, 14.5)} fill={cor} stroke={cor} strokeWidth={2} {...redondo} />
        <path d="M34 4c.5 3 1 3.5 4 4-3 .5-3.5 1-4 4-.5-3-1-3.5-4-4 3-.5 3.5-1 4-4zM35 27c.35 2 .7 2.3 2.7 2.7-2 .35-2.350.7-2.7 2.7-.35-2-.7-2.350-2.7-2.7 2-.35 2.350-.7 2.7-2.700z" fill={cor} />
      </> : <>
        {/* pegando fogo */}
        <path d="M21 1.500c1 6 11.5 10.5 11.5 22.500A12.5 13.5 0 0 1 20 38 12.5 13.5 0 0 1 7.5 24.500c0-5.5 2.5-9.5 5-12 .3 3 1.3 4.8 3 6C15.5 11.5 17 5.5 21 1.500z" fill={cor} stroke={cor} strokeWidth={1.5} {...redondo} />
        <polygon points={pontas(20, 27, 8)} fill="#fff3d6" stroke="#fff3d6" strokeWidth={1} {...redondo} />
      </>}
    </svg>
  );
}

/** o que a pessoa está achando, fora do cartão do livro */
export function Achando({ nivel, className = "" }: { nivel?: number; className?: string }) {
  const nome = VALENDO[(nivel ?? 0) - 1];
  return nome ? <p className={`flex items-center gap-2 text-[13px] leading-none ${className}`}><EstrelaDaResposta nivel={nivel!} className="size-6" /><span>achando <b className="font-semibold">{nome}</b></span></p> : null;
}
