"use client";

import { useEffect, useRef, useState } from "react";
import { fotografarPng } from "@/lib/fotografar";

/**
 * A imagem de uma arte, feita antes do toque: o iPhone só abre o compartilhar se a resposta for imediata.
 * `chave` muda quando a arte muda; com `impedido`, nada é gerado.
 */
export function useImagem({ chave: base, nome, impedido, nitidez = 3 }: { chave: string; nome: string; impedido: boolean; nitidez?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pronta, setPronta] = useState<{ chave: string; arquivo: File; url: string } | null>(null);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [aviso, setAviso] = useState({ chave: "", texto: "" });
  const chave = `${base}|${tentativa}`;
  useEffect(() => {
    if (impedido) return;
    let vivo = true;
    let url = "";
    const t = setTimeout(async () => {
      try {
        await document.fonts.ready;
        if (!ref.current || !vivo) return;
        const png = await fotografarPng(ref.current, { pixelRatio: nitidez, includeQueryParams: true });
        const blob = await (await fetch(png)).blob();
        if (!vivo) return;
        url = URL.createObjectURL(blob);
        setPronta({ chave, url, arquivo: new File([blob], `bookside-${nome}.png`, { type: "image/png" }) });
      } catch {
        if (vivo) setErro(chave);
      }
    }, 600);
    return () => { vivo = false; clearTimeout(t); if (url) URL.revokeObjectURL(url); };
  }, [chave, nome, impedido, nitidez]);

  const imagem = !impedido && pronta?.chave === chave ? pronta : null;
  const avisar = (texto: string) => setAviso({ chave, texto });
  return {
    ref,
    imagem,
    falhou: erro === chave,
    tentar: () => setTentativa((n) => n + 1),
    aviso: aviso.chave === chave ? aviso.texto : "",
    podeCompartilhar: !!imagem && !!navigator.canShare?.({ files: [imagem.arquivo] }),
    async compartilhar() {
      if (!imagem) return;
      try { await navigator.share({ files: [imagem.arquivo] }); } catch (e) {
        if ((e as Error).name !== "AbortError") avisar("não deu para abrir o compartilhar. salve a imagem e poste por lá.");
      }
    },
    async copiar(adesivo: boolean) {
      if (!imagem) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": imagem.arquivo })]);
        avisar(adesivo ? "copiado! no story, toque em Aa e cole." : "imagem copiada.");
      } catch { avisar("não deu para copiar. salve a imagem e adicione por lá."); }
    },
  };
}
export type Imagem = ReturnType<typeof useImagem>;
