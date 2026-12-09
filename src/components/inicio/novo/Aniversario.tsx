"use client";

import { useNuvem } from "@/lib/nuvem";
import { usePerfil } from "@/lib/perfil-store";
import { dadosDaConta, fazAniversario } from "@/lib/dados-pessoais";

/** só no dia, só para a própria pessoa */
export function Aniversario({ className = "" }: { className?: string }) {
  const nascimento = useNuvem((s) => dadosDaConta(s.usuario).nascimento);
  const nome = usePerfil((s) => s.nome);
  if (!fazAniversario(nascimento)) return null;
  return (
    <p className={`rounded-[20px] bg-[#f1dfa0] px-5 py-4 text-[17px] font-semibold tracking-[-.02em] text-[#4b1623] ${className}`}>
      feliz aniversário{nome ? `, ${nome}` : ""}
    </p>
  );
}
