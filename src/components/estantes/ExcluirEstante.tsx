"use client";

import { Janela } from "@/components/estantes/AcoesDoLivro";
import type { LivroSalvo } from "@/lib/perfil-store";

/** Confirma a exclusão de uma estante própria, avisando quando há livros que só existem nela. */
export function ExcluirEstante({ nome, livros, onFechar, onExcluir }: { nome: string; livros: LivroSalvo[]; onFechar: () => void; onExcluir: () => void }) {
  const soAqui = livros.filter((l) => l.soNaLista).length;
  const ficam = livros.length - soAqui;
  return (
    <Janela titulo={`excluir “${nome}”?`} onFechar={onFechar}>
      <p className="text-[14px] text-tinta-suave">
        {!livros.length ? "ela está vazia. " : null}
        {ficam ? `${ficam === 1 ? "1 livro continua" : `${ficam} livros continuam`} na sua biblioteca. ` : null}
        {soAqui ? `${soAqui === 1 ? "1 livro está só nesta estante e sai" : `${soAqui} livros estão só nesta estante e saem`} junto com ela. ` : null}
        não dá para desfazer.
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" autoFocus onClick={onFechar} className="h-10 rounded-full px-4 text-[13px] font-semibold text-cinza hover:text-ameixa">
          cancelar
        </button>
        <button type="button" onClick={onExcluir} className="h-10 rounded-full bg-bordo px-5 text-[13px] font-semibold text-creme">
          excluir
        </button>
      </div>
    </Janela>
  );
}
