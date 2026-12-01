"use client";

import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";
import { pilhasDeGostos } from "@/lib/dados";
import { usePerfil } from "@/lib/perfil-store";

export default function GostosPage() {
  const concluido = usePerfil((s) => s.onboardingConcluido);
  const gostos = usePerfil((s) => s.gostos);
  const alternarGosto = usePerfil((s) => s.alternarGosto);

  return (
    <Passo
      voltar={concluido ? { href: "/perfil/editar", rotulo: "editar perfil" } : { href: "/criar-perfil/nome", rotulo: "nome" }}
      passo={concluido ? undefined : 2}
      totalPassos={2}
      eyebrow="o que você lê"
      frase="escolha seus gêneros favoritos"
      titulo="do que você gosta?"
      descricao="escolha o que você gosta de ler para receber sugestões. você pode escolher depois."
      rodape={
        <BotaoLink href={concluido ? "/perfil/editar" : "/bem-vinda/pronto"}>
          {concluido ? "voltar ao perfil" : gostos.length ? "concluir perfil" : "pular e concluir"}
        </BotaoLink>
      }
    >
      <fieldset>
        <legend className="sr-only">gêneros que você gosta</legend>
        <div className="flex flex-wrap gap-2">
          {pilhasDeGostos.flat().map((g) => {
            const on = gostos.includes(g.nome);
            return (
              <label
                key={g.nome}
                className={`flex h-10 cursor-pointer items-center rounded-pill border-[1.5px] px-4 text-[13px] font-semibold transition-colors ${
                  on
                    ? "border-bordo bg-bordo text-creme"
                    : "border-linha bg-creme-quente text-ameixa"
                }`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  onChange={() => alternarGosto(g.nome)}
                />
                {g.nome}
              </label>
            );
          })}
        </div>
      </fieldset>

      <p className="mt-6 text-center font-accent text-[15px] leading-[1.3] italic text-cinza" aria-live="polite">
        {gostos.length} {gostos.length === 1 ? "escolhido" : "escolhidos"}
      </p>
    </Passo>
  );
}
