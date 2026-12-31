"use client";

import { useState } from "react";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { useClube } from "@/components/clube/Contexto";
import { PainelContextual } from "@/components/PainelContextual";
import { apagarLivroDoClube, trocarMinhaSugestao, type LivroDoClube } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

/**
 * O caminho para corrigir uma sugestão, em qualquer jeito de escolher do clube: quem sugeriu troca ou
 * tira a sua, e quem organiza pode tirar a de qualquer pessoa. Tirar devolve a vaga do mês.
 * Com a votação aberta ou a roleta já girada, a lista fica como está.
 */
export function MudarSugestao({ l, className = "" }: { l: LivroDoClube; className?: string }) {
  const { clube, eu, organizo, jeito, votacao, recarregar } = useClube();
  const [tela, setTela] = useState<"opcoes" | "trocar" | "tirar" | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const minha = !!eu && l.sugerido_por === eu;
  const girou = jeito === "sorteio" && !!(clube.metas as { sorteioAtual?: unknown } | null)?.sorteioAtual;
  if ((!minha && !organizo) || girou || (jeito === "votacao" && votacao.aberta)) return null;
  const titulo = tituloLimpo(l.livro.titulo);
  const fechar = () => { setTela(null); setErro(""); };
  async function tirar() {
    setOcupado(true);
    setErro("");
    try {
      await apagarLivroDoClube(l.id);
      fechar();
      recarregar();
    } catch {
      setErro("não deu para tirar agora. tente de novo.");
    } finally {
      setOcupado(false);
    }
  }
  return (
    <>
      <button type="button" aria-label={`${minha ? "trocar ou tirar" : "tirar"} ${titulo}`} onClick={() => setTela(minha ? "opcoes" : "tirar")} className={`min-h-11 text-[13px] font-semibold underline decoration-current/40 underline-offset-4 ${className}`}>{minha ? "trocar ou tirar" : "tirar"}</button>
      {tela === "trocar" ? (
        <PainelContextual titulo="trocar por outro livro" aoFechar={fechar}>
          <BuscarLivro emPainel rotulo="buscar por título ou autor" acao="trocar" aoFechar={fechar} aoEscolher={async (livro) => {
            try { await trocarMinhaSugestao(l.id, livro); }
            catch { throw new Error("não deu para trocar agora. tente de novo."); }
            fechar();
            recarregar();
          }} />
        </PainelContextual>
      ) : tela ? (
        <PainelContextual titulo={titulo} aoFechar={fechar}>
          <div className="mt-4 space-y-2 text-ameixa">
            {tela === "opcoes" ? (
              <>
                <button type="button" onClick={() => setTela("trocar")} className="min-h-12 w-full rounded-full bg-bordo text-[15px] font-semibold text-creme">trocar por outro livro</button>
                <button type="button" onClick={() => setTela("tirar")} className="min-h-12 w-full rounded-full bg-papel text-[15px] font-semibold">tirar das sugestões</button>
              </>
            ) : (
              <>
                <p className="mb-4 text-[15px]">{minha ? "tirar este livro das sugestões? depois você pode sugerir outro." : "tirar esta sugestão da lista do clube?"}</p>
                <button type="button" disabled={ocupado} onClick={() => void tirar()} className="min-h-12 w-full rounded-full bg-erro text-[15px] font-semibold text-creme disabled:opacity-60">{ocupado ? "tirando…" : "tirar"}</button>
                <button type="button" onClick={fechar} className="min-h-12 w-full text-[15px] font-semibold">cancelar</button>
              </>
            )}
            {erro ? <p role="alert" className="text-[13px] text-erro">{erro}</p> : null}
          </div>
        </PainelContextual>
      ) : null}
    </>
  );
}
