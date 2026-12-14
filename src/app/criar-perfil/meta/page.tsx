"use client";

import { ArteLombadas } from "@/components/cadastro/Arte";
import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";
import { usePerfil } from "@/lib/perfil-store";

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
      totalPassos={7}
      titulo={`quantos livros em *${ano}*?`}
      descricao="sem cobrança: dá pra mudar quando quiser."
      rodape={<><BotaoLink href={concluido ? "/perfil/editar" : "/criar-perfil/gostos"} onClick={() => atualizar({ meta: n })}>definir meta</BotaoLink><BotaoLink className="mt-2" variante="contorno" href={concluido ? "/perfil/editar" : "/criar-perfil/gostos"} onClick={() => atualizar({ meta: null })}>sem meta por agora</BotaoLink></>}
    >
      <ArteLombadas quantidade={n} />
      <div className="mt-6 flex items-center justify-between px-2" aria-live="polite">
        <button type="button" aria-label="diminuir a meta" disabled={n <= 1} onClick={() => atualizar({ meta: n - 1 })} className={redondo}>
          −
        </button>
        <div className="text-center">
          <div className="font-revista text-[88px] leading-[92px] text-bordo">{n}</div>
          <div className="text-[13px] text-cinza">{legenda}</div>
        </div>
        <button type="button" aria-label="aumentar a meta" disabled={n >= 52} onClick={() => atualizar({ meta: n + 1 })} className={redondo}>
          +
        </button>
      </div>
    </Passo>
  );
}
