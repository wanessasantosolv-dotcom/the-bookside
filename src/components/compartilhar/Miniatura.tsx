import type { ReactNode } from "react";

export const XADREZ = "repeating-conic-gradient(#d9d3c9 0 25%, #ebe6dd 0 50%) 0 0 / 18px 18px";

export const XADREZ_ESCURO = "repeating-conic-gradient(#2c2427 0 25%, #3a3135 0 50%) 0 0 / 18px 18px";

/** um modelo já preenchido, em tamanho pequeno */
export function Miniatura({ nome, on, largura, adesivo, vazado = adesivo, letraClara = false, aoEscolher, children }: { nome: string; on: boolean; largura: number; adesivo: boolean; /** sem fundo: o xadrez mostra que é transparente */ vazado?: boolean; /** letra clara sem fundo: o xadrez escurece para dar para ler */ letraClara?: boolean; aoEscolher: () => void; children: ReactNode }) {
  const e = largura / 359.4;
  return (
    <button type="button" aria-label={nome} aria-pressed={on} onClick={aoEscolher} className={`flex-none text-center font-semibold ${largura < 90 ? "text-[11px]" : "text-[13px]"} ${on ? "text-bordo" : "text-cinza"}`}>
      <span className={`relative mx-auto mb-2 block overflow-hidden border border-black/5 ${on ? "outline-[3px] outline-bordo outline-solid" : ""}`} style={{ width: largura, height: 640 * e, borderRadius: Math.max(12, largura * 0.17), background: vazado ? (letraClara ? XADREZ_ESCURO : XADREZ) : undefined }}>
        <span inert className={adesivo ? "absolute top-1/2 left-1/2 block w-max" : "absolute top-0 left-0 block"} style={adesivo ? { transform: `translate(-50%, -50%) scale(${e * 1.1})` } : { width: 360, transform: `scale(${e})`, transformOrigin: "top left" }}>
          {children}
        </span>
      </span>
      {nome}
    </button>
  );
}
