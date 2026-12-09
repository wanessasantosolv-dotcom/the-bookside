"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CapaAuto } from "@/components/CapaAuto";
import { ALTURA, Painel } from "@/components/compartilhar/Painel";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Capa } from "@/components/story/Stories";
import { CORES_CARTEIRINHA, corDaCarteirinha, IDS_CARTEIRINHA } from "@/lib/carteirinha";
import type { LivroSalvo, PadraoCapa } from "@/lib/perfil-store";

/*
 * A carteirinha do leitor, no topo do perfil. Na frente: foto, nome, frase e
 * favoritos. Tocar vira: a citação, os gostos e os números do ano.
 */

type Pessoa = { nome: string; foto: string | null; frase: string; capa: PadraoCapa; favoritos: LivroSalvo[] };

function Foto({ foto, nome, tamanho }: { foto: string | null; nome: string; tamanho: number }) {
  return (
    <span className="block flex-none overflow-hidden rounded-full bg-[#fffefa] text-[#75132c]" style={{ width: tamanho, height: tamanho }}>
      {foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={foto} alt="" className="size-full object-cover object-[50%_30%]" />
      ) : (
        <span className="grid size-full place-items-center font-revista leading-none" style={{ fontSize: tamanho * 0.46 }}>{(nome || "?").charAt(0).toLowerCase()}</span>
      )}
    </span>
  );
}

function IconeVirar() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="flex-none self-start">
      <path d="M4 12a8 8 0 0 1 13.700-5.600L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.700 5.600L4 15M4 20v-5h5" />
    </svg>
  );
}

const face = "flex min-w-0 flex-col justify-between gap-5 rounded-[18px] p-5";

/** o conteúdo da frente; serve também de prévia ao escolher a cor */
export function Frente({ p, escuro, sub, proprio, estatica, toque }: { p: Pessoa; escuro: boolean; sub?: ReactNode; proprio?: boolean; estatica?: boolean; toque?: ReactNode }) {
  const c = CORES_CARTEIRINHA[corDaCarteirinha(p.capa)];
  const cor = escuro ? c.frenteEscura : c.frente;
  // até quatro, capas grandes; com cinco ou seis, elas diminuem para caber na mesma linha
  const Nome = estatica ? "p" : "h1";
  const vagas = Math.max(4, p.favoritos.length);
  return (
    <div className={`relative min-h-[316px] ${face}`} style={{ background: cor.fundo, color: cor.texto }}>
      {toque}
      <div className="pointer-events-none relative flex items-center gap-3.5 [&_a]:pointer-events-auto">
        <Foto foto={p.foto} nome={p.nome} tamanho={68} />
        <div className="min-w-0 flex-1">
          <Nome className="text-[24px] leading-[1.15] font-medium tracking-[-.025em] break-words">{p.nome || "seu nome"}</Nome>
          {sub}
        </div>
        {toque ? <span style={{ color: cor.acento }}><IconeVirar /></span> : null}
      </div>
      <div className="pointer-events-none relative [&_a]:pointer-events-auto" style={{ color: cor.acento }}>
        {p.frase ? <p className="font-revista text-[20px] leading-[1.3] break-words">{p.frase}</p> : proprio && !estatica ? <Link href="/perfil/editar" className="inline-flex min-h-11 items-center text-[15px] font-semibold">escreva uma frase sua</Link> : null}
      </div>
      <ul aria-label="favoritos" className="pointer-events-none relative grid gap-2 [&_a]:pointer-events-auto" style={{ gridTemplateColumns: `repeat(${vagas}, minmax(0, 1fr))` }}>
        {p.favoritos.map((l) => {
          const capa = <CapaAuto livro={l} className="aspect-[2/3] w-full [&>span:last-child]:hidden" />;
          return <li key={l.id}>{estatica ? capa : <Link href={`/livro/${l.id}`} aria-label={`${l.titulo}, de ${l.autor}`} className="block">{capa}</Link>}</li>;
        })}
        {proprio && !p.favoritos.length
          ? Array.from({ length: 4 }, (_, i) => (
              <li key={i} aria-hidden={i > 0 || estatica}>
                <Link href="/perfil/favoritos" tabIndex={i || estatica ? -1 : undefined} aria-label="escolher seus favoritos" className="grid aspect-[2/3] place-items-center rounded-[3px] border border-dashed border-current text-[20px]">+</Link>
              </li>
            ))
          : null}
      </ul>
    </div>
  );
}

export function Carteirinha({ p, escuro, proprio, sub, citacao, dados, onCitacao }: {
  p: Pessoa;
  escuro: boolean;
  proprio: boolean;
  sub: ReactNode;
  citacao?: { texto: string; livro?: string; autor?: string } | null;
  /** as linhas do verso */
  dados: { rotulo: string; valor: ReactNode }[];
  /** no seu perfil: escolher ou trocar a citação */
  onCitacao?: () => void;
}) {
  const [virada, setVirada] = useState(false);
  const verso = CORES_CARTEIRINHA[corDaCarteirinha(p.capa)].verso;
  const lado: CSSProperties = { gridArea: "1 / 1", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" };
  const toque = (rotulo: string) => <button type="button" aria-label={rotulo} onClick={() => setVirada((v) => !v)} className="absolute inset-0 rounded-[18px]" />;
  return (
    <section aria-label={`carteirinha de ${p.nome}`} className="[perspective:1400px]">
      <div className="grid transition-transform duration-[600ms] ease-[cubic-bezier(.3,.7,.3,1)] [transform-style:preserve-3d] motion-reduce:transition-none" style={{ transform: virada ? "rotateY(180deg)" : "rotateY(0deg)", gridTemplateColumns: "minmax(0, 1fr)" }}>
        <div inert={virada} className="grid" style={lado}>
          <Frente p={p} escuro={escuro} sub={sub} proprio={proprio} toque={toque("ver o verso da carteirinha")} />
        </div>
        <div inert={!virada} className={`relative ${face}`} style={{ ...lado, transform: "rotateY(180deg)", background: verso.fundo, color: verso.texto }}>
          {toque("ver a frente da carteirinha")}
          <div className="pointer-events-none relative flex gap-3.5 [&_button]:pointer-events-auto">
            <div className="min-w-0 flex-1">
              {citacao ? (
                <blockquote>
                  <p className={`line-clamp-6 font-revista leading-[1.35] break-words ${citacao.texto.length > 130 ? "text-[17px]" : "text-[22px]"}`}>“{citacao.texto.replace(/^["“”'«]+|["“”'»]+$/g, "")}”</p>
                  <footer className="mt-2 text-[13px]" style={{ color: verso.acento }}>{[citacao.autor, citacao.livro].filter(Boolean).join(", ")}</footer>
                </blockquote>
              ) : null}
              {onCitacao ? <button type="button" onClick={onCitacao} className="min-h-11 text-[14px] font-semibold" style={{ color: verso.acento }}>{citacao ? "trocar citação" : "escolher uma citação"}</button> : null}
            </div>
            <span style={{ color: verso.acento }}><IconeVirar /></span>
          </div>
          <dl className="pointer-events-none relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-[18px] gap-y-2 text-[15px] leading-snug [&_a]:pointer-events-auto">
            {dados.map((d) => (
              <div key={d.rotulo} className="contents">
                <dt style={{ color: verso.acento }}>{d.rotulo}</dt>
                <dd className="break-words">{d.valor}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/** as seis cores, para editar o perfil e para o cadastro */
export function EscolherCor({ capa, onMudar }: { capa: PadraoCapa; onMudar: (capa: PadraoCapa) => void }) {
  const atual = corDaCarteirinha(capa);
  return (
    <div role="radiogroup" aria-label="cor da carteirinha" className="flex flex-wrap gap-2">
      {IDS_CARTEIRINHA.map((id) => (
        <button key={id} type="button" role="radio" aria-checked={atual === id} aria-label={CORES_CARTEIRINHA[id].nome} title={CORES_CARTEIRINHA[id].nome} onClick={() => onMudar(`cor-${id}`)} className="grid size-11 place-items-center">
          <span className={`block size-8 rounded-full border border-black/15 ${atual === id ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme" : ""}`} style={{ background: CORES_CARTEIRINHA[id].frente.fundo }} />
        </button>
      ))}
    </div>
  );
}

/** a carteirinha como imagem, para o story ou o post */
export function CompartilharCarteirinha({ p, usuario, fechar }: { p: Pessoa; usuario: string; fechar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    caixa.current?.focus({ preventScroll: true });
    document.documentElement.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", esc);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", esc);
      antes?.focus({ preventScroll: true });
    };
  }, [fechar]);
  const livros = p.favoritos.slice(0, 4);
  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-end font-sans lg:flex-row">
      <button type="button" aria-label="Fechar compartilhar" tabIndex={-1} onClick={fechar} className="absolute inset-0 bg-black/40" />
      <div ref={caixa} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Compartilhar a carteirinha" className="relative flex max-h-full w-full animate-subir flex-col overflow-y-auto rounded-t-3xl bg-creme px-5 pb-[env(safe-area-inset-bottom)] text-ameixa outline-none lg:h-full lg:max-w-[440px] lg:rounded-none">
        <header className="flex flex-none items-center justify-between gap-3 pt-2">
          <h2 className="text-[22px] font-bold tracking-[-.02em]">compartilhar</h2>
          <button type="button" onClick={fechar} className="min-h-11 text-[15px] font-semibold text-bordo">fechar</button>
        </header>
        <Painel
          nome="carteirinha"
          versao={[p.nome, p.frase, ...livros.map((l) => l.id)].join("|")}
          corInicial={CORES_CARTEIRINHA[corDaCarteirinha(p.capa)].imagem}
          escala={0.94}
          arte={({ ref, pal, formato }) => {
            const story = formato === "story";
            // no story as capas vão em duas linhas, maiores
            const largura = story ? 112 : 70;
            return (
              <div ref={ref} style={{ width: 360, height: ALTURA[formato], boxSizing: "border-box", padding: story ? "58px 26px 56px" : "26px 26px 22px", overflow: "hidden", background: pal.fundo, color: pal.texto, fontFamily: "var(--font-sans)", textAlign: "left", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <Foto foto={p.foto} nome={p.nome} tamanho={64} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 24, fontWeight: 500, letterSpacing: "-.025em", lineHeight: 1.15 }}>{p.nome}</div>
                    <div style={{ fontSize: 14 }}>@{usuario}</div>
                  </div>
                </div>
                {p.frase ? <div className="font-revista" style={{ fontSize: p.frase.length > 70 ? 18 : 23, lineHeight: 1.3, color: pal.acento }}>{p.frase}</div> : null}
                <div style={{ display: "flex", flexWrap: "wrap", gap: story ? 14 : 9, width: story ? 238 : 308, alignSelf: story ? "center" : "flex-start" }}>
                  {livros.map((l) => <Capa key={l.id} l={l} largura={largura} sombra={false} />)}
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 22, color: pal.acento }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={pal.escura ? "/brand/wordmark-creme.png" : "/brand/wordmark-bordo.png"} alt="bookside" style={{ height: 20, width: "auto" }} />
                  <Estrela className="size-4" />
                </div>
              </div>
            );
          }}
        />
      </div>
    </div>,
    document.body,
  );
}
