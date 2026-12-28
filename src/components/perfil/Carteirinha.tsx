"use client";

import { CapaAuto } from "@/components/CapaAuto";
import { avisar } from "@/lib/aviso";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ALTURA, Painel } from "@/components/compartilhar/Painel";
import { CORES_DO_TEMA } from "@/components/compartilhar/paletas";
import { coresDaCarteirinha } from "@/lib/carteirinha";
import { ArteCarta } from "@/components/entrelinhas/Carta";
import { nomeDaCarta, type CartaId, type Forma } from "@/lib/entrelinhas";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
import type { LivroSalvo } from "@/lib/perfil-store";
import styles from "./carteirinha.module.css";
import { tituloLimpo } from "@/lib/titulo-limpo";

/*
 * A carteirinha do leitor, no topo do perfil. Na frente: foto, nome, frase e os
 * números de todo o histórico. Tocar vira: a citação e os gostos.
 */

function Foto({ foto, nome, tamanho, cor = "#75132c", fundo = "#fffefa" }: { foto: string | null; nome: string; tamanho: number; cor?: string; fundo?: string }) {
  return (
    <span className="block flex-none overflow-hidden rounded-full" style={{ width: tamanho, height: tamanho, color: cor, background: fundo }}>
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

const face = "flex min-w-0 flex-col rounded-[16px] p-5";

type Pessoa = { nome: string; foto: string | null; frase: string; tema: string; capaImagem?: string | null; capaPosY?: number; favoritos: LivroSalvo[]; tratamento?: string | null };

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
].filter((x) => x.v !== "0");

/** o conteúdo da frente; serve também de prévia ao escolher a cor */
export function Frente({ p, escuro, sub, proprio, estatica, toque, historico, acao, onCompartilhar }: {
  p: Pessoa;
  escuro: boolean;
  sub?: ReactNode;
  proprio?: boolean;
  estatica?: boolean;
  toque?: ReactNode;
  historico?: Historico;
  /** ação da frente interativa, nunca da prévia estática */
  acao?: ReactNode;
  onCompartilhar?: () => void;
}) {
  const c = coresDaCarteirinha(p.tema, escuro);
  const cor = c.frente;
  const Nome = estatica ? "p" : "h1";
  // na prévia estática só aparecem favoritos quando vêm de propósito (como no passeio)
  const favoritos = (p.favoritos ?? []).slice(0, 4);
  const temFavoritos = favoritos.length > 0;
  const temAcao = !proprio && !estatica && !!acao;
  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-[16px]" style={{ background: p.capaImagem ? cor.fundo : `linear-gradient(${c.capa} 40px, ${cor.fundo} 40px)`, color: cor.texto }}>
      <FaixaDaCapa p={p} cor={c.capa} className={estatica ? "h-[64px] flex-none" : p.capaImagem ? styles.capaPerfil : styles.capaLisa} />
      {c.estrela ? (
        <svg aria-hidden viewBox="0 0 40 40" className="pointer-events-none absolute -right-[46px] -bottom-[62px] size-[240px]" style={{ fill: c.estrela }}>
          <polygon points="20,1 24,12 35,8 30,19 39,25 26,27 28,39 20,31 12,39 14,27 1,25 10,19 5,8 16,12" />
        </svg>
      ) : null}
      {toque}
      {toque ? (
        <span aria-hidden className={`pointer-events-none absolute top-3 right-3 flex h-8 items-center gap-2 rounded-full ${c.estrela && !p.capaImagem ? "bg-white/15" : "bg-black/45"} px-3 text-[13px] font-semibold text-white`}><IconeVirar tamanho={14} className="flex-none" />virar</span>
      ) : null}
      {onCompartilhar && !estatica ? (
        <button type="button" aria-label="compartilhar meu cartão" onClick={onCompartilhar} className={`absolute top-3 right-[92px] z-10 grid size-8 place-items-center rounded-full ${c.estrela && !p.capaImagem ? "bg-white/15" : "bg-black/45"} text-white after:absolute after:-inset-1.5`}>
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V4M8 8l4-4 4 4M5 12v8h14v-8" /></svg>
        </button>
      ) : null}
      <div className={estatica ? "pointer-events-none relative flex flex-none flex-col items-center px-5 pb-4 text-center [&_a]:pointer-events-auto" : `pointer-events-none relative flex-none ${styles.conteudoPerfil} ${temFavoritos ? styles.comFavoritos : ""} [&_a]:pointer-events-auto`}>
        <div className={estatica ? "flex w-full flex-col items-center" : styles.identidadeHistorico}>
          <div className={estatica ? "flex flex-col items-center" : styles.identidade}>
            <span className={estatica ? "-mt-10 block w-fit flex-none rounded-full p-1" : styles.molduraFoto} style={{ background: cor.fundo }}>
              <Foto foto={p.foto} nome={p.nome} tamanho={estatica ? 64 : 84} cor={c.primaria} fundo={c.avatar} />
            </span>
            <div className={estatica ? "text-center" : `${styles.textosPerfil} ${temAcao ? styles.textosComAcao : ""}`}>
              <Nome className="mt-2 text-[22px] leading-[1.15] font-medium tracking-[-.025em] break-words">{p.nome || "seu nome"}</Nome>
              {temAcao ? <span data-acao-seguir-na-frente className="pointer-events-auto flex flex-none self-start" style={{ ["--acc" as string]: cor.acento, ["--papel" as string]: cor.fundo }}>{acao}</span> : null}
              <div className="text-[13px] opacity-80">{sub}</div>
              <div className="mt-2" style={{ color: cor.acento }}>
                {p.frase ? <p className="font-revista text-[15px] leading-[1.3] break-words">{p.frase}</p> : proprio && !estatica && temFavoritos ? <Link href="/perfil/editar" className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold"><svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="flex-none"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" /></svg>escreva uma frase sua</Link> : null}
              </div>
            </div>
          </div>
          {historico && indicadores(historico).length ? (
            <dl className={`grid w-full auto-cols-fr grid-flow-col border-t ${estatica ? "mt-3 max-w-[420px] pt-3" : styles.historico}`} style={{ borderColor: `${cor.texto}1a` }}>
              {indicadores(historico).map((x, i) => (
                <div key={x.r} className="flex min-w-0 flex-col-reverse items-center px-1 text-center" style={i ? { borderLeft: `1px solid ${cor.texto}14` } : undefined}>
                  <dt className="text-[11px] tracking-wide opacity-60">{x.r}</dt>
                  <dd className={`font-revista leading-none tabular-nums ${estatica ? "text-[22px]" : styles.numero}`} style={{ color: cor.acento }}>{x.v}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
        {temFavoritos ? (
          <div className={estatica ? "mt-3 w-full max-w-[420px] border-t pt-3" : styles.favoritos} style={{ borderColor: `${cor.texto}1a` }}>
            <p className="mb-2 text-[11px] tracking-[.2em] uppercase opacity-60">favoritos em destaque</p>
            <ul className={styles.capas} data-quantidade={favoritos.length}>
              {favoritos.map((l) => (
                <li key={l.id} aria-label={estatica ? tituloLimpo(l.titulo) : undefined} className={styles.livroFavorito}>
                  {estatica ? <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full" /> : (
                    <Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)} className="pointer-events-auto block w-full">
                      <CapaAuto livro={l} cor={corDoLivro(l.id)} className="w-full" />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : proprio && !estatica ? (
          <div className="border-t pt-2 text-center" style={{ borderColor: `${cor.texto}1a` }}>
            <Link href="/perfil/favoritos" className="inline-flex min-h-9 items-center gap-1 text-[12px] font-semibold" style={{ color: cor.acento }}>+ escolher seus 4 favoritos</Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Carteirinha({ p, escuro, proprio, sub, citacao, dados, historico, onCitacao, carta, acao, onCompartilhar }: {
  p: Pessoa;
  escuro: boolean;
  proprio: boolean;
  sub: ReactNode;
  acao?: ReactNode;
  citacao?: { texto: string; livro?: string; autor?: string } | null;
  historico: Historico;
  carta?: { id: CartaId; forma?: Forma | null; href: string };
  /** as linhas do verso */
  dados: { rotulo: string; valor: ReactNode }[];
  /** no seu perfil: escolher ou trocar a citação */
  onCitacao?: () => void;
  /** no seu perfil: o ícone de compartilhar, ao lado do "virar" */
  onCompartilhar?: () => void;
}) {
  const [virada, setVirada] = useState(false);
  const verso = coresDaCarteirinha(p.tema, escuro).verso;
  const toque = (rotulo: string) => <button type="button" aria-label={rotulo} onClick={() => setVirada((v) => !v)} className="absolute inset-0 z-0 rounded-[16px]" />;
  return (
    <section aria-label={`carteirinha de ${p.nome}`} className={styles.perfilContainer}>
      <div className={styles.cartao} data-virada={virada}>
        <div inert={virada} className={`grid ${styles.lado} ${styles.frente}`}>
          <Frente p={p} escuro={escuro} sub={sub} proprio={proprio} historico={historico} acao={acao} toque={toque("ver o verso da carteirinha")} onCompartilhar={onCompartilhar} />
        </div>
        <div inert={!virada} className={`relative overflow-hidden ${face} ${styles.lado} ${styles.verso}`} style={{ background: verso.fundo, color: verso.texto }}>
          {toque("ver a frente da carteirinha")}
          <span aria-hidden className="pointer-events-none absolute top-3 right-3 flex h-8 items-center gap-2 rounded-full px-3 text-[13px] font-semibold backdrop-blur-sm" style={{ background: `${verso.texto}1f` }}><IconeVirar tamanho={14} className="flex-none" />virar</span>
          <div className={`pointer-events-none relative flex flex-1 items-center justify-center [&_a]:pointer-events-auto [&_button]:pointer-events-auto ${styles.versoInterior}`}>
            <div className={`${styles.versoConteudo} ${carta ? styles.versoComCarta : ""}`}>
              <div className={styles.textosVerso}>
              <div className={styles.citacao}>
                <span className="text-[11px] tracking-[.34em] uppercase" style={{ color: verso.acento }}>{p.tratamento === "f" ? "a leitora" : "o leitor"}</span>
                <div className="mt-3">
                  {citacao ? (
                    <blockquote>
                      <span aria-hidden className="block font-revista text-[44px] leading-[.6]" style={{ color: verso.acento }}>“</span>
                      <p className={`font-revista leading-[1.28] break-words ${citacao.texto.length > 110 ? "text-[17px]" : citacao.texto.length > 60 ? "text-[20px]" : "text-[28px]"}`}>{citacao.texto.replace(/^["“”'«]+|["“”'»]+$/g, "")}</p>
                      <footer className="mt-3 text-[12px] leading-snug" style={{ color: verso.acento }}>{[citacao.autor, citacao.livro].filter(Boolean).join(" · ")}</footer>
                    </blockquote>
                  ) : (
                    <p className="font-revista text-[17px] leading-[1.3]" style={{ color: verso.acento }}>guarde aqui uma frase que marcou uma leitura sua</p>
                  )}
                  {onCitacao ? <button type="button" onClick={onCitacao} className="min-h-9 text-[12px] font-semibold underline underline-offset-4" style={{ color: verso.acento }}>{citacao ? "trocar citação" : "escolher uma citação"}</button> : null}
                </div>
              </div>
              {dados.length ? (
                <dl className={`${styles.dadosVerso} border-t pt-3 text-left text-[13px] leading-snug`} style={{ borderColor: `${verso.acento}55` }}>
                  {dados.map((d) => (
                    <div key={d.rotulo} className="min-w-0">
                      <dt className="text-[11px] tracking-wide uppercase" style={{ color: verso.acento }}>{d.rotulo}</dt>
                      <dd className="break-words">{d.valor}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              </div>
              {carta ? (
                <Link href={carta.href} aria-label={`ver carta literária: ${nomeDaCarta(carta.id, carta.forma)}`} className={styles.cartaLiteraria} style={{ borderColor: `${verso.acento}55` }}>
                  <span className="text-[11px] tracking-[.2em] uppercase" style={{ color: verso.acento }}>carta literária</span>
                  <ArteCarta carta={carta.id} forma={carta.forma} largura={200} decorativa className={styles.arteCarta} />
                  <span className="text-[12px] underline underline-offset-4">{nomeDaCarta(carta.id, carta.forma)}</span>
                </Link>
              ) : proprio ? (
                <Link href="/nas-entrelinhas" className="mx-auto inline-flex min-h-10 items-center text-[12px] font-semibold underline underline-offset-4" style={{ color: verso.acento }}>descobrir minha carta literária</Link>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** a carteirinha como imagem, para o story ou o post */
export function CompartilharCarteirinha({ p, usuario, historico, fechar, convite = false }: { p: Pessoa; usuario: string; historico: Historico; fechar: () => void; /** a carteirinha como convite para o app, com texto e link */ convite?: boolean }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [copiado, setCopiado] = useState(false);
  const link = typeof window === "undefined" ? "" : `${window.location.origin}/u/${usuario}`;
  const mensagem = `vem ler comigo no bookside! me segue lá: @${usuario} ${link}`;
  async function copiarConvite() {
    try {
      await navigator.clipboard.writeText(mensagem);
      avisar("recado copiado");
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      /* sem permissão para copiar */
    }
  }
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    caixa.current?.focus({ preventScroll: true });
    const overflowAntes = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", esc);
    return () => {
      document.documentElement.style.overflow = overflowAntes;
      window.removeEventListener("keydown", esc);
      antes?.focus({ preventScroll: true });
    };
  }, [fechar]);
  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col justify-end font-sans lg:flex-row">
      <button type="button" aria-label="Fechar compartilhar" tabIndex={-1} onClick={fechar} className="absolute inset-0 bg-black/40" />
      <div ref={caixa} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Compartilhar a carteirinha" className="relative flex max-h-[calc(100dvh_-_env(safe-area-inset-top,0px)_-_12px)] w-full animate-subir flex-col overflow-y-auto rounded-t-3xl bg-creme px-5 pb-[env(safe-area-inset-bottom)] text-ameixa outline-none lg:h-full lg:max-h-full lg:max-w-[440px] lg:rounded-none">
        <header className="flex flex-none items-center justify-between gap-3 pt-2">
          <h2 className="text-[22px] font-bold tracking-[-.02em]">{convite ? "convidar alguém" : "compartilhar"}</h2>
          <button type="button" onClick={fechar} className="min-h-11 text-[15px] font-semibold text-bordo">fechar</button>
        </header>
        {convite ? (
          <div className="mt-2 rounded-2xl border border-linha bg-creme-quente p-4">
            <p className="text-[13px] leading-snug text-cinza">a sua carteirinha vai como imagem, junto com este recado:</p>
            <p className="mt-2 text-[15px] leading-snug">vem ler comigo no bookside! me segue lá: <b className="text-bordo">@{usuario}</b> <span className="break-all text-bordo underline">{link}</span></p>
            <button type="button" onClick={copiarConvite} className="mt-3 min-h-10 w-full rounded-full border border-linha text-[15px] font-semibold text-bordo">{copiado ? "recado copiado ✓" : "copiar só o recado com o link"}</button>
          </div>
        ) : null}
        <Painel
          mensagem={convite ? mensagem : undefined}
          nome="carteirinha"
          versao={[p.nome, p.frase, p.tema, p.capaImagem?.length, historico.livros, historico.paginas, historico.resenhas].join("|")}
          corInicial={CORES_DO_TEMA[0]}
          capaDepoisDoBranco
          corDaCapa={coresDaCarteirinha(p.tema, false).primaria}
          escala={0.94}
          arte={({ ref, pal, formato }) => {
            const story = formato === "story";
            const cc = coresDaCarteirinha(p.tema, false);
            const c = cc.frente;
            return (
              <div ref={ref} style={{ width: 360, height: ALTURA[formato], boxSizing: "border-box", padding: story ? "42px 26px 42px" : "24px 26px 22px", overflow: "hidden", background: pal.fundo, color: pal.texto, fontFamily: "var(--font-sans)", textAlign: "left", display: "flex", flexDirection: "column", justifyContent: "flex-start", gap: 16 }}>
                <div style={{ marginTop: story ? "auto" : 0, marginBottom: story ? "auto" : 0, borderRadius: 18, overflow: "hidden", background: c.fundo, color: c.texto, boxShadow: "0 18px 30px -18px rgba(0,0,0,.45)" }}>
                  <div style={{ height: story ? 150 : 74, backgroundSize: "cover", ...(p.capaImagem ? { backgroundImage: `url("${p.capaImagem}")`, backgroundPosition: `center ${p.capaPosY ?? 50}%` } : { background: cc.capa }) }} />
                  <div style={{ padding: "0 18px 18px" }}>
                    <div style={{ marginTop: -34, width: 68, padding: 4, borderRadius: "50%", background: c.fundo, boxSizing: "border-box" }}><Foto foto={p.foto} nome={p.nome} tamanho={60} /></div>
                    <div style={{ marginTop: 6, fontSize: story ? 27 : 23, fontWeight: 500, letterSpacing: "-.025em", lineHeight: 1.15 }}>{p.nome}</div>
                    <div style={{ fontSize: 13 }}>@{usuario}</div>
                    {p.frase ? <div style={{ fontFamily: "var(--font-sans)", marginTop: 10, fontSize: p.frase.length > 70 ? 17 : story ? 22 : 19, lineHeight: 1.3, color: c.acento }}>{p.frase}</div> : null}
                    <div style={{ marginTop: story ? 22 : 14, display: "flex", flexWrap: "wrap", rowGap: 12, marginInline: -6 }}>
                      {indicadores(historico).map((x, i) => (
                        <div key={x.r} style={{ flex: "1 0 max-content", boxSizing: "border-box", paddingInline: 8, textAlign: "center", borderLeft: i ? `1px solid ${c.texto}26` : undefined }}>
                          <div style={{ height: story ? 28 : 24, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                            <div className="font-revista" style={{ fontSize: story ? 28 : 24, lineHeight: 1, color: c.acento, whiteSpace: "nowrap" }}>{x.v}</div>
                          </div>
                          <div style={{ marginTop: 4, fontSize: 11, whiteSpace: "nowrap" }}>{x.r}</div>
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

