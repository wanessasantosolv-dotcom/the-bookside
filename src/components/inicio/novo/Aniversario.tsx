"use client";

import { useNuvem } from "@/lib/nuvem";
import { usePerfil } from "@/lib/perfil-store";
import { dadosDaConta, fazAniversario } from "@/lib/dados-pessoais";

const FRASES = [
  "hoje o capítulo é seu",
  "mais um ano, mais páginas",
  "hoje vale ler o que você quiser",
  "novo ano, estante maior",
];

/** só no dia, só para a própria pessoa */
export function Aniversario({ className = "" }: { className?: string }) {
  const nascimento = useNuvem((s) => dadosDaConta(s.usuario).nascimento);
  const nome = usePerfil((s) => s.nome);
  if (!fazAniversario(nascimento)) return null;
  const frase = FRASES[new Date().getDate() % FRASES.length];
  return (
    <div className={`relative overflow-hidden rounded-[22px] bg-[#FBDB91] px-5 py-4 text-[#0F0E0C] ${className}`}>
      <svg aria-hidden width="150" height="64" viewBox="0 0 150 64" className="pointer-events-none absolute right-0 top-0 opacity-40">
        <circle cx="120" cy="16" r="5" fill="#711427" />
        <circle cx="140" cy="42" r="4" fill="#F5A5C6" />
        <rect x="96" y="36" width="10" height="4" fill="#99BFE4" transform="rotate(30 96 36)" />
        <circle cx="84" cy="12" r="3" fill="#C17F41" />
        <rect x="124" y="4" width="8" height="3" fill="#F47861" transform="rotate(-25 124 4)" />
      </svg>
      <p className="relative text-[11px] font-extrabold uppercase tracking-[.2em] text-[#711427]">feliz aniversário</p>
      <p className="relative mt-0.5 text-[24px] font-extrabold leading-tight tracking-[-.03em]">{nome ? `${nome}, ` : ""}{frase}</p>
    </div>
  );
}
