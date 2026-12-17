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
    <div className={`relative flex items-center gap-3 overflow-hidden rounded-[16px] bg-[#FBE7B0] px-3.5 py-2.5 text-[#3b0716] ${className}`}>
      <span aria-hidden className="grid size-9 flex-none place-items-center rounded-full bg-[#711427] text-[16px] text-[#FBDB91]">✦</span>
      <p className="min-w-0 text-[14px] leading-tight"><b className="font-revista text-[16px]">feliz aniversário{nome ? `, ${nome}` : ""}!</b><span className="block text-[12px] opacity-75">{frase}</span></p>
    </div>
  );
}
