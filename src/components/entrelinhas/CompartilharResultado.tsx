"use client";

import { useEffect, useState } from "react";
import { PainelContextual } from "@/components/PainelContextual";
import { arquivoDaCarta, compartilharArquivo, gerarPeca, salvarArquivo, type FormatoPeca } from "./compartilhar";
import type { CartaId, Forma } from "@/lib/entrelinhas";

const FORMATOS: [FormatoPeca, string][] = [["stories", "Story"], ["vertical", "Post"], ["quadrado", "Quadrado"]];

export function CompartilharResultado({ carta, forma, dupla, aoFechar }: { carta: CartaId; forma?: Forma | null; dupla: CartaId; aoFechar: () => void }) {
  const [formato, setFormato] = useState<FormatoPeca>("stories");
  const [pronta, setPronta] = useState<{ chave: string; url: string; arquivo: File } | null>(null);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [aviso, setAviso] = useState("");
  const chave = [carta, forma, dupla, formato, tentativa].join("|");
  const atual = pronta?.chave === chave ? pronta : null;

  useEffect(() => {
    let vivo = true;
    let url = "";
    gerarPeca(carta, formato, forma, dupla).then((blob) => {
      if (!vivo) return;
      const arquivo = arquivoDaCarta(blob, carta, formato);
      url = URL.createObjectURL(blob);
      setPronta({ chave, url, arquivo });
    }).catch(() => { if (vivo) setErro(chave); });
    return () => { vivo = false; if (url) URL.revokeObjectURL(url); };
  }, [carta, formato, forma, dupla, chave]);

  return <PainelContextual titulo="compartilhar carta" aoFechar={aoFechar}>
    <div role="group" aria-label="formato da imagem" className="mx-auto mt-3 flex w-fit rounded-full border border-linha p-1">
      {FORMATOS.map(([id, nome]) => <button type="button" key={id} aria-pressed={formato === id} onClick={() => { setFormato(id); setAviso(""); }} className={`min-h-10 rounded-full px-3 text-[13px] font-semibold ${formato === id ? "bg-bordo text-creme" : "text-cinza"}`}>{nome}</button>)}
    </div>
    <div className="my-4 grid min-h-[220px] place-items-center">
      {atual ? (
        // eslint-disable-next-line @next/next/no-img-element -- PNG gerado no aparelho
        <img src={atual.url} alt="Resumo da sua carta literária" className="max-h-[48dvh] max-w-full rounded-[8px] object-contain" />
      ) : erro === chave ? <div className="space-y-2 text-center text-[14px] text-cinza"><p>Não foi possível preparar a imagem.</p><button type="button" onClick={() => setTentativa((n) => n + 1)} className="min-h-11 font-semibold text-bordo">tentar de novo</button></div> : <p role="status" className="text-[14px] text-cinza">preparando imagem…</p>}
    </div>
    <div className="grid grid-cols-2 gap-2">
      <button type="button" disabled={!atual} className="min-h-11 rounded-full bg-bordo px-3 text-[14px] font-semibold text-creme disabled:opacity-50" onClick={() => {
        if (!atual) return;
        setAviso("");
        void compartilharArquivo(atual.arquivo, carta, forma).then((r) => { if (r === "baixado") setAviso("A imagem foi baixada."); }).catch(() => setAviso("Não foi possível compartilhar."));
      }}>compartilhar</button>
      <button type="button" disabled={!atual} className="min-h-11 rounded-full border border-linha px-3 text-[14px] font-semibold text-bordo disabled:opacity-50" onClick={() => { if (atual) { salvarArquivo(atual.arquivo); setAviso("Imagem pronta para salvar."); } }}>salvar imagem</button>
    </div>
    {aviso ? <p role="status" className="mt-2 text-center text-[13px] text-cinza">{aviso}</p> : null}
  </PainelContextual>;
}
