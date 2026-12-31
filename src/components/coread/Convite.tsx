"use client";

import Link from "next/link";
import { useCallback, useState, type RefObject } from "react";
import type { PessoaResumo } from "@/lib/social";
import { nomeDe, useMeuId } from "@/lib/social";
import { CapaAuto } from "@/components/CapaAuto";
import { PainelContextual } from "@/components/PainelContextual";
import { olharDe } from "@/components/compartilhar/Modelos";
import { ALTURA, Painel, type Formato } from "@/components/compartilhar/Painel";
import type { Modo } from "@/components/compartilhar/paletas";
import { Avatar } from "@/components/social/Pessoas";
import { useCores } from "@/lib/corDaCapa";
import { useModoEscuro } from "@/lib/modo-escuro";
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

const periodoDe = (l: Coread) => (l.prazo ? `${l.inicio ? `de ${dataLonga(l.inicio)} ` : ""}até ${dataLonga(l.prazo)}` : "cada um no seu ritmo");

/** o convite nas cores da capa: o livro, o período, quem chamou e o código; as ações ficam fora do cartão */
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
  const escuro = useModoEscuro();
  const olhar = olharDe({ tipo: "capa" }, escuro ? "escuro" : "claro", useCores(l.livro.capa));
  return (
    <article>
      <div className="rounded-[28px] p-5" style={{ background: olhar.css, color: olhar.texto }}>
        <div className="flex items-center gap-4">
          <CapaAuto livro={l.livro} className={`${compacto ? "w-[76px]" : "w-[96px]"} flex-none -rotate-3 !rounded-lg shadow-[0_16px_24px_-14px_rgba(30,5,10,.6)]`} />
          <div className="min-w-0 flex-1">
            <p className="font-accent text-[24px] leading-tight italic">{deQuem ? "vem ler comigo?" : "vem ler com a gente?"}</p>
            <p className="mt-2 line-clamp-2 text-[16px] leading-tight font-semibold">{tituloLimpo(l.livro.titulo)}</p>
            <p className="mt-1.5 text-[13px]">{periodoDe(l)}</p>
            {deQuem ? <p className="mt-0.5 text-[13px]">convite de {nomeDe(deQuem)}</p> : null}
            {l.nome ? <p className="mt-0.5 text-[13px]">{l.nome}</p> : null}
          </div>
        </div>
        {l.codigo && !deQuem ? <p className="mt-4 flex items-center justify-between rounded-full px-5 py-2.5 text-[13px]" style={{ background: olhar.escura ? "rgba(255,255,255,.12)" : "rgba(255,253,248,.65)" }}>código<strong className="text-[16px] font-semibold tracking-[.14em]">{l.codigo}</strong></p> : null}
      </div>
      {children ? <div className="mt-3 flex flex-wrap items-center gap-2">{children}</div> : null}
    </article>
  );
}

const ACENTO = "var(--font-accent), Georgia, serif";
/** a imagem para mandar no story ou na conversa: o livro, o período e o código */
function ArteDoConvite({ l, eu, cores, modo, formato, alvo }: { l: Coread; eu?: PessoaResumo | null; cores: string | null; modo: Modo; formato: Formato; alvo: RefObject<HTMLDivElement | null> }) {
  const o = olharDe({ tipo: "capa" }, modo, cores);
  const story = formato === "story";
  const roda = story ? 44 : 34;
  return (
    <div ref={alvo} style={{ width: 360, height: ALTURA[formato], background: o.css, color: o.texto, padding: story ? "30px 28px" : "18px 24px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <div style={{ fontSize: story ? 15 : 13, fontWeight: 500 }}>tem um lugar guardado para você</div>
      <div style={{ fontFamily: ACENTO, fontStyle: "italic", fontSize: story ? 44 : 32, lineHeight: 1.05, marginTop: 6 }}>vem ler comigo?</div>
      <div style={{ position: "relative", width: story ? 150 : 96, margin: story ? "26px 0 34px" : "14px 0 22px" }}>
        <div style={{ transform: "rotate(-3deg)", borderRadius: 10, boxShadow: "0 26px 38px -20px rgba(20,8,12,.65)" }}><CapaAuto livro={l.livro} className="w-full !rounded-[10px]" /></div>
        <div style={{ position: "absolute", right: -roda * 0.7, bottom: -roda * 0.3, display: "flex" }}>
          {eu ? <Avatar pessoa={eu} tamanho={roda} /> : null}
          <div style={{ width: roda, height: roda, marginLeft: eu ? -10 : 0, borderRadius: "50%", background: "#fffdf8", border: "2px dashed rgba(60,20,30,.4)", color: "#75132c", display: "grid", placeItems: "center" }}><svg width={roda * 0.42} height={roda * 0.42} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg></div>
        </div>
      </div>
      <div style={{ fontSize: story ? 21 : 17, fontWeight: 600, letterSpacing: "-.02em", lineHeight: 1.15, overflowWrap: "anywhere" }}>{tituloLimpo(l.livro.titulo)}</div>
      <div style={{ fontSize: 13, marginTop: 5 }}>{periodoDe(l)}</div>
      {l.codigo ? <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: story ? 20 : 12, padding: story ? "11px 22px" : "8px 18px", borderRadius: 99, fontSize: 13, background: o.escura ? "rgba(255,255,255,.12)" : "rgba(255,253,248,.65)" }}>código <strong style={{ letterSpacing: ".14em", fontSize: 17, fontWeight: 600 }}>{l.codigo}</strong></div> : null}
      <div style={{ fontFamily: ACENTO, fontStyle: "italic", fontSize: 17, marginTop: story ? 26 : 12, color: o.acento }}>the bookside</div>
    </div>
  );
}

function ConviteVisual({ l, fechar, mandarLink, copiarLink, copiado }: { l: Coread; fechar: () => void; mandarLink: () => Promise<void>; copiarLink: () => Promise<void>; copiado: string }) {
  const cores = useCores(l.livro.capa);
  const id = useMeuId();
  const eu = l.pessoas.find((p) => p.usuario_id === id)?.pessoa;
  const inicial: Modo = useModoEscuro() ? "escuro" : "claro";
  return <PainelContextual titulo="chamar para ler junto" aoFechar={fechar}>
    <Painel nome="convite-leitura" versao={`${l.id}|${l.codigo}|${l.livro.capa}|${cores}|${eu?.id ?? ""}`} corInicial="amarelo" modoInicial={inicial} mostrarCores={false} escala={0.9} arte={({ ref, formato, modo }) => <ArteDoConvite l={l} eu={eu} cores={cores} modo={modo ?? inicial} formato={formato} alvo={ref} />}>
      <div className="flex flex-wrap gap-2"><button type="button" className={botaoPrincipal} onClick={mandarLink}>{copiado === "convite" ? "convite copiado" : "mandar o link"}</button><button type="button" className={botaoSecundario} onClick={copiarLink}>{copiado === "link" ? "link copiado" : "copiar link"}</button></div>
    </Painel>
  </PainelContextual>;
}
export const botaoPrincipal =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-bordo px-5 text-[14px] font-semibold text-creme disabled:opacity-45";
export const botaoSecundario =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-papel px-5 text-[14px] font-semibold text-texto-post disabled:opacity-45";
export const botaoTexto = "inline-flex min-h-11 items-center px-1 text-[13px] font-semibold text-cinza underline-offset-4 hover:text-bordo hover:underline";

export function LinkDetalhes({ id }: { id: string }) {
  return (
    <Link href={`/co-read/${id}`} className={botaoTexto}>
      ver detalhes
    </Link>
  );
}
