"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Cadeado } from "@/components/leituras/ConversaLeitura";
import { EstrelaDaResposta } from "@/components/comunidade/EstrelaDaResposta";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { acompanharTeclado } from "@/components/PainelContextual";
import { guardarResposta, podePerguntar, REGISTROU, VALENDO } from "@/lib/ate-aqui";
import { avisar } from "@/lib/aviso";
import { coresVivas, useCores } from "@/lib/corDaCapa";
import { useModoEscuro } from "@/lib/modo-escuro";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { percentualDoLivro, registroDoLivro, tempoTexto } from "@/lib/progresso-pessoal";
import { publicarAtividade, useMeuId } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** depois de registrar a leitura: um cartão na cor do livro que pergunta como está sendo até aqui */
export function AteAqui() {
  const eu = useMeuId();
  const [id, setId] = useState<string | null>(null);
  const livro = usePerfil((s) => (id ? s.livros.find((l) => l.id === id) : undefined));
  useEffect(() => {
    if (!eu) return;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const aoRegistrar = (e: Event) => {
      const novo = (e as CustomEvent<string>).detail;
      const perfil = usePerfil.getState();
      // livro oculto, ou quem não publica as leituras: não pergunta
      if (!novo || perfil.publicarNoFeed === false || perfil.livros.find((l) => l.id === novo)?.oculto || !podePerguntar(novo)) return;
      clearTimeout(espera);
      // a folha do registro fecha primeiro; se outra janela abriu no lugar dela, fica para a próxima
      espera = setTimeout(() => { if (!document.querySelector("dialog[open], [role=dialog][aria-modal=true]")) setId(novo); }, 420);
    };
    window.addEventListener(REGISTROU, aoRegistrar);
    return () => { clearTimeout(espera); window.removeEventListener(REGISTROU, aoRegistrar); };
  }, [eu]);
  return livro && livro.status === "lendo" ? <Cartao key={livro.id} l={livro} aoFechar={() => setId(null)} /> : null;
}

function Cartao({ l, aoFechar }: { l: LivroSalvo; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [valendo, setValendo] = useState(0);
  const [texto, setTexto] = useState("");
  const [spoiler, setSpoiler] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(false);
  const escuro = useModoEscuro();
  const daCapa = useCores(l.capa);
  const vivas = useMemo(() => (daCapa ? coresVivas(daCapa, !escuro) : null) ?? coresVivas("#35466c", !escuro)!, [daCapa, escuro]);
  const tinta = vivas.claro ? vivas.tinta : "#fbf4ea";
  const estilo = { background: vivas.fundo, color: tinta, "--tinta": tinta, "--sobre": vivas.claro ? "#fbe9ae" : "#2b1a10", "--bloco": vivas.claro ? "rgba(255,253,248,.72)" : "rgba(255,255,255,.14)" } as CSSProperties;
  const r = registroDoLivro(l);
  const pct = percentualDoLivro(l);
  const onde = r.unidade === "pagina" ? "você está na página" : r.unidade === "capitulo" ? "você está no capítulo" : "você já ouviu";

  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    const soltar = acompanharTeclado(d);
    return () => { soltar(); d?.close(); };
  }, []);
  function sair(respondeu: boolean) {
    guardarResposta(l.id, respondeu);
    aoFechar();
  }
  async function publicar() {
    if (!valendo || enviando) return;
    setEnviando(true);
    setErro(false);
    try {
      const feito = await publicarAtividade({
        tipo: "post",
        livro: { id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, valendo, ...(r.valor ? { ponto: { unidade: r.unidade, valor: r.valor, ...(pct !== null ? { pct: Math.round(pct) } : {}) } } : {}), ...(spoiler && texto.trim() ? { spoiler: true } : {}) },
        texto,
        explicito: true,
      });
      if (!feito) throw new Error("sem conta");
      avisar("publicado");
      sair(true);
    } catch {
      setErro(true);
      setEnviando(false);
    }
  }
  return (
    <dialog ref={ref} aria-labelledby="ate-aqui" onCancel={(e) => { e.preventDefault(); sair(false); }} onClick={(e) => { if (e.target === e.currentTarget) sair(false); }}
      className="animate-subir fixed inset-x-0 top-auto bottom-[calc(var(--painel-base,0px)+max(10px,env(safe-area-inset-bottom)))] m-0 mx-auto max-h-[var(--painel-altura,92dvh)] w-[calc(100%-20px)] max-w-[440px] overflow-y-auto overscroll-contain rounded-[36px] p-0 font-sans backdrop:bg-[#1a1014]/45 lg:inset-y-0 lg:my-auto lg:h-fit">
      <div style={estilo} className="p-5">
        <div className="flex items-center gap-4">
          <CapaAuto livro={l} className="w-[60px] flex-none -rotate-[4deg] !rounded-lg shadow-[0_12px_20px_-10px_rgba(20,8,20,.6)] [&>span:last-child]:hidden" />
          <p className="min-w-0 flex-1"><span className="block text-[14px]">{onde}</span><b className={`block leading-none font-semibold tracking-[-.05em] ${r.unidade === "tempo" ? "mt-1 text-[32px]" : "text-[46px]"}`}>{r.unidade === "tempo" ? tempoTexto(r.valor) : r.valor}</b><span className="sr-only">de {tituloLimpo(l.titulo)}</span></p>
          <button type="button" aria-label="fechar" onClick={() => sair(false)} className="grid size-11 flex-none place-items-center self-start rounded-full bg-(--bloco)"><svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
        </div>
        {pct !== null ? (
          <div aria-hidden className="relative mx-2 mt-5 h-[3px] rounded-full bg-current/20"><i className="block h-full rounded-full bg-current" style={{ width: `${pct}%` }} /><span className="absolute top-1/2 -translate-1/2" style={{ left: `${pct}%` }}><Estrela className="size-[18px]" /></span></div>
        ) : null}
        <h2 id="ate-aqui" className="mt-6 !text-[27px] !leading-[1.1] !font-semibold tracking-[-.035em] !text-inherit">até aqui, está <em className="font-accent font-normal">valendo?</em></h2>
        <div role="radiogroup" aria-label="quanto está valendo" className="mt-3 grid grid-cols-4 items-end">
          {VALENDO.map((nome, i) => {
            const on = valendo === i + 1;
            return (
              <button key={nome} type="button" role="radio" aria-checked={on} onClick={() => setValendo(i + 1)} className={`flex min-h-[92px] flex-col items-center justify-end gap-2 rounded-2xl text-[13px] ${on ? "font-semibold" : ""}`}>
                <span className={`grid size-[58px] place-items-center rounded-full transition-[scale,background-color,opacity] duration-200 motion-reduce:transition-none ${on ? "scale-110 bg-[#fffaf0] shadow-[0_8px_18px_-10px_rgba(20,8,20,.6)]" : valendo ? "bg-(--bloco) opacity-60" : "bg-(--bloco)"}`}><EstrelaDaResposta nivel={i + 1} className="size-9" /></span>
                {nome}
              </button>
            );
          })}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void publicar(); }} className="mt-4 flex items-end gap-1 rounded-[30px] bg-(--bloco) p-1.5 pl-5">
          <textarea aria-label="conta o porquê, se quiser" rows={1} maxLength={600} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="conta o porquê, se quiser" className="my-3 max-h-28 min-w-0 flex-1 resize-none bg-transparent text-[16px] leading-snug !outline-none [field-sizing:content] placeholder:text-current/60" />
          <button type="submit" disabled={!valendo || enviando} className={`flex h-12 flex-none items-center justify-center rounded-full bg-(--tinta) text-[14px] font-semibold text-(--sobre) transition-[padding,opacity] ${valendo ? "px-5" : "w-12 opacity-45"}`}>{valendo ? (enviando ? "publicando…" : "publicar") : <Estrela className="size-6" />}{valendo ? null : <span className="sr-only">publicar</span>}</button>
        </form>
        <div className="mt-2 flex items-center justify-between text-[14px]">
          <button type="button" aria-pressed={spoiler} onClick={() => setSpoiler(!spoiler)} className={`-ml-2 flex min-h-11 items-center gap-2 rounded-full px-3 ${spoiler ? "bg-(--bloco) font-semibold" : ""}`}><Cadeado className="size-4" />tem spoiler</button>
          <button type="button" onClick={() => sair(false)} className="-mr-2 min-h-11 px-2 font-semibold">agora não</button>
        </div>
        {erro ? <p role="alert" className="text-[13px] font-semibold">não deu para publicar agora. tente de novo.</p> : null}
      </div>
    </dialog>
  );
}
