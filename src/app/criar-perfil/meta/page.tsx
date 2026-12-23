"use client";

import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";
import { usePerfil } from "@/lib/perfil-store";

const CORES = ["#9A8C41", "#F5A5C6", "#711427", "#C17F41", "#FBDB91", "#99BFE4", "#C77D7C", "#DFDC51"];

/** a pilha de livros que cresce com a meta (cada livro mais fino quando são muitos) */
function Pilha({ n, legenda }: { n: number; legenda: string }) {
  const altura = Math.min(18, Math.floor(236 / n)) - 2;
  return (
    <div className="relative flex h-[290px] flex-col items-center justify-end" aria-hidden>
      <span className="absolute top-0 right-3 rotate-[4deg] rounded-2xl bg-manteiga px-3 py-1.5 text-[12px] font-bold text-ameixa">{legenda}</span>
      <span className="mb-0.5 text-[24px] leading-none text-[#F47861]">✦</span>
      <div className="flex flex-col-reverse items-center gap-[2px]">
        {Array.from({ length: n }, (_, i) => (
          <i key={i} className="block rounded-[4px] transition-[width] duration-300 animate-[pop_.35s_both]" style={{ height: Math.max(4, altura), width: 150 - ((i * 9) % 40), background: CORES[i % CORES.length], transform: `translateX(${((i * 13) % 14) - 7}px)` }} />
        ))}
      </div>
      <span className="mt-0.5 h-2 w-[230px] rounded bg-[#C17F41]" />
    </div>
  );
}

const redondo = "flex size-14 flex-none items-center justify-center rounded-full border border-linha bg-creme-quente text-[26px] text-bordo disabled:opacity-40";

export default function MetaPage() {
  const meta = usePerfil((s) => s.meta);
  const atualizar = usePerfil((s) => s.atualizar);
  const concluido = usePerfil((s) => s.onboardingConcluido);
  const n = Math.min(52, Math.max(1, meta ?? 12));
  const ano = new Date().getFullYear();
  const legenda = n === 12 ? "um livro por mês" : n < 12 ? "no seu tempo" : `cerca de ${Math.round(n / 12)} por mês`;

  return (
    <Passo
      voltar={concluido ? { href: "/perfil/editar", rotulo: "editar perfil" } : { href: "/criar-perfil/objetivo", rotulo: "objetivo" }}
      passo={concluido ? undefined : 3}
      totalPassos={8}
      titulo={`quantos livros em *${ano}*?`}
      descricao="sem cobrança: dá pra mudar quando quiser."
      rodape={<><BotaoLink href={concluido ? "/perfil/editar" : "/criar-perfil/gostos"} onClick={() => atualizar({ meta: n })}>definir meta</BotaoLink><BotaoLink className="mt-2" variante="contorno" href={concluido ? "/perfil/editar" : "/criar-perfil/gostos"} onClick={() => atualizar({ meta: null })}>sem meta por agora</BotaoLink></>}
    >
      <Pilha n={n} legenda={legenda} />
      <div className="mt-3 flex items-center justify-between px-2" aria-live="polite">
        <button type="button" aria-label="diminuir a meta" disabled={n <= 1} onClick={() => atualizar({ meta: n - 1 })} className={redondo}>
          −
        </button>
        <div className="text-center">
          <div className="font-revista text-[64px] leading-[68px] text-bordo">{n}</div>
          <div className="text-[13px] text-cinza">livros</div>
        </div>
        <button type="button" aria-label="aumentar a meta" disabled={n >= 52} onClick={() => atualizar({ meta: n + 1 })} className={redondo}>
          +
        </button>
      </div>
    </Passo>
  );
}
