import type { ReactNode } from "react";
import { Titulo } from "@/components/ui/Titulo";
import { Voltar } from "@/components/Voltar";

/** O topo das telas de dentro: a seta, o nome da tela ao lado e, se houver, uma ação no canto. */
export function Topo({ padrao, rotulo, children, destaque, direita, className = "" }: { padrao: string; rotulo?: string; children: ReactNode; destaque?: string; direita?: ReactNode; className?: string }) {
  return (
    <header className={`flex min-h-12 items-center gap-1 ${className}`}>
      <Voltar padrao={padrao} rotulo={rotulo} />
      <Titulo nivel="tela" destaque={destaque} className="min-w-0 flex-1">{children}</Titulo>
      {direita}
    </header>
  );
}
