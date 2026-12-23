"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** abre a câmera, lê o código de barras do livro e devolve o ISBN */
export function LeitorDeCodigo({ aoLer }: { aoLer: (isbn: string) => void }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAberto(true)} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-dashed border-[#c7b8aa] text-[13.5px] font-semibold text-bordo">
        <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <path d="M3 8V6a2 2 0 0 1 2-2h2M17 4h2a2 2 0 0 1 2 2v2M21 16v2a2 2 0 0 1-2 2h-2M7 20H5a2 2 0 0 1-2-2v-2M7 8.5v7M10 8.5v7M13.5 8.5v7M17 8.5v7" />
        </svg>
        escanear o código de barras
      </button>
      {aberto ? <Camera fechar={() => setAberto(false)} aoLer={(c) => { setAberto(false); aoLer(c); }} /> : null}
    </>
  );
}

function Camera({ fechar, aoLer }: { fechar: () => void; aoLer: (isbn: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const entregar = useRef(aoLer);
  entregar.current = aoLer;
  const [erro, setErro] = useState("");
  const [outro, setOutro] = useState(false);

  useEffect(() => {
    let parar: (() => void) | undefined;
    let fechado = false;
    void (async () => {
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
        if (fechado || !video.current) return;
        const leitor = new BrowserMultiFormatReader(new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13]]]));
        const controles = await leitor.decodeFromConstraints({ video: { facingMode: "environment" } }, video.current, (r) => {
          const codigo = r?.getText();
          if (!codigo || fechado) return;
          // livro sempre começa com 978 ou 979; outros códigos são de preço ou de produto
          if (!/^97[89]\d{10}$/.test(codigo)) return setOutro(true);
          fechado = true;
          navigator.vibrate?.(20);
          parar?.();
          entregar.current(codigo);
        });
        parar = () => controles.stop();
        if (fechado) parar();
      } catch {
        setErro("não deu para abrir a câmera. libere o acesso nas configurações ou digite o ISBN na busca.");
      }
    })();
    return () => {
      fechado = true;
      parar?.();
    };
  }, []);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="escanear código de barras" className="fixed inset-0 z-[80] flex flex-col bg-[#14100f] text-[#fbf2e6]">
      <div className="flex items-center justify-between p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <b className="text-[17px]">escanear livro</b>
        <button type="button" onClick={fechar} className="min-h-11 px-3 font-semibold">fechar</button>
      </div>
      <div className="relative flex-1 overflow-hidden">
        <video ref={video} muted playsInline className="size-full object-cover" />
        <span aria-hidden className="absolute top-1/2 left-1/2 h-[130px] w-[78%] max-w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 border-[#FBDB91] shadow-[0_0_0_9999px_rgba(20,16,15,.45)]" />
      </div>
      <p role="status" className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-[14px]">
        {erro || (outro ? "esse não é o código do livro. procure o que começa com 978." : "aponte para o código de barras na contracapa.")}
      </p>
    </div>,
    document.body,
  );
}
