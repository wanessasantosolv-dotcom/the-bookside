"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useModoEscuro } from "@/components/Aparencia";
import { Painel, type Slide } from "@/components/compartilhar/Painel";
import { paletaDe } from "@/components/compartilhar/paletas";
import { ArteTela, Miolo } from "./ArteTela";
import { ArteCelestial, paletaCelestial } from "./Celestial";
import type { Tela } from "./telas";

/*
 * A retrospectiva aberta: um assunto por tela, que passa com um toque, com as
 * setas ou arrastando. Serve para o mês e para o ano.
 */
export function Historia({ telas, periodo, nome, edicao, vazio, fechar = "/journal", aoFechar, celestial = false }: { telas: Tela[]; periodo: string; nome: string; edicao?: string; vazio: string; fechar?: string; aoFechar?: () => void; celestial?: boolean }) {
  const escuro = useModoEscuro();
  const [i, setI] = useState(0);
  const [compartilhando, setCompartilhando] = useState(false);
  const [modelo, setModelo] = useState("");
  const [area, setArea] = useState({ w: 0, h: 0 });
  const palco = useRef<HTMLDivElement>(null);
  const toque = useRef<number | null>(null);
  const indice = Math.min(i, Math.max(0, telas.length - 1));
  const t = telas[indice] as Tela | undefined;
  const ultima = indice >= telas.length - 1;
  const resumo = telas.findIndex(x => x.id === "resumo");
  const nomes: Record<string, string> = { resumo: "resumo completo", livros: "livros lidos", paginas: "páginas", favorito: "maior nota", genero: "gênero", andamento: "em andamento", mes: "melhor mês", autor: "autoria", foco: "tempo de foco", abertura: "abertura", formatos: "formatos", conquistas: "conquistas" };
  const modelos = resumo >= 0 ? [...telas.filter(x => x.id === "resumo"), ...telas.filter(x => x.id !== "resumo" && !!nomes[x.id]).slice(0, celestial ? telas.length : 6)] : [];
  if (t && !modelos.some(x => x.id === t.id)) modelos.push(t);
  const escolhido = modelos.find(x => x.id === modelo) ?? modelos[0] ?? t;
  const slides: Slide[] = modelos.map(x => ({ id: x.id, nome: nomes[x.id] ?? x.sobre, arte: ({ ref, pal, formato, modo }) => celestial ? <ArteCelestial ref={ref} t={x} periodo={periodo} pal={paletaCelestial(x.id, modo === "escuro")} formato={formato} /> : <ArteTela ref={ref} t={x} periodo={periodo} pal={pal} formato={formato} /> }));
  const passar = useCallback((d: 1 | -1) => setI((x) => Math.max(0, Math.min(telas.length - 1, Math.min(x, telas.length - 1) + d))), [telas.length]);

  useEffect(() => {
    const el = palco.current;
    if (!el) return;
    const medir = () => setArea({ w: el.clientWidth, h: el.clientHeight });
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (compartilhando) {
        if (e.key === "Escape") setCompartilhando(false);
        return;
      }
      if (e.key === "Escape" && aoFechar) aoFechar();
      if (e.key === "ArrowRight") passar(1);
      if (e.key === "ArrowLeft") passar(-1);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [compartilhando, passar, aoFechar]);

  const pal = celestial && t ? paletaCelestial(t.id, escuro) : paletaDe(t?.cor ?? "neutro", escuro ? "escuro" : "claro");
  const escalaArte = Math.min(area.w / 360, area.h / 640);
  return (
    <div className="fixed inset-0 z-50 flex justify-center font-sans transition-colors duration-300 motion-reduce:transition-none" style={{ background: pal.fundo, color: pal.texto }}>
      <div inert={compartilhando} className="flex h-full w-full max-w-[520px] flex-col px-6 pt-[max(14px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
        {telas.length > 1 ? (
          <div aria-hidden className="-mx-2 flex flex-none gap-1">
            {telas.map((x, n) => <span key={x.id} className="h-[3px] flex-1 rounded-full" style={{ background: pal.acento, opacity: n <= indice ? 1 : 0.22 }} />)}
          </div>
        ) : null}
        <header className="flex h-14 flex-none items-center justify-between">
          <h1 className="min-w-0 truncate text-[15px] font-semibold">{periodo}</h1>
          {resumo >= 0 && t?.id !== "resumo" ? <button type="button" onClick={() => setI(resumo)} className="ml-auto min-h-11 px-3 text-[13px] font-semibold underline underline-offset-4">resumo</button> : null}
          {aoFechar ? (
            <button type="button" onClick={aoFechar} aria-label="Fechar retrospectiva" className="-mr-3 grid size-11 place-items-center">
              <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          ) : (
            <Link href={fechar} aria-label="Fechar retrospectiva" className="-mr-3 grid size-11 place-items-center">
              <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </Link>
          )}
        </header>
        <div
          ref={palco}
          className="relative my-3 min-h-0 flex-1 touch-pan-y select-none"
          onPointerDown={(e) => { toque.current = e.clientX; }}
          onPointerUp={(e) => {
            const d = toque.current === null ? 0 : e.clientX - toque.current;
            toque.current = null;
            if (Math.abs(d) > 40) passar(d < 0 ? 1 : -1);
            else if (telas.length > 1) passar(e.clientX - e.currentTarget.getBoundingClientRect().left < area.w * 0.3 ? -1 : 1);
          }}
        >
          <div aria-live="polite" style={celestial && t ? {height: area.h, display: "flex", alignItems: "center", justifyContent: "center"} : undefined}>
            {t && area.h ? celestial ? <div style={{width:360*escalaArte,height:640*escalaArte,flex:"none"}}><div style={{width:360, transform: `scale(${escalaArte})`,transformOrigin:"top left"}}><ArteCelestial key={t.id} t={t} periodo={periodo} pal={pal} formato="story"/></div></div> : <Miolo key={t.id} t={t} pal={pal} w={area.w} h={area.h} /> : null}
            {!t ? <p className="text-[22px] leading-snug font-medium">{vazio}</p> : null}
          </div>
        </div>
        {t ? (
          <footer className="flex flex-none items-center justify-between gap-3">
            <span className="flex items-center gap-1">
              {/* as setas são o caminho de quem usa teclado ou leitor de tela */}
              {telas.length > 1 ? ([-1, 1] as const).map((d) => (
                <button key={d} type="button" aria-label={d < 0 ? "Tela anterior" : "Próxima tela"} disabled={d < 0 ? indice === 0 : ultima} onClick={() => passar(d)} className={`grid size-11 place-items-center disabled:opacity-30 ${d < 0 ? "-ml-3" : ""}`}>
                  <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} /></svg>
                </button>
              )) : null}
              {edicao ? <Link href={edicao} className="flex min-h-11 items-center text-[15px] font-semibold">ler a edição</Link> : null}
            </span>
            <button type="button" onClick={() => { setModelo(celestial ? t.id : resumo >= 0 ? "resumo" : t.id); setCompartilhando(true); }} className="h-12 rounded-full px-6 text-[15px] font-semibold" style={{ background: pal.acento, color: pal.fundo }}>compartilhar</button>
          </footer>
        ) : null}
      </div>
      {compartilhando && escolhido ? (
        <div className="absolute inset-0 z-10 flex flex-col justify-end lg:flex-row">
          <button type="button" aria-label="Fechar compartilhar" tabIndex={-1} onClick={() => setCompartilhando(false)} className="absolute inset-0 bg-black/40" />
          <div role="dialog" aria-modal="true" aria-label="Compartilhar" className="relative flex max-h-full w-full animate-subir flex-col overflow-y-auto rounded-t-3xl bg-creme px-5 text-ameixa lg:h-full lg:max-w-[440px] lg:rounded-none">
            <header className="flex flex-none items-center justify-between gap-3 pt-2">
              <h2 className="text-[22px] font-bold tracking-[-.02em]">compartilhar</h2>
              <button type="button" autoFocus onClick={() => setCompartilhando(false)} className="min-h-11 text-[15px] font-semibold text-bordo">fechar</button>
            </header>
            <Painel nome={`retrospectiva-${nome}-${escolhido.id}`} versao={JSON.stringify([nome, periodo, escolhido.id, escolhido.titulo, escolhido.texto, escolhido.escrito, escolhido.nota, escolhido.resumo, escolhido.celeste, escolhido.livros?.map(l => [l.id, l.titulo, l.capa])])} corInicial={escolhido.cor} escala={0.94} mostrarCores={!celestial} slides={slides} atual={escolhido.id} escolher={setModelo} permitirCopiar />
          </div>
        </div>
      ) : null}
    </div>
  );
}

