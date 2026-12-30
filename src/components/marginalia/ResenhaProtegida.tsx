"use client";

import { useState, type ReactNode } from "react";
import { Cadeado } from "@/components/leituras/ConversaLeitura";
import { avisarSpoiler, useProtecao } from "@/lib/spoilers";

/**
 * O texto de uma resenha, em qualquer tela. Coberto para quem ainda não terminou o livro quando a
 * pessoa marcou spoiler, quando um leitor avisou ou quando o texto parece contar a história.
 * Com `avisar`, quem lê pode dizer que faltou a marca.
 */
export function ResenhaProtegida({ autor, livro, marcada, texto, avisar = false, className = "", rodape, children }: { autor?: string | null; livro: { id: string; titulo: string }; marcada?: boolean; texto?: string | null; avisar?: boolean; className?: string; /** curtir e comentar: o aviso de spoiler fica na mesma linha */ rodape?: ReactNode; children: ReactNode }) {
  const { coberta, motivo, minha, avisada } = useProtecao({ autor, livro, marcada, texto });
  const [aberta, setAberta] = useState(false);
  const [estado, setEstado] = useState<"" | "enviando" | "feito" | "erro">("");
  if (coberta && !aberta) return (<>
    <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setAberta(true); }} className={`mt-2 flex min-h-12 w-full items-center gap-3 rounded-2xl bg-rosa-fundo/60 px-4 py-2 text-left text-[13px] text-ameixa ${className}`}>
      <Cadeado className="size-4 flex-none text-bordo" />
      <span className="min-w-0 flex-1"><b className="font-semibold">{motivo}</b><span className="block text-cinza">você ainda não terminou este livro</span></span>
      <span className="flex-none font-semibold text-bordo">ler</span>
    </button>
    {rodape ? <div className="-mb-2 flex items-center gap-4 text-cinza">{rodape}</div> : null}
  </>);
  async function enviar() {
    if (!autor || estado === "enviando") return;
    setEstado("enviando");
    // quem avisou já leu: para essa pessoa o texto continua aberto
    setAberta(true);
    try { await avisarSpoiler(autor, livro.id, true); setEstado("feito"); } catch { setEstado("erro"); }
  }
  const margem = rodape ? "" : "mt-1 ";
  const aviso = avisar && autor && !minha && !marcada ? (
    estado === "feito" || avisada ? <p role="status" className={`${margem}text-[13px] text-cinza`}>avisado: agora ela aparece coberta para quem não leu.</p>
      : <button type="button" onClick={enviar} disabled={estado === "enviando"} className={`${margem}min-h-11 text-[13px] font-semibold text-cinza hover:text-bordo`}>{estado === "erro" ? "não deu para avisar. tentar de novo" : "tem spoiler? avisar"}</button>
  ) : null;
  return (
    <>
      {children}
      {minha && !marcada && (avisada || motivo) ? <p className="mt-1 text-[13px] text-cinza">{avisada ? "um leitor avisou que sua resenha tem spoiler." : "sua resenha parece ter spoiler."} para quem ainda não leu, ela aparece coberta.</p> : null}
      {rodape ? <div className="-mb-2 flex items-center gap-4 text-cinza">{rodape}<span className="ml-auto text-right">{aviso}</span></div> : aviso}
    </>
  );
}

/** o mesmo cuidado num resumo dentro de uma linha que já é link: avisa, e o texto fica para a página do livro */
export function ResumoProtegido({ autor, livro, marcada, texto, className = "", children }: { autor?: string | null; livro: { id: string; titulo: string }; marcada?: boolean; texto?: string | null; className?: string; children: ReactNode }) {
  const { coberta, motivo } = useProtecao({ autor, livro, marcada, texto });
  if (!coberta) return children;
  return <span className={`mt-1 flex items-center gap-2 text-[13px] text-cinza ${className}`}><Cadeado className="size-4 flex-none text-bordo" />a resenha {motivo === "um leitor avisou que tem spoiler" ? "tem spoiler" : motivo}</span>;
}
