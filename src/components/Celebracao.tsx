"use client";

import { pontosDaEstrela } from "@/components/cadastro/Arte";
import { MascoteCelebracao } from "@/components/MascoteCelebracao";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
import { useCelebracao } from "@/lib/celebrar";

/** as estrelas autorais (as mesmas da marca), surgindo ao redor da capa */
function Estrela({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} style={style}>
      <polygon points={pontosDaEstrela(12, 12, 11)} fill="currentColor" />
    </svg>
  );
}

/**
 * A celebração global: um ritual curto quando uma leitura é concluída, em
 * qualquer tela. Sobreposição bordô com desfoque, capa em destaque, meta do
 * ano (só quando a leitura conta para ela), conquistas confirmadas e as ações
 * de registrar impressões e compartilhar. "amei" e "favorito" são só um
 * estouro breve, sem cartão.
 */
export function Celebracao() {
  const atual = useCelebracao((s) => s.atual);
  const fechar = useCelebracao((s) => s.fechar);
  const caixa = useRef<HTMLDivElement>(null);
  const pequeno = atual?.tipo === "amei" || atual?.tipo === "favorito";

  const breve = atual?.tipo === "inicio" || atual?.tipo === "progresso";

  useEffect(() => {
    if (!atual) return;
    if (pequeno || breve) {
      const t = setTimeout(fechar, breve ? 4500 : 1300);
      return () => clearTimeout(t);
    }
    // trava a rolagem do fundo e leva o foco para o cartão
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const foco = document.activeElement as HTMLElement | null;
    caixa.current?.querySelector<HTMLElement>("[data-foco]")?.focus();
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = antes;
      document.removeEventListener("keydown", tecla);
      foco?.focus?.();
    };
  }, [atual, fechar, pequeno, breve]);

  if (!atual || typeof document === "undefined") return null;

  if (pequeno)
    return createPortal(
      <div aria-live="polite" className="pointer-events-none fixed inset-0 z-[90] flex items-center justify-center">
        {Array.from({ length: 10 }, (_, i) => (
          <span key={`${atual.id}-${i}`} className="celebra-estouro absolute" style={{ color: i % 2 ? "#ECAABB" : "#692536", "--dx": `${Math.cos((i / 10) * Math.PI * 2) * 120}px`, "--dy": `${Math.sin((i / 10) * Math.PI * 2) * 120}px` } as React.CSSProperties}>
            <Estrela className="size-4" />
          </span>
        ))}
      </div>,
      document.body,
    );

  if (breve) return createPortal(
    <aside className="fixed inset-x-3 bottom-[max(92px,calc(env(safe-area-inset-bottom)+76px))] z-[90] mx-auto flex max-w-[400px] items-center gap-2 rounded-2xl border border-linha bg-creme-quente p-2.5 text-ameixa shadow-lg sm:inset-x-auto sm:right-5 sm:bottom-5 lg:bottom-28" key={atual.id}>
      <MascoteCelebracao momento={atual.tipo === "inicio" ? "inicio" : "progresso"} variante={atual.variante} compacto />
      <div className="min-w-0 flex-1" role="status">
        <p className="text-sm font-semibold text-bordo">{atual.chamada}</p>
        <p className="truncate text-xs">{atual.titulo}</p>
        <div className="flex items-center justify-between gap-1"><p className="text-xs text-cinza">{atual.texto}</p>{atual.percentual !== undefined && atual.tipo === "progresso" ? <span className="shrink-0 text-xs font-medium text-progresso">{Math.round(atual.percentual)}%</span> : null}</div>
        {atual.percentual !== undefined && atual.tipo === "progresso" ? <div role="progressbar" aria-label="Progresso da leitura" aria-valuenow={atual.percentual} className="mt-1 h-1.5 rounded-full bg-progresso-suave"><div className="celebra-avanco h-full rounded-full bg-progresso" style={{ width: `${atual.percentual}%`, "--de": String(Math.min(1, (atual.percentualAnterior ?? 0) / Math.max(1, atual.percentual))) } as React.CSSProperties} /></div> : null}
      </div>
      <button type="button" onClick={fechar} aria-label="Dispensar" className="grid size-11 shrink-0 place-items-center text-cinza">×</button>
    </aside>, document.body);

  const comLivro = !!atual.livroId && atual.tipo !== "lote";
  const meta = atual.meta;
  const pct = meta ? Math.min(100, Math.round((meta.lidos / meta.meta) * 100)) : 0;
  const faltam = meta ? Math.max(0, meta.meta - meta.lidos) : 0;

  return createPortal(
    <div className="celebra-fundo fixed inset-0 z-[90] flex items-center justify-center bg-[#38252C]/70 px-4 py-[max(16px,env(safe-area-inset-top))] backdrop-blur-[6px]" onClick={(e) => e.target === e.currentTarget && fechar()}>
      <div
        ref={caixa}
        role="dialog"
        aria-modal="true"
        aria-labelledby="celebra-titulo"
        className="celebra-cartao relative max-h-[calc(100dvh-32px)] w-full max-w-[400px] overflow-y-auto rounded-[10px] bg-creme-quente px-6 pt-6 pb-5 text-center text-ameixa shadow-[0_40px_80px_-30px_rgba(20,8,14,.7)]"
      >
        <button type="button" onClick={fechar} aria-label="Fechar" className="absolute top-2.5 right-2.5 grid size-10 place-items-center rounded-full text-cinza hover:bg-progresso-suave/60">
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <p className="text-[12px] font-semibold text-cinza">{atual.tipo === "lote" ? "Estante atualizada" : atual.tipo === "meta" ? "Parabéns" : atual.tipo === "desafio" ? "Seu desafio" : "Na sua estante"}</p>
        <h2 id="celebra-titulo" className="mt-1 font-revista text-[28px] leading-[1.1] text-bordo">
          {atual.chamada ?? "Leitura concluída"}
        </h2>

        <MascoteCelebracao key={atual.id} momento={atual.momento ?? (atual.tipo === "meta" ? "meta" : atual.tipo === "desafio" ? "desafio" : atual.tipo === "lote" ? "lote" : "livro")} variante={atual.variante} />
        {comLivro ? (
          <div className="relative mx-auto mt-1 w-[105px]">
            <Estrela className="celebra-brilho absolute -top-3 -left-6 size-5 text-[#ECAABB]" />
            <Estrela className="celebra-brilho absolute top-10 -right-7 size-4 text-[#8297D1]" style={{ animationDelay: ".25s" }} />
            <Estrela className="celebra-brilho absolute -bottom-2 -left-4 size-3 text-[#F1DFA0]" style={{ animationDelay: ".45s" }} />
            <span className="celebra-capa block -rotate-2">
              <CapaLivro titulo={atual.titulo} capa={atual.capa} cor={corDoLivro(atual.livroId ?? atual.titulo)} className="w-full shadow-[0_18px_30px_-14px_rgba(43,20,32,.55)] [&>span:last-child]:text-[11px]" />
            </span>
          </div>
        ) : (
          null
        )}

        <p className="mt-4 font-revista text-[20px] leading-tight text-ameixa">{atual.titulo}</p>
        {atual.autor ? <p className="mt-0.5 text-[13px] text-cinza">{atual.autor}</p> : null}
        {atual.texto ? <p className="mt-1 text-[12px] text-cinza">{atual.texto}</p> : null}

        {meta ? (
          <div className="mx-auto mt-5 max-w-[300px] border-t border-linha pt-4 text-left">
            <p className="text-[10px] font-semibold tracking-[.14em] text-cinza uppercase">
              seu {meta.lidos}º livro de {meta.ano}
            </p>
            <p className="mt-1 flex items-baseline gap-2">
              <span className="font-revista text-[30px] leading-none text-bordo tabular-nums">
                {meta.lidos} / {meta.meta}
              </span>
            </p>
            <span aria-hidden className="mt-2 block h-[5px] overflow-hidden rounded-full bg-progresso-suave">
              <span className="celebra-barra block h-full rounded-full bg-bordo" style={{ width: `${pct}%` }} />
            </span>
            <p className="mt-1.5 text-[12px] text-cinza">{faltam ? `Faltam ${faltam} ${faltam === 1 ? "história" : "histórias"} para sua meta.` : "Meta do ano alcançada."}</p>
          </div>
        ) : null}

        {atual.conquistas?.length ? (
          <ul className="mx-auto mt-4 max-w-[300px] space-y-2 text-left">
            {atual.conquistas.map((c) => (
              <li key={c.titulo} className="flex items-center gap-2.5 rounded-[6px] bg-papel px-3 py-2">
                <Estrela className="size-4 flex-none text-bordo" />
                <span className="text-[13px]">
                  <b className="font-semibold">{c.titulo}</b>
                  {c.detalhe ? <span className="text-cinza"> · {c.detalhe}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        ) : null}

        {comLivro ? (
          <div className="mt-6 flex flex-col gap-2">
            <Link
              href={`/livro/${atual.livroId}/avaliar`}
              onClick={fechar}
              data-foco
              className="flex min-h-12 items-center justify-center rounded-[6px] bg-bordo text-[14px] font-semibold text-creme-quente hover:bg-bordo-escuro"
            >
              Avaliar o livro
            </Link>
            <Link href={`/story?tipo=terminei&livro=${encodeURIComponent(atual.livroId!)}`} onClick={fechar} className="flex min-h-12 items-center justify-center rounded-[6px] border border-bordo/40 text-[14px] font-semibold text-bordo hover:border-bordo">
              Compartilhar leitura
            </Link>
          </div>
        ) : null}
        <button type="button" onClick={fechar} data-foco={comLivro ? undefined : true} className="mt-2 min-h-11 w-full text-[13px] font-semibold text-cinza hover:text-bordo">
          Continuar
        </button>
      </div>
    </div>,
    document.body,
  );
}
