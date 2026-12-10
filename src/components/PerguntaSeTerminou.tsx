"use client";

import { Janela } from "@/components/estantes/AcoesDoLivro";
import { usePerfil } from "@/lib/perfil-store";
import { respostaDoTermino, useDuvidaDeTermino } from "@/lib/termino-duvida";

/** aparece quando um livro com data de término é pausado, abandonado ou retomado */
export function PerguntaSeTerminou() {
  const duvida = useDuvidaDeTermino((s) => s.duvida);
  if (!duvida) return null;

  const data = new Date(duvida.lidoEm);
  const quando = duvida.lidoSoAno
    ? String(data.getFullYear())
    : data.toLocaleDateString("pt-BR", duvida.lidoSoMes ? { month: "long", year: "numeric" } : { day: "numeric", month: "long", year: "numeric" });

  const fechar = () => useDuvidaDeTermino.setState({ duvida: null });
  const responder = (terminou: boolean) => {
    const livro = usePerfil.getState().livros.find((l) => l.id === duvida.id);
    const mudanca = livro && respostaDoTermino(livro, duvida, terminou);
    if (livro && mudanca) usePerfil.getState().editarLivro(livro, mudanca);
    fechar();
  };

  return (
    <Janela titulo="você chegou a terminar essa leitura?" onFechar={fechar}>
      <p className="text-[14px] text-tinta-suave">
        “{duvida.titulo}” tem uma conclusão registrada em {quando}.
      </p>
      <div className="mt-5 flex flex-col gap-2">
        <button type="button" autoFocus onClick={() => responder(true)} className="min-h-11 rounded-full bg-bordo px-5 text-[14px] font-semibold text-creme">
          sim, terminei
        </button>
        <button type="button" onClick={() => responder(false)} className="min-h-11 rounded-full px-4 text-[13px] font-semibold text-bordo">
          não terminei, apagar essa data
        </button>
      </div>
    </Janela>
  );
}
