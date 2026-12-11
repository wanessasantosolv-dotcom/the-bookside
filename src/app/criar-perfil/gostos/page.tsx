"use client";

import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";
import { pilhasDeGostos } from "@/lib/dados";
import { usePerfil } from "@/lib/perfil-store";

export default function GostosPage() {
  const concluido = usePerfil((s) => s.onboardingConcluido);
  const gostos = usePerfil((s) => s.gostos);
  const alternarGosto = usePerfil((s) => s.alternarGosto);
  const formatos = usePerfil((s) => s.formatos);
  const atualizar = usePerfil((s) => s.atualizar);

  return (
    <Passo
      voltar={concluido ? { href: "/perfil/editar", rotulo: "editar perfil" } : { href: "/criar-perfil/objetivo", rotulo: "objetivo" }}
      passo={concluido ? undefined : 3}
      totalPassos={5}
      titulo="o que te prende num *livro*?"
      descricao="marque quantos quiser. isso muda o que a gente sugere."
      pular={concluido ? undefined : "/criar-perfil/estante"}
      rodape={
        <BotaoLink href={concluido ? "/perfil/editar" : "/criar-perfil/estante"}>
          {concluido ? "voltar ao perfil" : "continuar"}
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

      <fieldset className="mt-7 border-t border-linha pt-5">
        <legend className="text-[13px] font-bold">como você lê?</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {["físico", "e-book", "áudio"].map((f) => {
            const on = formatos.includes(f);
            return (
              <label key={f} className={`flex h-10 cursor-pointer items-center rounded-pill border-[1.5px] px-4 text-[13px] font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-bordo ${on ? "border-bordo bg-bordo text-creme" : "border-linha bg-creme-quente text-ameixa"}`}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => atualizar({ formatos: on ? formatos.filter((x) => x !== f) : [...formatos, f] })} />
                {f}
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="mt-6 text-center text-[13px] text-cinza" aria-live="polite">
        {gostos.length} {gostos.length === 1 ? "gênero escolhido" : "gêneros escolhidos"}
      </p>
    </Passo>
  );
}
