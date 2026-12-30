"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { SetaVoltar } from "@/components/Voltar";
import { Alternar, pilulaDeFiltro } from "@/components/ui/Alternar";
import { corDoLivro } from "@/lib/cores";
import { Acoes } from "./Acoes";
import { ehAdesivo, LUGAR, NOME_DO_ITEM, itensDo, type Fundo, type IdModelo, type Item, type Lugar, type Tipo } from "./Modelos";
import type { Imagem } from "./Imagem";
import { ALTURA, type Formato } from "./Painel";
import { CORES, paletaDe, type Modo } from "./paletas";
import { Miniatura, XADREZ, XADREZ_ESCURO } from "./Miniatura";
import type { LivroSalvo } from "@/lib/perfil-store";

export type Aba = "fundo" | "mostrar";
const CORES_DO_FUNDO = ["neutro", "vinho", "rosa", "amarelo", "azul", "verde", "oliva", "areia"] as const;
const entre = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/** a arte grande: no modelo da foto, o adesivo anda com um dedo e cresce e gira com dois */
function Palco({ formato, solto, vazado, adesivo, escuro, lugar, setLugar, passar, children }: { formato: Formato; /** dá para arrastar */ solto: boolean; vazado: boolean; adesivo: boolean; escuro: boolean; lugar: Lugar; setLugar: (l: Lugar) => void; /** passar o dedo de lado: 1 é o próximo modelo */ passar: (d: 1 | -1) => void; children: ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [e, setE] = useState(0.7);
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const medir = () => setE(Math.max(0.2, Math.min(1.1, (el.clientWidth - 8) / 360, el.clientHeight / ALTURA[formato])));
    medir();
    const olho = new ResizeObserver(medir);
    olho.observe(el);
    return () => olho.disconnect();
  }, [formato]);
  const toque = useRef<number | null>(null);
  const dedos = useRef(new Map<number, { x: number; y: number }>());
  const inicio = useRef<{ lugar: Lugar; cx: number; cy: number; dist: number; ang: number } | null>(null);
  const medida = () => {
    const [a, b] = [...dedos.current.values()];
    return { cx: b ? (a.x + b.x) / 2 : a.x, cy: b ? (a.y + b.y) / 2 : a.y, dist: b ? Math.hypot(b.x - a.x, b.y - a.y) : 0, ang: b ? Math.atan2(b.y - a.y, b.x - a.x) : 0 };
  };
  // cada dedo que entra ou sai recomeça a conta de onde o adesivo está
  const recomecar = () => { inicio.current = dedos.current.size ? { lugar, ...medida() } : null; };
  const desce = (ev: PointerEvent) => { if (!solto || dedos.current.size > 1) return; ev.currentTarget.setPointerCapture(ev.pointerId); dedos.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); recomecar(); };
  const sobe = (ev: PointerEvent) => { if (dedos.current.delete(ev.pointerId)) recomecar(); };
  const anda = (ev: PointerEvent) => {
    if (!dedos.current.has(ev.pointerId) || !inicio.current) return;
    dedos.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    const m = medida(), i = inicio.current;
    const ky = e * (ALTURA[formato] / ALTURA.story);
    let r = i.lugar.r + (i.dist ? ((m.ang - i.ang) * 180) / Math.PI : 0);
    r = ((r + 540) % 360) - 180;
    setLugar({ x: entre(i.lugar.x + (m.cx - i.cx) / e, 20, 340), y: entre(i.lugar.y + (m.cy - i.cy) / ky, 24, ALTURA.story - 24), s: entre(i.dist ? (i.lugar.s * m.dist) / i.dist : i.lugar.s, 0.6, 1.8), r: Math.abs(r) < 2 ? 0 : r });
  };
  const tecla = (ev: KeyboardEvent) => {
    const k: Record<string, Partial<Lugar>> = { ArrowLeft: { x: lugar.x - 8 }, ArrowRight: { x: lugar.x + 8 }, ArrowUp: { y: lugar.y - 8 }, ArrowDown: { y: lugar.y + 8 }, "+": { s: lugar.s + 0.05 }, "=": { s: lugar.s + 0.05 }, "-": { s: lugar.s - 0.05 } };
    const muda = k[ev.key];
    if (!muda) return;
    ev.preventDefault();
    const n = { ...lugar, ...muda };
    setLugar({ ...n, x: entre(n.x, 20, 340), y: entre(n.y, 24, ALTURA.story - 24), s: entre(n.s, 0.6, 1.8) });
  };
  return (
    <div ref={caixa} className="grid min-h-0 flex-1 place-items-center">
      <div
        {...(solto ? { role: "group", tabIndex: 0, "aria-label": "sua arte: arraste o adesivo, ou use as setas e as teclas mais e menos", onKeyDown: tecla, onPointerDown: desce, onPointerMove: anda, onPointerUp: sobe, onPointerCancel: sobe, onWheel: (ev: React.WheelEvent) => setLugar({ ...lugar, s: entre(lugar.s - ev.deltaY * 0.001, 0.6, 1.8) }) } : { onPointerDown: (ev: PointerEvent) => { ev.currentTarget.setPointerCapture(ev.pointerId); toque.current = ev.clientX; }, onPointerUp: (ev: PointerEvent) => { const d = toque.current === null ? 0 : ev.clientX - toque.current; toque.current = null; if (Math.abs(d) > 40) passar(d < 0 ? 1 : -1); } })}
        className={`relative overflow-hidden rounded-[22px] outline-offset-4 select-none ${solto ? "cursor-grab touch-none active:cursor-grabbing" : "touch-pan-y"} shadow-[0_18px_40px_-18px_rgba(40,14,22,.55)]`}
        style={{ width: Math.floor(360 * e), height: Math.floor(ALTURA[formato] * e), background: vazado ? (escuro ? XADREZ_ESCURO : XADREZ) : undefined }}
      >
        <div inert className={adesivo ? "absolute top-1/2 left-1/2 w-max" : ""} style={adesivo ? { transform: `translate(-50%, -50%) scale(${e * 1.1})` } : { width: 360, transform: `scale(${e})`, transformOrigin: "top left" }}>{children}</div>
      </div>
    </div>
  );
}

const redondo = "grid size-11 place-items-center rounded-full bg-creme-quente text-ameixa";

/**
 * A tela inteira: a arte grande em cima, sempre com o modelo escolhido, e a folha embaixo.
 * A folha mostra os modelos; em "editar", o fundo e o que aparece. A arte não sai de vista em nenhum dos dois.
 */
export function Editor({ tipo, topo, modelos, modelo, setModelo, editando, setEditando, aba, setAba, fundo, setFundo, modo, setModo, mostra, setMostra, formato, setFormato, lugar, setLugar, temFoto, pedirFoto, posicao, setPosicao, livroDaCapa, texto, arte, vazado, imagem, impedido, aoFechar }: {
  tipo: Tipo;
  /** lendo, lido ou mês, e qual livro */
  topo: ReactNode;
  modelos: [IdModelo, string][];
  modelo: IdModelo;
  /** `tocou`: escolhido na fila, e não passando de lado */
  setModelo: (m: IdModelo, tocou: boolean) => void;
  editando: boolean;
  setEditando: (v: boolean) => void;
  aba: Aba;
  setAba: (a: Aba) => void;
  fundo: Fundo;
  setFundo: (f: Fundo) => void;
  modo: Modo;
  setModo: (m: Modo) => void;
  mostra: Item[];
  setMostra: (i: Item[]) => void;
  formato: Formato;
  setFormato: (f: Formato) => void;
  lugar: Lugar;
  setLugar: (l: Lugar) => void;
  temFoto: boolean;
  pedirFoto: () => void;
  posicao: number;
  setPosicao: (n: number) => void;
  livroDaCapa?: LivroSalvo;
  /** o trecho ou a resenha da arte, para mudar ali mesmo */
  texto?: ReactNode;
  arte: (m: IdModelo, f?: Formato) => ReactNode;
  /** o modelo está sem fundo */
  vazado: (m: IdModelo) => boolean;
  imagem: Imagem;
  impedido?: { rotulo: string; resolver: () => void };
  aoFechar: () => void;
}) {
  const adesivo = ehAdesivo(modelo);
  const solto = modelo === "foto" && !(fundo.tipo === "foto" && !temFoto);
  const letraClara = (m: IdModelo) => modo === "escuro" && m !== "adesivo" && vazado(m);
  const trilho = useRef<HTMLDivElement>(null);
  // só a fila anda; a tela não pula
  useEffect(() => {
    const t = trilho.current, on = t?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (t && on) t.scrollTo({ left: on.offsetLeft - (t.clientWidth - on.offsetWidth) / 2, behavior: "smooth" });
  }, [editando, modelo, tipo]);
  const passar = (d: 1 | -1) => { const i = modelos.findIndex(([m]) => m === modelo) + d; if (modelos[i]) setModelo(modelos[i][0], false); };
  const botaoFundo = (on: boolean) => `flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-[18px] bg-papel px-2 text-[13px] font-semibold ${on ? "outline-[3px] -outline-offset-[3px] outline-bordo outline-solid" : ""}`;
  const alto = "top-[max(12px,env(safe-area-inset-top))]";
  return (
    <div className="flex h-full min-h-0 flex-col bg-papel">
      <div className="relative flex min-h-0 flex-1 flex-col px-[62px] pt-[max(12px,env(safe-area-inset-top))] pb-4">
        <button type="button" onClick={editando ? () => setEditando(false) : aoFechar} aria-label={editando ? "voltar" : "fechar"} className={`${redondo} absolute left-3 z-10 ${alto}`}>{editando ? <SetaVoltar /> : <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>}</button>
        <div className={`absolute right-3 z-10 flex flex-col items-center gap-3 ${alto}`}>
          <div role="group" aria-label="versão" className="flex flex-col rounded-full bg-creme-quente p-0.5">
            {(["claro", "escuro"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={modo === m} aria-label={m === "claro" ? "versão clara" : "versão escura"} onClick={() => setModo(m)} className="grid size-10 place-items-center rounded-full text-ameixa aria-pressed:bg-bordo aria-pressed:text-creme">
                <svg aria-hidden className="size-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{m === "claro" ? <><circle cx="12" cy="12" r="4" /><path d="M12 3v1.500M12 19.500V21M3 12h1.500M19.500 12H21M5.600 5.600l1 1M17.400 17.400l1 1M5.600 18.400l1-1M17.400 6.600l1-1" /></> : <path d="M20 14A8 8 0 1 1 10 4a6.500 6.500 0 0 0 10 10z" />}</svg>
              </button>
            ))}
          </div>
          {editando ? null : <button type="button" onClick={() => { setAba("fundo"); setEditando(true); }} className="flex flex-col items-center gap-1 text-[11px] font-semibold text-ameixa"><span className={redondo}><svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a9 9 0 1 0 0 18c2 0 2-1.500 1.500-2.500S14 16 16 16h2a3 3 0 0 0 3-3c0-5.500-4-10-9-10z" /><path d="M7.500 11h.01M10 7.500h.01M14.500 7.500h.01" strokeWidth="2.200" /></svg></span>editar</button>}
        </div>
        <Palco formato={adesivo ? "story" : formato} solto={solto} vazado={vazado(modelo)} adesivo={adesivo} escuro={letraClara(modelo)} lugar={lugar} setLugar={setLugar} passar={passar}>{arte(modelo)}</Palco>
        {solto && lugar === LUGAR ? <p className="pointer-events-none absolute inset-x-0 bottom-7 text-center text-[12px] font-medium text-white [text-shadow:0_1px_4px_rgba(0,0,0,.7)]"><span className="lg:hidden">arraste e aumente com os dedos</span><span className="hidden lg:inline">arraste; a roda do mouse aumenta</span></p> : null}
      </div>
      {/* o resto abaixo da folha: em alguns iPhones a tela fixa termina antes da borda */}
      <div className="relative flex-none rounded-t-[30px] bg-creme-quente px-5 pt-4 pb-[max(14px,env(safe-area-inset-bottom))] after:absolute after:inset-x-0 after:top-full after:h-32 after:bg-creme-quente">
        {editando ? <>
          <div className="flex items-center gap-2">
            <Alternar rotulo="o que mudar" className="min-w-0 flex-1" valor={aba} aoMudar={setAba} opcoes={[{ id: "fundo", nome: "fundo" }, { id: "mostrar", nome: "mostrar" }]} />
            <button type="button" onClick={() => setEditando(false)} className="min-h-11 px-2 text-[14px] font-semibold text-bordo">pronto</button>
          </div>
          <div className={`${aba === "mostrar" && texto ? "h-[250px]" : "h-[190px]"} overflow-y-auto py-3 [scrollbar-width:none]`}>
          {aba === "fundo" ? (modelo === "adesivo" || modelo === "semfundo" ? <p className="pt-6 text-center text-[14px] text-cinza">este modelo é só o adesivo, sem fundo, para colar na sua foto lá no Instagram.</p> : <>
            <div role="group" aria-label="fundo" className="flex gap-2.5 p-0.5">
              {modelo === "cartao" ? null : <button type="button" aria-pressed={fundo.tipo === "foto"} onClick={() => (temFoto && fundo.tipo !== "foto" ? setFundo({ tipo: "foto" }) : pedirFoto())} className={botaoFundo(fundo.tipo === "foto")}><svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M4 8h3l1.500-2h7L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.200" /></svg>{fundo.tipo === "foto" && temFoto ? "trocar foto" : "foto"}</button>}
              <button type="button" aria-pressed={fundo.tipo === "capa"} onClick={() => setFundo({ tipo: "capa" })} className={botaoFundo(fundo.tipo === "capa")}>{livroDaCapa ? <CapaLivro titulo={livroDaCapa.titulo} capa={livroDaCapa.capa} cor={corDoLivro(livroDaCapa.id)} className="w-[22px] flex-none [&>span:last-child]:hidden" /> : null}capa</button>
              {modelo === "foto" || modelo === "cartao" || modelo === "cartaofoto" ? null : <button type="button" aria-pressed={fundo.tipo === "nenhum"} onClick={() => setFundo({ tipo: "nenhum" })} className={botaoFundo(fundo.tipo === "nenhum")}><i aria-hidden className="size-[22px] rounded-md" style={{ background: XADREZ, backgroundSize: "11px 11px" }} />nenhum</button>}
            </div>
            {fundo.tipo === "foto" && temFoto ? <label className="mt-1 flex items-center gap-3 text-[13px] font-semibold">posição<input type="range" min={0} max={100} value={posicao} onChange={(ev) => setPosicao(Number(ev.target.value))} className="h-11 min-w-0 flex-1 accent-bordo" /></label> : (
              <div role="group" aria-label="cor do fundo" className="-mx-1 mt-1 flex justify-between">
                {CORES_DO_FUNDO.map((c) => <button key={c} type="button" aria-label={CORES[c].nome} aria-pressed={fundo.tipo === "cor" && fundo.cor === c} onClick={() => setFundo({ tipo: "cor", cor: c })} className="grid h-11 min-w-0 flex-1 place-items-center"><i className={`size-8 rounded-full border border-black/10 ${fundo.tipo === "cor" && fundo.cor === c ? "outline-2 outline-offset-2 outline-bordo outline-solid" : ""}`} style={{ background: paletaDe(c, modo).fundo }} /></button>)}
              </div>
            )}
            {adesivo ? null : <Alternar rotulo="formato" cheio={false} valor={formato} aoMudar={setFormato} opcoes={[{ id: "story", nome: "story" }, { id: "post", nome: "post" }]} className="mx-auto mt-1" />}
          </>) : (
            <>
              {itensDo(tipo, modelo).length ? null : <p className="pt-6 text-center text-[14px] text-cinza">este modelo já vem com o essencial.</p>}
              <div role="group" aria-label="o que aparece" className="flex flex-wrap gap-2">
                {itensDo(tipo, modelo).map((i) => <button key={i} type="button" aria-pressed={mostra.includes(i)} onClick={() => setMostra(mostra.includes(i) ? mostra.filter((x) => x !== i) : [...mostra, i])} className={pilulaDeFiltro(mostra.includes(i))}>{NOME_DO_ITEM[i]}</button>)}
              </div>
              {texto}
            </>
          )}
          </div>
        </> : <>
          {topo}
          <div ref={trilho} role="group" aria-label="modelos" className="relative -mx-5 mt-1 mb-3 flex gap-2.5 overflow-x-auto px-5 py-1 [scrollbar-width:none]">
            {modelos.map(([m, n]) => <Miniatura key={m} nome={n} on={m === modelo} largura={62} adesivo={ehAdesivo(m)} vazado={vazado(m)} letraClara={letraClara(m)} aoEscolher={() => setModelo(m, true)}>{arte(m, "story")}</Miniatura>)}
          </div>
        </>}
        <Acoes imagem={imagem} adesivo={adesivo} impedido={impedido} />
      </div>
    </div>
  );
}
