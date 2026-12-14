"use client";

import { useRouter } from "next/navigation";
import { Passo } from "@/components/onboarding/Passo";
import { Botao } from "@/components/ui/Botao";
import { usePerfil, type Perfil } from "@/lib/perfil-store";

type Objetivo = NonNullable<Perfil["objetivo"]>;

const ICONES = {
  organizar: "M5 4h5v16H5zM14 4h5v16h-5z",
  juntos: "M8 11a3 3 0 100-6 3 3 0 000 6zM2 20c0-3 3-5 6-5s6 2 6 5M17 11a3 3 0 100-6M18 15c2 .5 4 2.500 4 5",
  descobrir: "M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.500-4.500",
  "ler-mais": "M4 19V9M10 19V5M16 19v-7M22 19H2",
};

const OPCOES: { id: Objetivo; titulo: string; sub: string }[] = [
  { id: "organizar", titulo: "organizar minhas leituras", sub: "estante, progresso e anotações" },
  { id: "juntos", titulo: "ler junto", sub: "clubes e leitura com amigas" },
  { id: "descobrir", titulo: "achar o próximo livro", sub: "sugestões pro seu gosto" },
  { id: "ler-mais", titulo: "ler mais", sub: "metas e constância" },
];

export default function ObjetivoPage() {
  const router = useRouter();
  const objetivo = usePerfil((s) => s.objetivo);
  const atualizar = usePerfil((s) => s.atualizar);
  return (
    <Passo
      voltar={{ href: "/criar-perfil/dados", rotulo: "dados" }}
      passo={3}
      totalPassos={7}
      titulo="o que te *trouxe* aqui?"
      descricao="escolha o que mais importa agora. você pode mudar suas preferências depois."
      pular="/criar-perfil/gostos"
      rodape={
        <Botao onClick={() => router.push(objetivo === "ler-mais" ? "/criar-perfil/meta" : "/criar-perfil/gostos")}>continuar</Botao>
      }
    >
      <div role="radiogroup" aria-label="o que te trouxe aqui" className="flex flex-col gap-3">
        {OPCOES.map((o) => {
          const on = objetivo === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => atualizar({ objetivo: o.id })}
              className={`flex w-full items-center gap-3.5 rounded-[18px] bg-creme-quente p-4 text-left transition-colors ${on ? "border-2 border-bordo" : "border border-linha"}`}
            >
              <span className={`flex size-11 flex-none items-center justify-center rounded-full ${on ? "bg-bordo text-creme" : "bg-papel text-bordo"}`}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d={ICONES[o.id]} />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold">{o.titulo}</span>
                <span className="block text-[13px] text-cinza">{o.sub}</span>
              </span>
            </button>
          );
        })}
      </div>
    </Passo>
  );
}
