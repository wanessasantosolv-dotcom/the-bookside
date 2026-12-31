"use client";

import { useEffect, useState } from "react";
import { Janela } from "@/components/estantes/AcoesDoLivro";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

/**
 * Quando um livro começa a ser lido (ou relido), pergunta quem vê.
 * Só quando é um livro por vez: importação e sincronização mudam vários juntos.
 */
export function PerguntaQuemVe() {
  const [livro, setLivro] = useState<LivroSalvo | null>(null);

  useEffect(
    () =>
      usePerfil.subscribe((s, antes) => {
        if (s.livros === antes.livros || s.email !== antes.email || !s.onboardingConcluido || !antes.livros.length) return;
        const anteriores = new Map(antes.livros.map((l) => [l.id, l]));
        const mudaram = s.livros.filter((l) => anteriores.get(l.id) !== l);
        if (mudaram.length !== 1) return;
        const [novo] = mudaram;
        const era = anteriores.get(novo.id);
        const comecou = (!novo.status || novo.status === "lendo") && (!era || (!!era.status && era.status !== "lendo"));
        if (comecou && !novo.oculto) setLivro(novo);
      }),
    [],
  );

  if (!livro) return null;
  const fechar = () => setLivro(null);
  const ocultar = () => {
    const atual = usePerfil.getState().livros.find((l) => l.id === livro.id);
    if (atual) usePerfil.getState().editarLivro(atual, { oculto: true });
    fechar();
  };

  return (
    <Janela titulo="mostrar que você começou?" onFechar={fechar}>
      <p className="text-[15px] leading-normal text-tinta-suave">{tituloLimpo(livro.titulo)} já está na sua lista de lendo. quem segue você pode acompanhar, ou a leitura fica só com você.</p>
      <div className="mt-5 flex flex-col gap-2">
        <button type="button" autoFocus onClick={fechar} className="min-h-12 rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">
          pode mostrar
        </button>
        <button type="button" onClick={ocultar} className="min-h-12 rounded-full bg-papel px-5 text-[15px] font-semibold text-ameixa">
          só para mim
        </button>
      </div>
      <p className="mt-4 text-center text-[13px] text-cinza">dá para mudar quando quiser, na página do livro.</p>
    </Janela>
  );
}
