"use client";

import { useEffect, useState } from "react";
import { Janela } from "@/components/estantes/AcoesDoLivro";
import { DesenhoDoFormato } from "@/components/livro/EscolherFormato";
import { formatos } from "@/lib/formatos";
import { usePerfil, type FormatoLivro, type LivroSalvo } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

/**
 * Quando um livro começa a ser lido (ou relido), pergunta em que formato e se quem segue vê.
 * Só quando é um livro por vez: importação e sincronização mudam vários juntos.
 */
export function PerguntaQuemVe() {
  const [livro, setLivro] = useState<LivroSalvo | null>(null);
  const [formato, setFormato] = useState<FormatoLivro | undefined>();
  const [mostrar, setMostrar] = useState(true);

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
        // o oculto que já tem formato não tem nada a responder
        if (!comecou || (novo.oculto && novo.formato)) return;
        setFormato(novo.formato);
        setMostrar(!novo.oculto);
        setLivro(novo);
      }),
    [],
  );

  if (!livro) return null;
  const pronto = () => {
    const atual = usePerfil.getState().livros.find((l) => l.id === livro.id);
    if (atual && (atual.formato !== formato || !!atual.oculto === mostrar)) usePerfil.getState().editarLivro(atual, { formato, oculto: !mostrar });
    setLivro(null);
  };

  return (
    <Janela titulo="como você vai ler?" onFechar={() => setLivro(null)}>
      <p className="text-[15px] leading-normal text-tinta-suave">{tituloLimpo(livro.titulo)} já está em lendo.</p>
      <div role="radiogroup" aria-label="formato da leitura" className="mt-4 grid grid-cols-3 gap-2">
        {formatos.map((f) => {
          const on = formato === f.id;
          return (
            <button key={f.id} type="button" role="radio" aria-checked={on} onClick={() => setFormato(on ? undefined : f.id)} className={`flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-[22px] text-[13px] font-semibold transition-[background-color,color,scale] duration-150 active:scale-[.97] motion-reduce:transition-none ${on ? "bg-[#fbe3a6] text-[#4a0d1c]" : "bg-papel text-ameixa"}`}>
              <DesenhoDoFormato d={f.icone} />{f.curto}
            </button>
          );
        })}
      </div>
      <button type="button" role="switch" aria-checked={mostrar} onClick={() => setMostrar((v) => !v)} className="mt-4 flex min-h-12 w-full items-center justify-between gap-3 px-1 text-left text-[15px] text-ameixa">
        mostrar para quem me segue
        <span aria-hidden className={`relative h-6 w-10 flex-none rounded-full transition-colors ${mostrar ? "bg-bordo" : "bg-linha"}`}><span className={`absolute top-[3px] size-[18px] rounded-full bg-creme transition-all ${mostrar ? "left-[19px]" : "left-[3px]"}`} /></span>
      </button>
      <button type="button" autoFocus onClick={pronto} className="mt-3 min-h-12 w-full rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">boa leitura</button>
    </Janela>
  );
}
