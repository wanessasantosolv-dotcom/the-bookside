import type { ReactNode } from "react";

/** Símbolo original recolorido pelo tema, inclusive no modo escuro. */
export function MarcaEstado({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`inline-block size-10 flex-none bg-current text-bordo [mask-image:url('/brand/simbolo-bordo.png')] [mask-size:contain] [mask-position:center] [mask-repeat:no-repeat] ${className}`} />;
}

/** A estrela de sete pontas girando: buscas e esperas pequenas. */
export function EstrelaEstado({ className = "size-[18px] text-bordo" }: { className?: string }) {
  return <svg aria-hidden viewBox="-25 -25 50 50" className={`estrela-espera flex-none ${className}`}>
    <path fill="currentColor" d="M0-24 4.6-11.1 17-17 11.1-4.6 24 0 11.1 4.6 17 17 4.6 11.1 0 24-4.6 11.1-17 17-11.1 4.6-24 0-11.1-4.6-17-17-4.6-11.1Z" />
  </svg>;
}

const LIVROS: [number, number, string][] = [
  [11, 40, "#d9839a"], [8, 52, "#52664e"], [13, 45, "#8297d1"], [9, 56, "#75132c"], [11, 38, "#e9b84a"], [8, 48, "#a96c47"],
];

/** Estante pequena com os livros pulando um a um: as entradas do app. */
export function Estantezinha({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`flex h-[72px] items-end gap-[3px] rounded-[2px] border-b-[5px] border-[#b98562] px-2 ${className}`}>
    {LIVROS.map(([w, h, c], i) => <span key={i} className="livro-pula block rounded-t-[2px]" style={{ width: w, height: h, background: c, animationDelay: `${i * 0.12}s` }} />)}
  </span>;
}

export type FormaTela = "lista" | "livro" | "estante" | "perfil" | "inicio" | "ficha" | "conversa";

function Bloco({ className = "" }: { className?: string }) {
  return <span className={`block animate-pulse rounded-[8px] bg-linha/70 ${className}`} />;
}

/** O contorno da tela que está abrindo, para nada pular quando o conteúdo chega. */
function Contorno({ forma }: { forma: FormaTela }) {
  const linhas = (n: number, alto = "h-16") => Array.from({ length: n }, (_, i) => <Bloco key={i} className={`${alto} !rounded-[14px]`} />);
  const capaETexto = <div className="flex gap-4">
    <Bloco className="h-[140px] w-[94px] flex-none" />
    <div className="flex flex-1 flex-col gap-3 pt-2"><Bloco className="h-4" /><Bloco className="h-3 w-2/3" /><Bloco className="h-3 w-1/2" /><Bloco className="mt-3 h-10 w-4/5 !rounded-full" /></div>
  </div>;
  return <div aria-hidden className="flex flex-col gap-4">
    <Bloco className="h-6 w-1/2" />
    {forma === "livro" ? <>{capaETexto}{linhas(3)}</> : null}
    {forma === "inicio" ? <><Bloco className="h-[150px] !rounded-[18px]" />{capaETexto}{linhas(2)}</> : null}
    {forma === "estante" ? <div className="grid grid-cols-3 gap-3">{Array.from({ length: 9 }, (_, i) => <Bloco key={i} className="aspect-[2/3] w-full" />)}</div> : null}
    {forma === "perfil" ? <>
      <Bloco className="mx-auto size-24 !rounded-full" /><Bloco className="mx-auto h-4 w-1/3" />
      <div className="grid grid-cols-3 gap-3">{[0, 1, 2].map((i) => <Bloco key={i} className="h-14 !rounded-[14px]" />)}</div>{linhas(2, "h-24")}
    </> : null}
    {forma === "ficha" ? <>{[0, 1, 2].map((i) => <div key={i} className="flex flex-col gap-2"><Bloco className="h-3 w-1/4" /><Bloco className="h-12 !rounded-[14px]" /></div>)}<Bloco className="h-28 !rounded-[14px]" /></> : null}
    {forma === "conversa" ? [0, 1, 2].map((i) => <div key={i} className="flex gap-3"><Bloco className="size-10 flex-none !rounded-full" /><div className="flex flex-1 flex-col gap-2"><Bloco className="h-3 w-1/3" /><Bloco className="h-16 !rounded-[14px]" /></div></div>) : null}
    {forma === "lista" ? linhas(5, "h-20") : null}
  </div>;
}

export function Carregamento({ texto = "carregando…", className = "", tela = false, painel = false, herdarCor = false, sub, forma = "lista" }: { texto?: string; className?: string; tela?: boolean; painel?: boolean; herdarCor?: boolean; sub?: string; forma?: FormaTela }) {
  if (tela) return <div role="status" aria-live="polite" className={`flex min-h-dvh flex-col items-center justify-center gap-5 bg-creme px-6 pt-[max(24px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))] text-center ${className}`}>
    <Estantezinha />
    <span className="font-accent text-[19px] text-ameixa italic">{texto}</span>
    {sub ? <span className="max-w-[32ch] text-[13px] text-cinza">{sub}</span> : null}
  </div>;
  if (painel) return <div role="status" aria-live="polite" className={`mx-auto min-h-[40dvh] w-full max-w-[430px] self-stretch px-5 pt-6 pb-8 ${className}`}>
    <span className="sr-only">{texto}</span>
    <Contorno forma={forma} />
    {sub ? <p className="mt-4 text-center text-[13px] text-cinza">{sub}</p> : null}
  </div>;
  return <div role="status" aria-live="polite" className={`flex min-h-14 flex-wrap items-center justify-center gap-x-2.5 gap-y-1 py-3 text-center ${herdarCor ? "" : "text-cinza"} ${className}`}>
    <EstrelaEstado className={`size-[18px] ${herdarCor ? "text-current" : "text-bordo"}`} />
    <span className="text-[13px]">{texto}</span>
    {sub ? <span className="w-full text-[13px]">{sub}</span> : null}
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
