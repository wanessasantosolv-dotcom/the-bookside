import type { ReactNode } from "react";

/** Símbolo original recolorido pelo tema, inclusive no modo escuro. */
export function MarcaEstado({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`inline-block size-10 flex-none bg-current text-bordo [mask-image:url('/brand/simbolo-bordo.png')] [mask-size:contain] [mask-position:center] [mask-repeat:no-repeat] ${className}`} />;
}

export function PontosEstado() {
  return <span aria-hidden className="inline-flex items-center gap-1.5 text-bordo">
    {[0, 1, 2].map((i) => <span key={i} className="size-1.5 rounded-full bg-current motion-safe:animate-pulse" style={{ animationDelay: `${i * 180}ms`, opacity: .55 + i * .2 }} />)}
  </span>;
}

export function Carregamento({ texto = "carregando…", className = "", tela = false }: { texto?: string; className?: string; tela?: boolean }) {
  return <div role="status" aria-live="polite" className={`flex items-center justify-center text-center text-cinza ${tela ? "min-h-dvh flex-col gap-4 bg-creme px-6 pt-[max(24px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]" : "min-h-14 gap-3 py-3"} ${className}`}>
    {tela ? <MarcaEstado className="!size-12" /> : null}
    <span className={tela ? "font-revista text-[21px] text-ameixa" : "text-[13px]"}>{texto}</span>
    <PontosEstado />
  </div>;
}

export function CartaoEstado({ titulo, texto, children, className = "", alerta = false }: { titulo: string; texto?: string; children?: ReactNode; className?: string; alerta?: boolean }) {
  return <div role={alerta ? "alert" : undefined} className={`rounded-[18px] border border-linha bg-creme-quente p-5 text-center ${className}`}>
    <MarcaEstado className="!size-7" />
    <p className="mt-2 font-revista text-[20px] leading-tight text-ameixa">{titulo}</p>
    {texto ? <p className="mx-auto mt-2 max-w-[40ch] text-[13px] leading-relaxed text-cinza">{texto}</p> : null}
    {children ? <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div> : null}
  </div>;
}
