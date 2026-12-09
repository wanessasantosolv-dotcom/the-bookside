import type { ReactNode } from "react";
import type { TrilhaId } from "@/lib/conquistas";

/*
 * O desenho de cada conquista: um selo recortado, na cor da trilha, com as
 * estrelinhas do nível na fita. Ainda não conquistado, fica apagado e
 * tracejado, com um arco mostrando quanto falta.
 */

const BO = "#75132c", VIN = "#4d0c1c", AZ = "#8fa3d8", ROS = "#ecaabb", MANT = "#f1dfa0", SAG = "#a9b593", CIT = "#d5dd76", COG = "#d9b98c", PAP = "#f9f6ee";

const borda = (cx: number, cy: number, r: number, n = 14) =>
  Array.from({ length: 2 * n }, (_, i) => {
    const raio = i % 2 ? r * 0.9 : r;
    return `${(cx + raio * Math.sin((i * Math.PI) / n)).toFixed(1)},${(cy - raio * Math.cos((i * Math.PI) / n)).toFixed(1)}`;
  }).join(" ");
const estrela = (cx: number, cy: number, r: number) =>
  Array.from({ length: 14 }, (_, i) => {
    const raio = i % 2 ? r * 0.45 : r;
    return `${(cx + raio * Math.sin((i * Math.PI) / 7)).toFixed(1)},${(cy - raio * Math.cos((i * Math.PI) / 7)).toFixed(1)}`;
  }).join(" ");

export const FUNDO_SELO: Record<TrilhaId, string> = { livros: MANT, paginas: COG, seguidos: AZ, paises: "#52664e", tijolo: ROS, resenhas: SAG, generos: BO, meta: MANT, maratona: VIN, foco: "#35466c", amigos: CIT };

const ARTE: Record<TrilhaId, () => ReactNode> = {
  livros: () => (
    <>
      <rect x="30" y="38" width="9" height="30" fill={PAP} />
      <rect x="41" y="32" width="9" height="36" fill={BO} />
      <rect x="52" y="40" width="9" height="28" fill={AZ} />
      <rect x="63" y="35" width="8" height="33" fill={ROS} transform="rotate(8 67 68)" />
      <rect x="26" y="68" width="48" height="3" fill={BO} />
    </>
  ),
  paginas: () => (
    <>
      <path d="M50 70C40 63 30 63 22 66V36c8-3 18-3 28 4 10-7 20-7 28-4v30c-8-3-18-3-28 4Z" fill={PAP} />
      <path d="M50 40v30" stroke={BO} strokeWidth="1.4" />
      <path d="M28 44h15M28 50h15M28 56h12M57 44h15M57 50h15" stroke={BO} strokeWidth="1.2" opacity=".5" />
    </>
  ),
  seguidos: () => (
    <>
      <path d="M22 70Q36 58 50 66T78 62V80H22Z" fill="#5d73b4" />
      {Array.from({ length: 7 }, (_, i) => (
        <circle key={i} cx={(50 + 26 * Math.cos(Math.PI * (1 - i / 6))).toFixed(1)} cy={(58 - 26 * Math.sin(Math.PI * (1 - i / 6))).toFixed(1)} r="4" fill={MANT} />
      ))}
    </>
  ),
  paises: () => (
    <>
      <circle cx="50" cy="52" r="20" fill={AZ} />
      <path d="M38 44c5-3 9 2 13-1s7 1 9 4c-3 3-8 1-10 5s-6 2-8 6c-4-2-6-8-4-14Z" fill={SAG} />
      <path d="M58 60c3-1 6 1 6 4-3 2-5 2-7 0Z" fill={SAG} />
      <path d="M26 34l6 3" stroke={PAP} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  tijolo: () => (
    <>
      <rect x="30" y="34" width="40" height="34" rx="2" fill={BO} />
      <rect x="33" y="37" width="34" height="28" fill={VIN} />
      <path d="M30 40h40M30 46h40M30 52h40M30 58h40" stroke={PAP} strokeWidth=".8" opacity=".35" />
      <rect x="40" y="44" width="20" height="10" fill={MANT} />
    </>
  ),
  resenhas: () => (
    <>
      <rect x="30" y="30" width="40" height="44" rx="2" fill={PAP} />
      <path d="M36 40h28M36 47h28M36 54h20" stroke={BO} strokeWidth="1.5" opacity=".6" />
      <path d="M56 70l16-16 5 5-16 16h-5z" fill={BO} />
    </>
  ),
  generos: () => (
    <>
      {([[40, 42, ROS], [60, 42, AZ], [50, 58, CIT], [36, 60, MANT], [64, 60, PAP]] as const).map(([x, y, c]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="9" fill={c} />
      ))}
    </>
  ),
  meta: () => (
    <>
      <polygon points={estrela(50, 52, 22)} fill={BO} />
      <polygon points={estrela(50, 52, 9)} fill={MANT} />
    </>
  ),
  maratona: () => (
    <>
      <circle cx="50" cy="54" r="18" fill={PAP} />
      <path d="M50 54V42M50 54l8 5" stroke={BO} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M45 30h10" stroke={PAP} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  foco: () => (
    <>
      <path d="M34 46h28v12a14 14 0 0 1-28 0z" fill={PAP} />
      <path d="M62 49h4a5 5 0 0 1 0 10h-4" fill="none" stroke={PAP} strokeWidth="3" />
      <path d="M42 40c0-4 4-4 4-8M50 40c0-4 4-4 4-8" stroke={PAP} strokeWidth="2" strokeLinecap="round" fill="none" />
    </>
  ),
  amigos: () => (
    <>
      <circle cx="40" cy="44" r="8" fill={ROS} />
      <circle cx="60" cy="44" r="8" fill={MANT} />
      <path d="M26 70c2-10 8-15 14-15s12 5 14 15Z" fill={ROS} />
      <path d="M46 70c2-10 8-15 14-15s12 5 14 15Z" fill={MANT} />
    </>
  ),
};

export function SeloConquista({ id, nivel, progresso, tamanho = 64, className }: { id: TrilhaId; nivel: number; progresso?: number; tamanho?: number; className?: string }) {
  const fundo = FUNDO_SELO[id];
  if (!nivel) {
    const a = 2 * Math.PI * (progresso ?? 0);
    return (
      <svg aria-hidden width={tamanho} height={tamanho} viewBox="0 0 100 100" className={className} style={{ display: "block", flex: "none" }}>
        <polygon points={borda(50, 50, 44)} fill="var(--selo-apagado, #E9E6DD)" stroke="#B9B7AD" strokeWidth="1.4" strokeDasharray="3 2.4" />
        {progresso && progresso < 1 ? (
          <path d={`M50 6A44 44 0 ${progresso > 0.5 ? 1 : 0} 1 ${(50 + 44 * Math.sin(a)).toFixed(1)} ${(50 - 44 * Math.cos(a)).toFixed(1)}`} fill="none" stroke={BO} strokeWidth="3" strokeLinecap="round" />
        ) : null}
        <g opacity=".5" style={{ filter: "grayscale(1) contrast(.7)" }}>{ARTE[id]()}</g>
      </svg>
    );
  }
  return (
    <svg aria-hidden width={tamanho} height={tamanho} viewBox="0 0 100 100" className={className} style={{ display: "block", flex: "none" }}>
      <polygon points={borda(50, 50, 46)} fill={fundo} />
      <circle cx="50" cy="50" r="37" fill="none" stroke={PAP} strokeOpacity=".55" strokeWidth="1" strokeDasharray="2 2" />
      {ARTE[id]()}
      {Array.from({ length: Math.min(nivel, 5) }, (_, i) => (
        <polygon key={i} points={estrela(50 + (i - (Math.min(nivel, 5) - 1) / 2) * 11, 86, 5)} fill={fundo !== MANT ? MANT : BO} />
      ))}
    </svg>
  );
}
