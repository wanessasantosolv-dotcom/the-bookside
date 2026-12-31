"use client";

import Link from "next/link";
import { useState } from "react";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { useClube } from "@/components/clube/Contexto";
import { PainelContextual } from "@/components/PainelContextual";
import { apagarLivroDoClube, trocarMinhaSugestao, type Clube, type LivroDoClube } from "@/lib/clubes";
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
      <button type="button" aria-label={`${minha ? "trocar ou tirar" : "tirar"} ${titulo}`} onClick={() => setTela(minha ? "opcoes" : "tirar")} className={`grid size-11 flex-none place-items-center ${className}`}>
        <span className="grid size-8 place-items-center rounded-full bg-creme-quente text-ameixa shadow-[0_4px_10px_-4px_rgba(30,5,10,.45)]"><svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z M14.5 7.5l3 3" /></svg></span>
      </button>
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

const livrosPorMes = (n: number) => (n === 1 ? "1 livro" : `${n} livros`);
/** quando o banco não deixa sugerir: diz o porquê e o que fazer */
export const erroAoSugerir = (clube: Pick<Clube, "limite_sugestoes">, organizo: boolean) =>
  clube.limite_sugestoes
    ? `neste clube, cada pessoa sugere ${livrosPorMes(clube.limite_sugestoes)} por mês, e você já usou os seus. toque no lápis da sua sugestão para trocar${organizo ? ", ou aumente o limite em ajustes do clube, ideias por mês." : ". quem organiza pode aumentar esse limite nos ajustes do clube."}`
    : "não deu para sugerir agora. tente de novo.";

/** por que não dá para sugerir mais neste mês, e onde se muda isso */
export function LimiteDeSugestoes({ className = "" }: { className?: string }) {
  const { clube, organizo } = useClube();
  const n = clube.limite_sugestoes;
  if (!n) return null;
  return (
    <div className={`text-left text-[14px] leading-snug ${className}`}>
      <p className="font-semibold">você já usou {n === 1 ? "a sua sugestão" : `as suas ${n} sugestões`} deste mês</p>
      <p className="mt-1">neste clube, cada pessoa sugere {livrosPorMes(n)} por mês. errou o livro? toque no lápis dele para trocar ou tirar.</p>
      {organizo
        ? <Link href={`/clubes/${clube.id}/ajustes#sugestoes-mensais`} className="mt-2 inline-flex min-h-11 items-center rounded-full bg-creme-quente px-5 text-[14px] font-semibold text-ameixa">aumentar o limite</Link>
        : <p className="mt-1">para sugerir mais, peça a quem organiza. o limite fica em ajustes do clube, ideias por mês.</p>}
    </div>
  );
}
