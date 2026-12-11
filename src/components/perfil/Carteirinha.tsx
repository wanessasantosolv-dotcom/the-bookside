"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ALTURA, Painel } from "@/components/compartilhar/Painel";
import { coresDaCarteirinha } from "@/lib/carteirinha";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
import type { LivroSalvo } from "@/lib/perfil-store";
import styles from "./carteirinha.module.css";

/*
 * A carteirinha do leitor, no topo do perfil. Na frente: foto, nome, frase e os
 * números de todo o histórico. Tocar vira: a citação e os gostos.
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

export type Historico = { livros: number; paginas: number; resenhas: number };

const indicadores = (h: Historico) => [
  { v: h.livros.toLocaleString("pt-BR"), r: h.livros === 1 ? "livro lido" : "livros lidos" },
  { v: h.paginas.toLocaleString("pt-BR"), r: "páginas" },
  { v: h.resenhas.toLocaleString("pt-BR"), r: h.resenhas === 1 ? "resenha" : "resenhas" },
];

/** o conteúdo da frente; serve também de prévia ao escolher a cor */
export function Frente({ p, escuro, sub, proprio, estatica, toque, historico }: {
  p: Pessoa;
  escuro: boolean;
  sub?: ReactNode;
  proprio?: boolean;
  estatica?: boolean;
  toque?: ReactNode;
  historico?: Historico;
}) {
  const c = coresDaCarteirinha(p.tema, escuro);
  const cor = c.frente;
  const Nome = estatica ? "p" : "h1";
  const largo = !estatica;
  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-[20px]" style={{ background: cor.fundo, color: cor.texto }}>
      <FaixaDaCapa p={p} cor={c.capa} className={estatica ? "h-[64px] flex-none" : "min-h-[92px] flex-1 lg:min-h-[110px]"} />
      {toque}
      {toque ? (
        <span aria-hidden className="pointer-events-none absolute top-3 right-3 flex h-8 items-center gap-1.5 rounded-full bg-black/45 px-3 text-[13px] font-semibold text-white"><IconeVirar tamanho={14} className="flex-none" />virar</span>
      ) : null}
      <div className="pointer-events-none relative flex flex-none flex-col items-center px-5 pb-4 text-center [&_a]:pointer-events-auto">
        <span className="-mt-10 block w-fit flex-none rounded-full p-1" style={{ background: cor.fundo }}>
          <Foto foto={p.foto} nome={p.nome} tamanho={largo ? 80 : 64} />
        </span>
        <Nome className="mt-1.5 text-[22px] leading-[1.15] font-medium tracking-[-.025em] break-words">{p.nome || "seu nome"}</Nome>
        <div className="text-[13px] opacity-80">{sub}</div>
        <div className="mt-1.5" style={{ color: cor.acento }}>
          {p.frase ? <p className="font-revista text-[17px] leading-[1.3] break-words">{p.frase}</p> : proprio && !estatica ? <Link href="/perfil/editar" className="inline-flex min-h-11 items-center text-[14px] font-semibold">escreva uma frase sua</Link> : null}
        </div>
        {historico ? (
          <dl className="mt-3 grid w-full max-w-[420px] grid-cols-3 border-t pt-3" style={{ borderColor: `${cor.texto}1a` }}>
            {indicadores(historico).map((x, i) => (
              <div key={x.r} className="flex min-w-0 flex-col-reverse items-center px-1" style={i ? { borderLeft: `1px solid ${cor.texto}14` } : undefined}>
                <dt className="text-[11px] tracking-wide opacity-60">{x.r}</dt>
                <dd className="font-revista text-[22px] leading-none tabular-nums" style={{ color: cor.acento }}>{x.v}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {/* favoritos: capas sempre do mesmo tamanho (1/6 da largura), centralizadas */}
        {p.favoritos?.length && !estatica ? (
          <div className="mt-3 w-full max-w-[420px]">
            <p className="mb-1.5 text-[10px] tracking-[.2em] uppercase opacity-60">favoritos</p>
            <ul className="flex justify-center gap-2">
              {p.favoritos.slice(0, 6).map((l) => (
                <li key={l.id} className="w-[calc((100%-2.5rem)/6)] min-w-0 flex-none"><CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className="w-full" /></li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Carteirinha({ p, escuro, proprio, sub, citacao, dados, historico, onCitacao }: {
  p: Pessoa;
  escuro: boolean;
  proprio: boolean;
  sub: ReactNode;
  citacao?: { texto: string; livro?: string; autor?: string } | null;
  historico: Historico;
  /** as linhas do verso */
  dados: { rotulo: string; valor: ReactNode }[];
  /** no seu perfil: escolher ou trocar a citação */
  onCitacao?: () => void;
}) {
  const [virada, setVirada] = useState(false);
  const verso = coresDaCarteirinha(p.tema, escuro).verso;
  const toque = (rotulo: string) => <button type="button" aria-label={rotulo} onClick={() => setVirada((v) => !v)} className="absolute inset-0 z-0 rounded-[20px]" />;
  return (
    <section aria-label={`carteirinha de ${p.nome}`} className="[perspective:1400px]">
      <div className={styles.cartao} data-virada={virada}>
        <div inert={virada} className={`grid ${styles.lado} ${styles.frente}`}>
          <Frente p={p} escuro={escuro} sub={sub} proprio={proprio} historico={historico} toque={toque("ver o verso da carteirinha")} />
        </div>
        <div inert={!virada} className={`relative overflow-hidden ${face} ${styles.lado} ${styles.verso}`} style={{ background: verso.fundo, color: verso.texto }}>
          {toque("ver a frente da carteirinha")}
          <span aria-hidden className="pointer-events-none absolute top-3 right-3 flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold backdrop-blur-sm" style={{ background: `${verso.texto}1f` }}><IconeVirar tamanho={14} className="flex-none" />virar</span>
          <div className="pointer-events-none relative flex flex-1 items-center justify-center py-1 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
            {/* a carta: moldura dourada dupla, cantos, citação grande e os dados como legenda */}
            <div className="flex min-h-[290px] w-full max-w-[320px] flex-col">
              <div className="flex flex-1 flex-col items-center justify-between px-3 py-3 text-center">
                <span className="text-[10px] tracking-[.34em] uppercase" style={{ color: verso.acento }}>a leitora</span>
                <div className="my-2">
                  {citacao ? (
                    <blockquote>
                      <span aria-hidden className="block font-revista text-[44px] leading-[.6]" style={{ color: verso.acento }}>“</span>
                      <p className={`font-revista leading-[1.28] break-words ${citacao.texto.length > 110 ? "text-[17px]" : citacao.texto.length > 60 ? "text-[20px]" : "text-[25px]"}`}>{citacao.texto.replace(/^["“”'«]+|["“”'»]+$/g, "")}</p>
                      <footer className="mt-2.5 text-[12px] leading-snug" style={{ color: verso.acento }}>{[citacao.autor, citacao.livro].filter(Boolean).join(" · ")}</footer>
                    </blockquote>
                  ) : (
                    <p className="font-revista text-[18px] leading-[1.3]" style={{ color: verso.acento }}>guarde aqui uma frase que marcou uma leitura sua</p>
                  )}
                  {onCitacao ? <button type="button" onClick={onCitacao} className="min-h-9 text-[12px] font-semibold underline underline-offset-4" style={{ color: verso.acento }}>{citacao ? "trocar citação" : "escolher uma citação"}</button> : null}
                </div>
                {dados.length ? (
                  <dl className="grid w-full grid-cols-2 gap-x-3 gap-y-1.5 border-t pt-2.5 text-left text-[12.5px] leading-snug" style={{ borderColor: `${verso.acento}55` }}>
                    {dados.map((d) => (
                      <div key={d.rotulo} className="min-w-0">
                        <dt className="text-[10px] tracking-wide uppercase" style={{ color: verso.acento }}>{d.rotulo}</dt>
                        <dd className="break-words">{d.valor}</dd>
                      </div>
                    ))}
                  </dl>
                ) : <span aria-hidden className="text-[12px] tracking-[.2em]" style={{ color: verso.acento }}>✦ ✦ ✦</span>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** a carteirinha como imagem, para o story ou o post */
export function CompartilharCarteirinha({ p, usuario, historico, fechar }: { p: Pessoa; usuario: string; historico: Historico; fechar: () => void }) {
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
          versao={[p.nome, p.frase, p.tema, p.capaImagem?.length, historico.livros, historico.paginas, historico.resenhas].join("|")}
          corInicial="capa"
          corDaCapa={coresDaCarteirinha(p.tema, false).primaria}
          escala={0.94}
          arte={({ ref, pal, formato }) => {
            const story = formato === "story";
            const cc = coresDaCarteirinha(p.tema, false);
            const c = cc.frente;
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
                    <div style={{ marginTop: story ? 22 : 14, display: "flex" }}>
                      {indicadores(historico).map((x, i) => (
                        <div key={x.r} style={{ flex: 1, textAlign: "center", borderLeft: i ? `1px solid ${c.texto}26` : undefined }}>
                          <div className="font-revista" style={{ fontSize: story ? 28 : 24, lineHeight: 1, color: c.acento }}>{x.v}</div>
                          <div style={{ marginTop: 4, fontSize: 11 }}>{x.r}</div>
                        </div>
                      ))}
                    </div>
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
