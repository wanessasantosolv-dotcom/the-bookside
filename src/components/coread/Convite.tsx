"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import type { PessoaResumo } from "@/lib/social";
import { nomeDe } from "@/lib/social";
import { CapaAuto } from "@/components/CapaAuto";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { PainelContextual } from "@/components/PainelContextual";
import { ALTURA, Painel } from "@/components/compartilhar/Painel";
import { dataLonga, type Coread } from "./calculos";
import { tituloLimpo } from "@/lib/titulo-limpo";

export const linkDoConvite = (l: Pick<Coread, "codigo">) =>
  typeof window !== "undefined" && l.codigo ? `${window.location.origin}/co-read?codigo=${l.codigo}` : "";

/** compartilha (ou copia) o convite — só livro, período e código; nada de dados de terceiros */
export function useCompartilharConvite(l: Coread) {
  const [aberto, setAberto] = useState(false);
  const fechar = useCallback(() => setAberto(false), []);
  const [copiado, setCopiado] = useState<"" | "link" | "convite">("");
  const link = linkDoConvite(l);
  const texto = `vamos ler "${tituloLimpo(l.livro.titulo)}" no the bookside? código: ${l.codigo}`;
  const marcar = (q: "link" | "convite") => {
    setCopiado(q);
    setTimeout(() => setCopiado(""), 2000);
  };
  async function mandarLink() {
      try {
        if (navigator.share) await navigator.share({ title: `ler junto · ${tituloLimpo(l.livro.titulo)}`, text: texto, url: link });
        else {
          await navigator.clipboard.writeText(`${texto}\n${link}`);
          marcar("convite");
        }
      } catch {
        /* cancelou */
      }
    }
  async function copiarLink() {
      try {
        await navigator.clipboard.writeText(link);
        marcar("link");
      } catch {
        /* sem permissão */
      }
    }
  return { copiado, compartilhar: () => setAberto(true), copiarLink, painel: aberto ? <ConviteVisual l={l} fechar={fechar} mandarLink={mandarLink} copiarLink={copiarLink} copiado={copiado} /> : null };
}

/**
 * O convite como um cartão-postal: selo com a capa, "wanna co-read?", quem chamou
 * e o período combinado. As ações ficam fora do cartão.
 */
export function CartaoConvite({
  l,
  deQuem,
  children,
  compacto = false,
}: {
  l: Coread;
  deQuem?: PessoaResumo | null;
  children?: React.ReactNode;
  compacto?: boolean;
}) {
  
  const periodo = l.prazo ? `${l.inicio ? `de ${dataLonga(l.inicio)} ` : ""}até ${dataLonga(l.prazo)}` : "no ritmo de cada um";
  return (
    <article className="relative">
      <div className="relative overflow-hidden rounded-[22px] bg-manteiga p-4 text-[#75132c] sm:p-5">
        <div className="absolute -top-5 -right-6 opacity-15"><Estrela className="size-32" cor="#75132c" /></div>
        <div className="relative flex items-center justify-between gap-4"><div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-wider uppercase">the bookside · ler juntos</p><p className="mt-2 font-revista text-[24px] leading-tight italic">vem ler com a gente?</p><p className="mt-2 text-[16px] font-semibold leading-tight">{tituloLimpo(l.livro.titulo)}</p><p className="mt-1 text-[12px] opacity-80">{l.livro.autor}</p><p className="mt-3 text-[12px]">{periodo}</p>{deQuem ? <p className="mt-1 text-[12px]">convite de {nomeDe(deQuem)}</p> : null}{l.nome ? <p className="mt-1 text-[12px] italic">{l.nome}</p> : null}
        </div><CapaAuto livro={l.livro} className={`${compacto ? "w-[72px]" : "w-[92px]"} flex-none rounded-[5px] -rotate-3`} /></div>
        {l.codigo ? <div className="relative mt-4 flex items-center justify-between border-t border-dashed border-[#75132c]/35 pt-3 text-[12px]"><span>código da leitura</span><strong className="font-mono tracking-[.15em]">{l.codigo}</strong></div> : null}
      </div>
      {children ? <div className="mt-3 flex flex-wrap items-center gap-2">{children}</div> : null}
    </article>
  );
}

function ConviteVisual({ l, fechar, mandarLink, copiarLink, copiado }: { l: Coread; fechar: () => void; mandarLink: () => Promise<void>; copiarLink: () => Promise<void>; copiado: string }) {
  return <PainelContextual titulo="convite de leitura" aoFechar={fechar}>
    <Painel nome="convite-leitura" versao={`${l.id}|${l.codigo}|${l.livro.capa}`} corInicial="amarelo" mostrarCores={false} escala={0.9} arte={({ ref, pal, formato }) => (
      <div ref={ref} style={{ width: 360, height: ALTURA[formato], background: pal.fundo, color: pal.texto, padding: 24, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 12 }}>
        <div style={{ width: "100%", borderRadius: "140px 140px 14px 14px", background: pal.acento, color: pal.fundo, padding: formato === "story" ? "24px 18px" : "12px 18px", textAlign: "center" }}>
          <div style={{ margin: "0 auto 12px", width: 20, height: 20, background: pal.fundo, borderRadius: "50%" }} />
          <div style={{ fontSize: 13 }}>tem um lugar pra você</div><div className="font-revista" style={{ fontSize: formato === "story" ? 32 : 25, fontStyle: "italic", lineHeight: 1.15 }}>vamos ler juntos?</div>
          <div style={{ width: formato === "story" ? 100 : 64, margin: "14px auto 8px", transform: "rotate(-3deg)" }}><CapaAuto livro={l.livro} className="w-full rounded-[4px]" /></div>
          <div className="font-revista" style={{ fontSize: 20, lineHeight: 1.15, overflowWrap: "anywhere" }}>{tituloLimpo(l.livro.titulo)}</div><div style={{ fontSize: 12, marginTop: 4 }}>{l.livro.autor}</div>
          <div style={{ fontSize: 12, marginTop: 10 }}>{l.prazo ? `até ${dataLonga(l.prazo)}` : "ritmo livre"}</div>
          <div style={{ borderTop: `1px dashed ${pal.fundo}`, paddingTop: 9, marginTop: 12 }}><div style={{ fontSize: 11 }}>código da leitura</div><strong style={{ fontFamily: "monospace", letterSpacing: ".19em", fontSize: 22 }}>{l.codigo}</strong></div>
        </div><div className="font-revista" style={{ fontSize: 20, fontStyle: "italic", color: pal.acento }}>the bookside</div>
      </div>
    )}><div className="flex flex-wrap gap-2"><button type="button" className={botaoPrincipal} onClick={mandarLink}>{copiado === "convite" ? "Convite copiado" : "Compartilhar link"}</button><button type="button" className={botaoSecundario} onClick={copiarLink}>{copiado === "link" ? "Link copiado" : "Copiar link"}</button></div></Painel>
  </PainelContextual>;
}
export const botaoPrincipal =
  "inline-flex h-10 items-center rounded-[6px] bg-bordo px-4 font-texto text-[13px] font-semibold text-creme hover:bg-bordo-suave disabled:opacity-45";
export const botaoSecundario =
  "inline-flex h-10 items-center rounded-[6px] border border-bordo/35 px-3.5 font-texto text-[13px] font-medium text-bordo hover:border-bordo disabled:opacity-45";
export const botaoTexto = "inline-flex min-h-11 items-center px-1 text-[13px] font-semibold text-cinza underline-offset-4 hover:text-bordo hover:underline";

export function LinkDetalhes({ id }: { id: string }) {
  return (
    <Link href={`/co-read/${id}`} className={botaoTexto}>
      ver detalhes
    </Link>
  );
}
