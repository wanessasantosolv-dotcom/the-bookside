import type { CSSProperties } from "react";
import Image from "next/image";

/* Artes do cadastro: desenhos próprios em SVG, só com as cores da marca. */
const PAPEL = "#fbf3e6";
const MADEIRA = "#c98a5e";
const MADEIRA2 = "#a96c47";
const BORDO = "#75132c";
const MANTEIGA = "#f1dfa0";
const ROSA = "#d9839a";
const AZUL = "#8297d1";
const OLIVA = "#52664e";
const OURO = "#e9b84a";

/** a estrela de sete pontas da marca */
export function pontosDaEstrela(cx: number, cy: number, r: number) {
  return Array.from({ length: 14 }, (_, i) => {
    const raio = i % 2 === 0 ? r : r * 0.4;
    const ang = (i * Math.PI) / 7;
    return `${(cx + raio * Math.sin(ang)).toFixed(1)},${(cy - raio * Math.cos(ang)).toFixed(1)}`;
  }).join(" ");
}

export function Estrela({ tamanho = 16, cor = BORDO, style }: { tamanho?: number; cor?: string; style?: CSSProperties }) {
  return (
    <svg aria-hidden width={tamanho} height={tamanho} viewBox="0 0 24 24" fill={cor} style={style}>
      <polygon points={pontosDaEstrela(12, 12, 12)} />
    </svg>
  );
}

function Ponta({ x, y, r, cor }: { x: number; y: number; r: number; cor: string }) {
  return <polygon points={pontosDaEstrela(x, y, r)} fill={cor} />;
}

function LivroDeitado({ x, y, w, h, cor, fita }: { x: number; y: number; w: number; h: number; cor: string; fita?: string }) {
  return (
    <g>
      {fita ? <path d={`M${x + w - 34} ${y + h}v14l6-5 6 5v-14z`} fill={fita} /> : null}
      <rect x={x} y={y} width={w} height={h} rx={5} fill={cor} />
      <rect x={x + 12} y={y + 5} width={w - 17} height={h - 10} rx={2} fill={PAPEL} />
      <path d={`M${x + 16} ${y + h / 2}h${w - 30}`} stroke="#d9c9b4" strokeWidth={1.2} />
      <rect x={x} y={y} width={12} height={h} rx={5} fill={cor} />
    </g>
  );
}

/** mesa de cabeceira com livros, caneca e abajur (boas-vindas) */
export function ArteCabeceira({ className }: { className?: string }) {
  return (
    <Image src="/brand/cabeceira-gato.webp" alt="Gatinho dormindo sobre livros, ao lado de uma caneca e um abajur" width={960} height={877} sizes="(min-width: 1024px) 490px, 300px" priority className={className} />
  );
}

/** um livro aberto com marcador (entrar) */
export function ArteLivroAberto({ largura = 180 }: { largura?: number }) {
  return (
    <svg role="img" aria-label="um livro aberto" width={largura} height={Math.round(largura * 0.68)} viewBox="0 0 220 150">
      <path d="M14 52c34-14 70-12 96 6 26-18 62-20 96-6v78c-34-12-70-10-96 8-26-18-62-20-96-8z" fill={BORDO} />
      <path d="M22 46c32-11 64-8 88 8v74c-24-15-56-18-88-9zM198 46c-32-11-64-8-88 8v74c24-15 56-18 88-9z" fill="#fffefa" stroke="#d9c9b4" strokeWidth={1.5} />
      <path d="M36 64c20-4 42-2 60 7M36 78c20-4 42-2 60 7M36 92c20-4 42-2 60 7M124 71c18-9 40-11 60-7M124 85c18-9 40-11 60-7" fill="none" stroke="#cbb9a2" strokeWidth={2} strokeLinecap="round" />
      <path d="M156 98v42l8-7 8 7V96z" fill="#ecaabb" />
      <Ponta x={110} y={22} r={16} cor={OURO} />
      <Ponta x={76} y={28} r={7} cor="#ecaabb" />
      <Ponta x={148} y={30} r={6} cor={AZUL} />
    </svg>
  );
}

const CORES_LOMBADA = [BORDO, ROSA, OLIVA, AZUL, OURO, MADEIRA2];
const ALTURAS = [128, 150, 112, 140, 160, 120, 134];

/** uma lombada para cada livro da meta */
export function ArteLombadas({ quantidade }: { quantidade: number }) {
  return (
    <div
      role="img"
      aria-label={`${quantidade} ${quantidade === 1 ? "livro" : "livros"} na estante`}
      className="flex h-[168px] items-end justify-center gap-[3px] rounded-[4px] border-b-[10px]"
      style={{ borderColor: MADEIRA }}
    >
      {Array.from({ length: quantidade }, (_, i) => (
        <span
          key={i}
          className="block max-w-[22px] flex-1 rounded-t-[3px]"
          style={{ height: ALTURAS[(i * 3) % ALTURAS.length], background: CORES_LOMBADA[(i * 5 + 2) % CORES_LOMBADA.length] }}
        />
      ))}
    </div>
  );
}
