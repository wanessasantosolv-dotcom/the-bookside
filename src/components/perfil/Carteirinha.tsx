"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CapaAuto } from "@/components/CapaAuto";
import { ALTURA, Painel } from "@/components/compartilhar/Painel";
import { Capa } from "@/components/story/Stories";
import { coresDaCarteirinha } from "@/lib/carteirinha";
import type { LivroSalvo } from "@/lib/perfil-store";

/*
 * A carteirinha do leitor, no topo do perfil. Na frente: foto, nome, frase e
 * favoritos. Tocar vira: a citação, os gostos e os números do ano.
 */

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

function IconeVirar({ tamanho = 18, className = "flex-none self-start" }: { tamanho?: number; className?: string }) {
  return (
    <svg aria-hidden width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M4 12a8 8 0 0 1 13.700-5.600L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.700 5.600L4 15M4 20v-5h5" />
    </svg>
  );
}

const face = "flex min-w-0 flex-col rounded-[20px] p-5";

type Pessoa = { nome: string; foto: string | null; frase: string; tema: string; capaImagem?: string | null; capaPosY?: number; favoritos: LivroSalvo[] };

/** a capa do perfil no topo da carteirinha: a imagem da pessoa ou, sem ela, um tom mais fundo da cor */
function FaixaDaCapa({ p, cor, className }: { p: Pessoa; cor: string; className: string }) {
  return (
    <div
      aria-hidden
      className={`bg-cover bg-center ${className}`}
      style={p.capaImagem ? { backgroundImage: `url("${p.capaImagem}")`, backgroundPosition: `center ${p.capaPosY ?? 50}%` } : { background: cor }}
    />
  );
}

/** o conteúdo da frente; serve também de prévia ao escolher a cor */
export function Frente({ p, escuro, sub, proprio, estatica, toque, dados }: {
  p: Pessoa;
  escuro: boolean;
  sub?: ReactNode;
  proprio?: boolean;
  estatica?: boolean;
  toque?: ReactNode;
  /** no computador, os gostos aparecem já na frente */
  dados?: { rotulo: string; valor: ReactNode }[];
}) {
  const c = coresDaCarteirinha(p.tema, escuro);
  const cor = c.frente;
  const Nome = estatica ? "p" : "h1";
  const largo = !estatica;
  // até quatro, capas grandes; com cinco ou seis, elas diminuem para caber na mesma linha
  const vagas = Math.max(4, p.favoritos.length);
  return (
    <div className="relative overflow-hidden rounded-[20px]" style={{ background: cor.fundo, color: cor.texto }}>
      <FaixaDaCapa p={p} cor={c.capa} className={estatica ? "h-[84px]" : "h-[120px] lg:h-[170px]"} />
      {toque}
      {toque ? (
        <span aria-hidden className="pointer-events-none absolute top-3 right-3 flex h-8 items-center gap-1.5 rounded-full bg-black/35 px-3 text-[13px] font-semibold text-white backdrop-blur-sm"><IconeVirar tamanho={14} className="flex-none" />virar</span>
      ) : null}
      <div className={`pointer-events-none relative px-5 pb-5 [&_a]:pointer-events-auto ${largo ? "lg:flex lg:items-end lg:gap-10 lg:px-8 lg:pb-7" : ""}`}>
        <div className="min-w-0 flex-1">
          <span className={`-mt-10 block w-fit rounded-full p-1 ${largo ? "lg:-mt-12" : ""}`} style={{ background: cor.fundo }}>
            <Foto foto={p.foto} nome={p.nome} tamanho={largo ? 72 : 64} />
          </span>
          <Nome className={`mt-1.5 text-[24px] leading-[1.15] font-medium tracking-[-.025em] break-words ${largo ? "lg:text-[30px]" : ""}`}>{p.nome || "seu nome"}</Nome>
          {sub}
          <div className="mt-3" style={{ color: cor.acento }}>
            {p.frase ? <p className={`font-revista text-[20px] leading-[1.3] break-words ${largo ? "lg:text-[24px]" : ""}`}>{p.frase}</p> : proprio && !estatica ? <Link href="/perfil/editar" className="inline-flex min-h-11 items-center text-[15px] font-semibold">escreva uma frase sua</Link> : null}
          </div>
          {dados?.length && largo ? (
            <dl className="mt-4 hidden flex-wrap gap-x-8 gap-y-2 text-[14px] lg:flex">
              {dados.map((d) => <div key={d.rotulo}><dt style={{ color: cor.acento }}>{d.rotulo}</dt><dd className="mt-0.5">{d.valor}</dd></div>)}
            </dl>
          ) : null}
        </div>
        <div className={`mt-5 ${largo ? "lg:mt-0 lg:w-[440px] lg:flex-none" : ""}`}>
          {p.favoritos.length || proprio ? <p className="mb-2 text-[12px] font-semibold tracking-[.02em] uppercase" style={{ color: cor.acento }}>favoritos de destaque</p> : null}
        <ul aria-label="favoritos" className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${vagas}, minmax(0, 1fr))` }}>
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
      </div>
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
  const verso = coresDaCarteirinha(p.tema, escuro).verso;
  const lado: CSSProperties = { gridArea: "1 / 1", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" };
  const toque = (rotulo: string) => <button type="button" aria-label={rotulo} onClick={() => setVirada((v) => !v)} className="absolute inset-0 z-0 rounded-[20px]" />;
  return (
    <section aria-label={`carteirinha de ${p.nome}`} className="[perspective:1400px]">
      <div className="grid transition-transform duration-[600ms] ease-[cubic-bezier(.3,.7,.3,1)] [transform-style:preserve-3d] motion-reduce:transition-none" style={{ transform: virada ? "rotateY(180deg)" : "rotateY(0deg)", gridTemplateColumns: "minmax(0, 1fr)" }}>
        <div inert={virada} className="grid" style={lado}>
          <Frente p={p} escuro={escuro} sub={sub} proprio={proprio} dados={dados} toque={toque("ver o verso da carteirinha")} />
        </div>
        <div inert={!virada} className={`relative overflow-hidden ${face}`} style={{ ...lado, transform: "rotateY(180deg)", background: verso.fundo, color: verso.texto }}>
          {toque("ver a frente da carteirinha")}
          <span aria-hidden className="pointer-events-none absolute top-3 right-3 flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold backdrop-blur-sm" style={{ background: `${verso.texto}1f` }}><IconeVirar tamanho={14} className="flex-none" />virar</span>
          <div className="pointer-events-none relative flex flex-1 flex-col justify-center gap-2 py-8 [&_button]:pointer-events-auto">
            <div className="min-w-0 pr-9">
              <svg aria-hidden width="26" height="20" viewBox="0 0 26 20" fill="currentColor" className="mb-2" style={{ color: verso.acento, opacity: 0.55 }}><path d="M0 20V11.6C0 7.6 1.1 4.6 3.3 2.6 5.5.9 8 0 10.9 0l.8 3.4c-2 .5-3.5 1.4-4.5 2.6-1 1.2-1.5 2.7-1.5 4.4h5v9.6H0Zm13.9 0V11.6c0-4 1.1-7 3.3-9C19.4.9 21.9 0 24.8 0l.8 3.4c-2 .5-3.5 1.4-4.5 2.6-1 1.2-1.5 2.7-1.5 4.4h5v9.6h-10.7Z" /></svg>
              {citacao ? (
                <blockquote>
                  <p className={`line-clamp-6 font-revista leading-[1.35] break-words ${citacao.texto.length > 130 ? "text-[17px]" : "text-[22px]"}`}>{citacao.texto.replace(/^["“”'«]+|["“”'»]+$/g, "")}</p>
                  <footer className="mt-2 text-[13px]" style={{ color: verso.acento }}>{[citacao.autor, citacao.livro].filter(Boolean).join(", ")}</footer>
                </blockquote>
              ) : (
                <p className="font-revista text-[19px] leading-[1.35]" style={{ color: verso.acento }}>guarde aqui uma frase que marcou uma leitura sua</p>
              )}
              {onCitacao ? <button type="button" onClick={onCitacao} className="mt-3 min-h-11 text-[14px] font-semibold" style={{ color: verso.acento }}>{citacao ? "trocar citação" : "escolher uma citação"}</button> : null}
            </div>
          </div>
          {dados.length ? (
            <dl className="pointer-events-none relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-[18px] gap-y-2 border-t pt-4 text-[15px] leading-snug [&_a]:pointer-events-auto" style={{ borderColor: `${verso.texto}26` }}>
              {dados.map((d) => (
                <div key={d.rotulo} className="contents">
                  <dt style={{ color: verso.acento }}>{d.rotulo}</dt>
                  <dd className="break-words">{d.valor}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
    </section>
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
          versao={[p.nome, p.frase, p.tema, p.capaImagem?.length, ...livros.map((l) => l.id)].join("|")}
          corInicial="capa"
          corDaCapa={coresDaCarteirinha(p.tema, false).primaria}
          escala={0.94}
          arte={({ ref, pal, formato }) => {
            const story = formato === "story";
            const cc = coresDaCarteirinha(p.tema, false);
            const c = cc.frente;
            const largura = story ? 66 : 54;
            return (
              <div ref={ref} style={{ width: 360, height: ALTURA[formato], boxSizing: "border-box", padding: story ? "64px 26px 58px" : "24px 26px 22px", overflow: "hidden", background: pal.fundo, color: pal.texto, fontFamily: "var(--font-sans)", textAlign: "left", display: "flex", flexDirection: "column", justifyContent: story ? "space-between" : "flex-start", gap: 16 }}>
                {story ? <div className="font-revista" style={{ fontSize: 24, lineHeight: 1.2, color: pal.acento }}>minha carteirinha de leitor</div> : null}
                <div style={{ borderRadius: 18, overflow: "hidden", background: c.fundo, color: c.texto, boxShadow: "0 18px 30px -18px rgba(0,0,0,.45)" }}>
                  <div style={{ height: story ? 150 : 74, backgroundSize: "cover", ...(p.capaImagem ? { backgroundImage: `url("${p.capaImagem}")`, backgroundPosition: `center ${p.capaPosY ?? 50}%` } : { background: cc.capa }) }} />
                  <div style={{ padding: "0 18px 18px" }}>
                    <div style={{ marginTop: -34, width: 68, padding: 4, borderRadius: "50%", background: c.fundo, boxSizing: "border-box" }}><Foto foto={p.foto} nome={p.nome} tamanho={60} /></div>
                    <div style={{ marginTop: 6, fontSize: story ? 27 : 23, fontWeight: 500, letterSpacing: "-.025em", lineHeight: 1.15 }}>{p.nome}</div>
                    <div style={{ fontSize: 13 }}>@{usuario}</div>
                    {p.frase ? <div className="font-revista" style={{ marginTop: 10, fontSize: p.frase.length > 70 ? 17 : story ? 22 : 19, lineHeight: 1.3, color: c.acento }}>{p.frase}</div> : null}
                    <div style={{ marginTop: story ? 20 : 14, display: "flex", gap: 8 }}>{livros.map((l) => <Capa key={l.id} l={l} largura={largura} sombra={false} />)}</div>
                  </div>
                </div>
                <div style={{ marginTop: story ? 0 : "auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 22, color: pal.acento }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img data-fixa src={pal.escura ? "/brand/wordmark-creme.png" : "/brand/wordmark-bordo.png"} alt="bookside" style={{ height: 20, width: "auto" }} />
                  <span style={{ fontSize: 13, fontWeight: 600 }}>me segue: @{usuario}</span>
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
