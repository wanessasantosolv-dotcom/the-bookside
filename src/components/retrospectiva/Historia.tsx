"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useModoEscuro } from "@/components/Aparencia";
import { Painel, type Slide } from "@/components/compartilhar/Painel";
import { paletaDe } from "@/components/compartilhar/paletas";
import { ArteTela, Miolo } from "./ArteTela";
import { ArteCelestial, FUNDOS_RESUMO, paletaCelestial, paletaResumo, type FundoResumo } from "./Celestial";
import { ArteMensal, paletaMensal } from "./MensalPop";
import { DetalhesRetro } from "./DetalhesRetro";
import type { Tela } from "./telas";

/*
 * A retrospectiva aberta: um assunto por tela, que passa com um toque, com as
 * setas ou arrastando. Serve para o mês e para o ano.
 */
export function Historia({ telas, periodo, nome, edicao, vazio, fechar = "/numeros?aba=memorias", aoFechar, celestial = false, editorial = false }: { telas: Tela[]; periodo: string; nome: string; edicao?: string; vazio: string; fechar?: string; aoFechar?: () => void; celestial?: boolean; editorial?: boolean }) {
  const escuro = useModoEscuro();
  const [i, setI] = useState(0);
  const [compartilhando, setCompartilhando] = useState(false);
  const [modelo, setModelo] = useState("");
  const [detalhe, setDetalhe] = useState<"mapa" | number | null>(null);
  const abrirDetalhe = (d: "mapa" | number) => { setAutomatico(false); setDetalhe(d); };
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [iniciada, setIniciada] = useState(false);
  const [automatico, setAutomatico] = useState(false);
  const [som, setSom] = useState(false);
  // o fundo do resumo fica guardado neste aparelho
  const [fundoResumo, setFundoResumo] = useState<FundoResumo>("vinho");
  useEffect(() => {
    try { const v = localStorage.getItem("bookside-retro-fundo"); const fundo = FUNDOS_RESUMO.find(f => f.id === v); if (fundo) setFundoResumo(fundo.id); } catch { /* sem armazenamento */ }
  }, []);
  function escolherFundo(f: FundoResumo) { setFundoResumo(f); try { localStorage.setItem("bookside-retro-fundo", f); } catch { /* sem armazenamento */ } }
  const [oculta, setOculta] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const barra = useRef<HTMLSpanElement>(null);
  const decorrido = useRef(0);
  const palco = useRef<HTMLDivElement>(null);
  const toque = useRef<number | null>(null);
  const indice = Math.min(i, Math.max(0, telas.length - 1));
  const t = telas[indice] as Tela | undefined;
  const ultima = indice >= telas.length - 1;
  const temTela = !!t;
  const mensal = !celestial && !!t?.mensal;
  const previa = periodo.includes("prévia");
  const resumo = telas.findIndex(x => x.id === "resumo");
  const nomes: Record<string, string> = { resumo: "resumo completo", escrito: "nas margens", livros: "livros lidos", paginas: "páginas", favorito: "maior nota", menornota:"menor nota", favoritados:"favoritados do ano", genero: "gênero", andamento: "em andamento", mes: "melhor mês", autor: "autoria", foco: "tempo de foco", abertura: "abertura", mosaico: "o ano em capas", meses: "mês a mês", devorado: "livro devorado", paises: "países", relogio: "hora do dia", sequencia: "sequência", frase: "frase do ano", formatos: "formatos", conquistas: "conquistas" };
  const modelos = resumo >= 0 ? [...telas.filter(x => x.id === "resumo"), ...telas.filter(x => x.id !== "resumo" && (mensal || !!nomes[x.id.replace(/\d+$/, "")] || x.id.startsWith("recorde"))).slice(0, celestial || mensal ? telas.length : 6)] : [];
  if (t && !modelos.some(x => x.id === t.id)) modelos.push(t);
  const escolhido = modelos.find(x => x.id === modelo) ?? modelos[0] ?? t;
  const slides: Slide[] = modelos.map(x => ({ id: x.id, nome: (nomes[x.id] ?? x.sobre) + (x.id.match(/\d+$/) && !x.id.startsWith("recorde") ? " · "+x.id.match(/\d+$/)![0] : ""), arte: ({ ref, pal, formato, modo }) => celestial ? <ArteCelestial ref={ref} t={x} periodo={periodo} pal={x.id === "resumo" ? paletaResumo(fundoResumo) : paletaCelestial(x.id, modo === "escuro")} formato={formato} /> : x.mensal ? <ArteMensal ref={ref} t={x} formato={formato} previa={previa} /> : <ArteTela ref={ref} t={x} periodo={periodo} pal={pal} formato={formato} editorial={editorial} /> }));
  const ir = useCallback((n: number) => {
    decorrido.current = 0;
    if (barra.current) barra.current.style.transform = "scaleX(0)";
    setDetalhe(null);
    setI(Math.max(0, Math.min(telas.length - 1, n)));
    if (celestial) setIniciada(true);
  }, [telas.length, celestial]);
  const passar = useCallback((d: 1 | -1) => ir(indice + d), [ir, indice]);
  const duracao = ({ abertura: 7800, livros: 8500, paginas: 7200, mes: 8500, genero: 8500, autor: 7000, favorito: 7500, foco: 7300, formatos: 7800, conquistas: 7400, resumo: 10500 } as Record<string,number>)[t?.id ?? ""] ?? 8000;

  function ligarSom() {
    const a = audio.current;
    if (!a) return;
    a.volume = .46;
    // play() no gesto explícito também funciona nas políticas de áudio do iOS.
    void a.play().catch(() => {});
    setSom(true);
  }
  function comecar(musica: boolean) {
    setIniciada(true);
    setAutomatico(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    decorrido.current = 0;
    if (musica) ligarSom();
  }
  function alternarSom() {
    if (som) { audio.current?.pause(); setSom(false); }
    else ligarSom();
  }
  function alternarAutomatico() {
    if (automatico) { setAutomatico(false); return; }
    if (ultima && decorrido.current >= duracao) ir(0);
    setAutomatico(true);
    setIniciada(true);
  }

  useEffect(() => {
    if (!celestial) return;
    const atualizar = () => setOculta(document.hidden);
    atualizar();
    document.addEventListener("visibilitychange", atualizar);
    return () => document.removeEventListener("visibilitychange", atualizar);
  }, [celestial]);
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    let ativo = true;
    if (celestial && temTela && som && !oculta && !compartilhando) {
      a.volume = .46;
      void a.play().catch(() => { if (ativo) setSom(false); });
    } else a.pause();
    return () => { ativo = false; };
  }, [celestial, temTela, som, oculta, compartilhando]);
  useEffect(() => {
    const a = audio.current;
    return () => { a?.pause(); };
  }, [celestial]);
  useEffect(() => {
    if (!celestial || !iniciada || !automatico || oculta || compartilhando || detalhe !== null || !t) return;
    let frame = 0, anterior = 0;
    const tick = (agora: number) => {
      if (anterior) decorrido.current += Math.min(agora - anterior, 200);
      anterior = agora;
      if (barra.current) barra.current.style.transform = `scaleX(${Math.min(1, decorrido.current / duracao)})`;
      if (decorrido.current >= duracao) {
        if (ultima) { setAutomatico(false); return; }
        ir(indice + 1);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [celestial, iniciada, automatico, oculta, compartilhando, detalhe, t, duracao, ultima, ir, indice]);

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
      if (detalhe !== null) { if(e.key === "Escape")setDetalhe(null); return; }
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
  }, [compartilhando, detalhe, passar, aoFechar]);

  const pal = celestial ? (t?.id === "resumo" ? paletaResumo(fundoResumo) : paletaCelestial(t?.id ?? "abertura", true)) : mensal ? paletaMensal(t) : paletaDe(t?.cor ?? "neutro", escuro ? "escuro" : "claro");
  useEffect(() => {
    if (!celestial) return;
    /* a barra do topo do celular pega a cor do theme-color e o iPhone não relê a tag que já existe:
       troca a tag por uma nova e pinta também o html/body, para a história ocupar a tela inteira */
    const raiz = document.documentElement;
    const antes = { html: raiz.style.backgroundColor, body: document.body.style.backgroundColor };
    const velhas = Array.from(document.querySelectorAll('meta[name="theme-color"]'));
    const anterior = velhas[0]?.getAttribute("content") ?? null;
    velhas.forEach((m) => m.remove());
    const nova = document.createElement("meta");
    nova.name = "theme-color";
    nova.content = pal.fundo;
    document.head.appendChild(nova);
    raiz.style.backgroundColor = pal.fundo;
    document.body.style.backgroundColor = pal.fundo;
    return () => {
      nova.remove();
      if (anterior !== null) {
        const m = document.createElement("meta");
        m.name = "theme-color";
        m.content = anterior;
        document.head.appendChild(m);
      }
      raiz.style.backgroundColor = antes.html;
      document.body.style.backgroundColor = antes.body;
    };
  }, [celestial, pal.fundo]);
  const escalaArte = celestial ? area.w / 360 : Math.min(area.w / 360, area.h / 640);
  return (
    <div className="fixed inset-0 z-50 flex justify-center font-sans transition-colors duration-300 motion-reduce:transition-none" style={{ background: pal.fundo, color: pal.texto }}>
      {celestial ? <audio ref={audio} src="/retrospectiva/trilha-anual.mp3" loop preload="none" aria-hidden /> : null}
      <div inert={compartilhando || detalhe !== null} className="relative flex h-full w-full max-w-[520px] flex-col px-6 pt-[max(14px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
        {telas.length > 1 ? (
          <div aria-hidden={!celestial} className="relative z-10 -mx-2 flex flex-none gap-1">
            {telas.map((x, n) => celestial ? <button key={x.id} type="button" aria-label={`Ir para ${nomes[x.id] ?? x.sobre}`} aria-current={n === indice ? "step" : undefined} className="relative h-3 flex-1 rounded-full after:absolute after:inset-x-0 after:-inset-y-3.5" onClick={() => ir(n)}><span className="absolute inset-x-0 top-1 h-[3px] overflow-hidden rounded-full" style={{ background: pal.acento + (n === indice ? "70" : "35") }}><span ref={n === indice ? barra : undefined} className="block h-full origin-left rounded-full" style={{ background: pal.acento, transform: n < indice ? "scaleX(1)" : "scaleX(0)" }}/></span></button> : <span key={x.id} className="h-[3px] flex-1 rounded-full" style={{ background: pal.acento, opacity: n <= indice ? 1 : 0.22 }} />)}
          </div>
        ) : null}
        <header className="relative z-10 flex h-14 flex-none items-center justify-between">
          <h1 className="min-w-0 truncate text-[15px] font-semibold">{periodo}</h1>
          {t?.id === "paises" ? <button type="button" onClick={()=>abrirDetalhe("mapa")} className="ml-auto min-h-11 px-2 text-[13px] font-semibold underline underline-offset-4">explorar mapa</button> : null}
          {resumo >= 0 && t?.id !== "resumo" ? <button type="button" onClick={() => { setAutomatico(false); ir(resumo); }} className="ml-auto min-h-11 px-3 text-[13px] font-semibold underline underline-offset-4">resumo</button> : null}
          {celestial && t && iniciada ? <button type="button" aria-label={som ? "Desligar música" : "Ligar música"} aria-pressed={som} onClick={alternarSom} className="grid size-11 flex-none place-items-center rounded-full" style={{ background: som ? pal.acento + "33" : "transparent" }}><svg aria-hidden width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/>{som ? <><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 6a8 8 0 0 1 0 12"/></> : <path d="m16 9 5 6m0-6-5 6"/>}</svg></button> : null}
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
        {celestial ? <div aria-hidden className="flex-1" /> : null}
        <div
          ref={palco}
          className={celestial ? "absolute inset-0 touch-pan-y select-none" : "relative my-3 min-h-0 flex-1 touch-pan-y select-none"}
          onPointerDown={(e) => { toque.current = e.clientX; }}
          onKeyDown={(e)=>{ const item=(e.target as HTMLElement).closest("[data-retro-mes]"); if(item&&(e.key==="Enter"||e.key===" ")){e.preventDefault();abrirDetalhe(Number(item.getAttribute("data-retro-mes")));} }}
          onClick={(e)=>{ const item=(e.target as HTMLElement).closest("[data-retro-mes]"); if(item)abrirDetalhe(Number(item.getAttribute("data-retro-mes")));}}
          onPointerCancel={() => { toque.current = null; }}
          onPointerUp={(e) => {
            if (toque.current === null) return;
            const d = e.clientX - toque.current;
            if(Math.abs(d)<40 && (e.target as HTMLElement).closest("[data-retro-mes]")) {toque.current=null;return;}
            toque.current = null;
            if (Math.abs(d) > 40) passar(d < 0 ? 1 : -1);
            else if (telas.length > 1) passar(e.clientX - e.currentTarget.getBoundingClientRect().left < area.w * 0.3 ? -1 : 1);
          }}
        >
          <div aria-live="polite" style={(celestial || mensal) && t ? {height: area.h, display: "flex", alignItems: "center", justifyContent: "center"} : undefined}>
            {t && area.h ? celestial ? <div style={{width:area.w,height:area.h,overflow:"hidden"}}><div style={{width:360, height:area.h/escalaArte, transform: `scale(${escalaArte})`,transformOrigin:"top left"}}><ArteCelestial key={t.id} t={t} periodo={periodo} pal={pal} formato="story" animar altura={area.h/escalaArte} reservaTopo={78/escalaArte} reservaBase={(t.id === "resumo" ? 126 : 96)/escalaArte}/></div></div> : mensal && escalaArte > 0 ? <div style={{width:360*escalaArte,height:640*escalaArte,overflow:"hidden"}}><div style={{width:360,height:640,transform:`scale(${escalaArte})`,transformOrigin:"top left"}}><ArteMensal key={t.id} t={t} formato="story" previa={previa} animar/></div></div> : <Miolo key={t.id} t={t} pal={pal} w={area.w} h={area.h} editorial={editorial} /> : null}
            {!t ? <p className="text-[22px] leading-snug font-medium">{vazio}</p> : null}
          </div>
        </div>
        {celestial && t && !iniciada ? (
          <footer className="relative z-10 flex flex-none items-center justify-center gap-3">
            <button type="button" onClick={() => comecar(true)} className="min-h-12 flex-1 rounded-full px-3 text-[15px] font-semibold" style={{ background: pal.acento, color: pal.fundo }}>reviver meu ano com som ♪</button>
            <button type="button" onClick={() => comecar(false)} className="min-h-12 rounded-full border px-3 text-[15px] font-semibold" style={{ borderColor: pal.texto + "88" }}>sem som</button>
          </footer>
        ) : t ? (
          <footer className="relative z-10 flex min-w-0 flex-none flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="flex shrink-0 items-center gap-1">
              {/* as setas são o caminho de quem usa teclado ou leitor de tela */}
              {telas.length > 1 ? ([-1, 1] as const).map((d) => (
                <button key={d} type="button" aria-label={d < 0 ? "Tela anterior" : "Próxima tela"} disabled={d < 0 ? indice === 0 : ultima} onClick={() => passar(d)} className={`grid size-11 place-items-center disabled:opacity-30 ${d < 0 ? "-ml-3" : ""}`}>
                  <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} /></svg>
                </button>
              )) : null}
              {celestial && telas.length > 1 ? <button type="button" aria-label={automatico ? "Pausar avanço automático" : "Reproduzir automaticamente"} aria-pressed={automatico} onClick={alternarAutomatico} className="grid size-11 place-items-center rounded-full" style={{ background: pal.acento + "22" }}><svg aria-hidden width="19" height="19" viewBox="0 0 24 24" fill="currentColor">{automatico ? <><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></> : <path d="M7 4l14 8-14 8z"/>}</svg></button> : null}
              {celestial && t.id === "resumo" ? <span role="group" aria-label="Fundo do resumo" className="ml-1 flex items-center">{FUNDOS_RESUMO.map((f) => <button key={f.id} type="button" aria-pressed={fundoResumo === f.id} aria-label={`Fundo ${f.nome}`} title={f.nome} onClick={() => escolherFundo(f.id)} className="grid size-8 place-items-center"><span className="block size-5 rounded-full border" style={{ background: f.cor, borderColor: fundoResumo === f.id ? pal.acento : pal.texto + "66", boxShadow: fundoResumo === f.id ? `0 0 0 2px ${pal.fundo}, 0 0 0 3.5px ${pal.acento}` : undefined }} /></button>)}</span> : null}
              {edicao ? <Link href={edicao} className="flex min-h-11 items-center text-[15px] font-semibold">ler a edição</Link> : null}
            </span>
            <button type="button" onClick={() => { setAutomatico(false); setModelo(celestial ? t.id : resumo >= 0 ? "resumo" : t.id); setCompartilhando(true); }} className="ml-auto h-11 shrink-0 rounded-full px-4 text-[13px] font-semibold" style={{ background: pal.acento, color: pal.fundo }}>compartilhar</button>
          </footer>
        ) : null}
      </div>
      {detalhe !== null && t ? <DetalhesRetro t={t} detalhe={detalhe} fechar={()=>setDetalhe(null)} /> : null}
      {compartilhando && escolhido ? (
        <div className="absolute inset-0 z-10 flex flex-col justify-end lg:flex-row">
          <button type="button" aria-label="Fechar compartilhar" tabIndex={-1} onClick={() => setCompartilhando(false)} className="absolute inset-0 bg-black/40" />
          <div role="dialog" aria-modal="true" aria-label="Compartilhar" className="relative flex max-h-full w-full animate-subir flex-col overflow-y-auto rounded-t-3xl bg-creme px-5 text-ameixa lg:h-full lg:max-w-[440px] lg:rounded-none">
            <header className="flex flex-none items-center justify-between gap-3 pt-2">
              <h2 className="text-[22px] font-bold tracking-[-.02em]">compartilhar</h2>
              <button type="button" autoFocus onClick={() => setCompartilhando(false)} className="min-h-11 text-[15px] font-semibold text-bordo">fechar</button>
            </header>
            <Painel nome={`retrospectiva-${nome}-${escolhido.id}`} versao={JSON.stringify([nome, periodo, escolhido.id, celestial ? fundoResumo : null, escolhido.titulo, escolhido.texto, escolhido.escrito, escolhido.nota, escolhido.resumo, escolhido.celeste, escolhido.mensal, escolhido.livros?.map(l => [l.id, l.titulo, l.capa])])} corInicial={escolhido.cor} escala={0.94} mostrarCores={!celestial && !mensal} modoInicial={celestial ? "escuro" : "claro"} slides={slides} atual={escolhido.id} escolher={setModelo} permitirCopiar />
          </div>
        </div>
      ) : null}
    </div>
  );
}

