"use client";

import { useState } from "react";
import { PainelContextual } from "@/components/PainelContextual";
import { PerguntaTermino, dadosDoTermino, type Termino } from "@/components/PerguntaTermino";
import { livroNaEstante } from "@/lib/identidade-livro";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

type Livro = Pick<LivroSalvo, "id" | "titulo" | "autor" | "capa" | "paginas">;
type Escolha = "manter" | "pausado" | "abandonado" | "lido";

export function DestinoDaLeitura({ livro, acao, executar, aoFechar, aoConcluir }: {
  livro: Livro; acao: string; executar: () => Promise<void>; aoFechar: () => void; aoConcluir: () => void;
}) {
  const pessoal = usePerfil((s) => livroNaEstante(s.livros, livro));
  const [termino, setTermino] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  async function confirmar(escolha: Escolha, t?: Termino) {
    if (ocupado) return;
    setOcupado(true); setErro("");
    try {
      await executar();
      const perfil = usePerfil.getState(), atual = livroNaEstante(perfil.livros, livro);
      if (escolha === "manter") {
        if (atual?.status !== "lido" && atual?.status !== "lendo") perfil.editarLivro(livro, { status: "lendo", paginas: atual?.paginas ?? livro.paginas });
      } else if (escolha === "lido" && t) {
        perfil.editarLivro(livro, { status: "lido", ...dadosDoTermino(t), paginas: atual?.paginas ?? livro.paginas, paginaAtual: atual?.paginas ?? livro.paginas });
      } else if (escolha !== "lido") {
        perfil.editarLivro(livro, { status: escolha, ...((escolha === "pausado" || escolha === "abandonado") ? { paradoEm: new Date().toISOString() } : {}), ...(escolha === "abandonado" ? { reacao: "abandonei" as const } : {}) });
      }
      aoConcluir();
    } catch { setErro("Não foi possível concluir. Tente novamente."); setTermino(false); }
    finally { setOcupado(false); }
  }
  if (termino) return <PerguntaTermino titulo={tituloLimpo(livro.titulo)} autor={livro.autor} capa={livro.capa} anterior={pessoal} formatoInicial={pessoal?.formato} onCancelar={() => setTermino(false)} onConfirmar={(t) => void confirmar("lido", t)} />;
  const botao = "min-h-12 rounded-xl border border-linha bg-creme-quente px-4 text-left text-[14px] font-semibold text-ameixa disabled:opacity-50";
  return (
    <PainelContextual titulo={acao.charAt(0).toLowerCase() + acao.slice(1)} aoFechar={() => { if (!ocupado) aoFechar(); }}>
      <p className="mt-2 font-revista text-xl text-ameixa">{tituloLimpo(livro.titulo)}</p>
      <p className="mt-2 text-[14px] text-tinta-suave">como fica esse livro na sua biblioteca? seu progresso, anotações e participação nos outros grupos serão preservados.</p>
      <div className="mt-4 grid gap-2">
        <button type="button" disabled={ocupado} className={botao} onClick={() => void confirmar("manter")}>{pessoal?.status === "lido" ? "manter como lido" : "continuar lendo"}</button>
        {pessoal?.status !== "lido" ? <>
          <button type="button" disabled={ocupado} className={botao} onClick={() => setTermino(true)}>já terminei o livro</button>
          <button type="button" disabled={ocupado} className={botao} onClick={() => void confirmar("pausado")}>pausar minha leitura pessoal</button>
          <button type="button" disabled={ocupado} className={botao} onClick={() => void confirmar("abandonado")}>abandonar o livro</button>
        </> : null}
      </div>
      {erro ? <p role="alert" className="mt-2 text-sm text-bordo">{erro}</p> : null}
      <button type="button" disabled={ocupado} onClick={aoFechar} className="mt-3 min-h-11 w-full text-sm font-semibold text-bordo">cancelar</button>
    </PainelContextual>
  );
}
