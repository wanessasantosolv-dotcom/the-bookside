"use client";

import Link from "next/link";
import { CapaAuto } from "@/components/CapaAuto";
import { IconeDoClube } from "@/components/clube/Topo";
import { dataCurta, naLeitura, pctDe, totalDe, type Coread } from "@/components/coread/calculos";
import { Avatar } from "@/components/social/Pessoas";
import { diaLocal } from "@/lib/datas";
import { useCapaDoLivro } from "@/lib/catalogo";
import { estiloDaIdentidade, lerIdentidade } from "@/lib/identidade";
import { useModoEscuro } from "@/lib/modo-escuro";
import { nomeDe, type PessoaResumo } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";
import type { Progresso, ResumoClube } from "@/lib/clubes";

/* os cartões de Juntos como eram: capa grande e inclinada, fundo tingido pela capa e a faixa de quem está onde */

function AvataresDoResumo({ pessoas }: { pessoas: (PessoaResumo | null)[] }) {
  return <span aria-hidden className="flex shrink-0 items-center -space-x-2">
    {pessoas.slice(0, 3).map((p, i) => <span key={i} className="rounded-full border-2 border-creme-quente bg-creme-quente"><Avatar pessoa={p} tamanho={20} /></span>)}
    {pessoas.length > 3 ? <span className="grid h-6 min-w-6 place-items-center rounded-full border-2 border-creme-quente bg-creme-quente px-1 text-[11px] font-bold text-bordo">+{pessoas.length - 3}</span> : null}
  </span>;
}

type CorredorResumo = { id: string; pessoa: PessoaResumo | null; nome: string; pct: number | null; rotulo: string; souEu: boolean };

/*
 * Os cards de Juntos têm a capa do livro como protagonista: ela aparece grande e
 * inclinada, e uma versão desfocada dela tinge o fundo. No modo claro o fundo é
 * lavado no creme do app; no escuro, a capa escurecida faz o fundo e o texto fica claro.
 */
function FundoDaCapa({ livro, escuro }: { livro: { id: string; titulo: string; autor: string; capa?: string }; escuro: boolean }) {
  const capa = useCapaDoLivro(livro);
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] [transform:translateZ(0)] [-webkit-mask-image:-webkit-radial-gradient(white,black)]">
      {capa ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={capa} alt="" className={`absolute -inset-10 size-[calc(100%+80px)] max-w-none object-cover blur-[26px] ${escuro ? "brightness-[.5] saturate-[1.2]" : "saturate-[1.1]"}`} />
      ) : null}
      <span className="absolute inset-0" style={{ background: escuro ? "linear-gradient(160deg, rgba(20,10,14,.25), rgba(20,10,14,.55))" : "linear-gradient(160deg, rgba(252,249,242,.72), rgba(252,249,242,.9))" }} />
    </span>
  );
}

/** a faixa de vidro: quem está onde no livro */
function FaixaDeLeitura({ corredores, escuro }: { corredores: CorredorResumo[]; escuro: boolean }) {
  const eu = corredores.find((p) => p.souEu);
  const vidro = escuro ? "bg-white/12 backdrop-blur-md" : "bg-white/70";
  if (corredores.length === 2) {
    return (
      <div className={`grid grid-cols-2 gap-3 rounded-2xl px-3 py-3 ${vidro}`}>
        {corredores.map((p) => (
          <div key={p.id} className="min-w-0">
            <div className="flex justify-between gap-2 text-[12px]"><span className={`truncate ${escuro ? "opacity-85" : "text-cinza"}`}>{p.nome}</span><b className={escuro ? "" : "text-bordo"}>{p.rotulo}</b></div>
            <div className={`mt-2 h-1.5 rounded-full ${escuro ? "bg-white/20" : "bg-linha"}`}><div className={`h-full rounded-full ${escuro ? "bg-white" : "bg-bordo"}`} style={{ width: `${p.pct ?? 0}%` }} /></div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className={`flex items-center gap-3 rounded-2xl px-3 py-3 ${vidro}`}>
      <span className="flex flex-none">{corredores.slice(0, 4).map((p, i) => <span key={p.id} className={`rounded-full border-2 ${escuro ? "border-white/80" : "border-creme-quente"}`} style={{ marginLeft: i ? -8 : 0 }}><Avatar pessoa={p.pessoa} tamanho={22} /></span>)}</span>
      <span className={`relative h-1.5 min-w-0 flex-1 rounded-full ${escuro ? "bg-white/20" : "bg-linha"}`} title={corredores.map((p) => `${p.nome}: ${p.rotulo}`).join(" · ")}>
        {corredores.map((p) => p.pct === null ? null : <i key={p.id} className={`absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_0_2px_#fff] ${p.souEu ? "bg-bordo" : escuro ? "bg-white/70" : "bg-cinza/60"}`} style={{ left: `${p.pct}%` }} />)}
      </span>
      {eu ? <b className={`flex-none text-[12px] ${escuro ? "" : "text-bordo"}`}>você {eu.rotulo}</b> : null}
      <span className="sr-only">{corredores.map((p) => `${p.nome}: ${p.rotulo}`).join("; ")}</span>
    </div>
  );
}

/** os títulos dos cards ficam na Fraunces (a regra global deixaria em Manrope) */
const SERIFA = { fontFamily: "var(--font-fraunces), Georgia, serif" } as const;

const capaGrande = "w-[84px] -rotate-3 rounded-[4px] shadow-[0_14px_24px_-12px_rgba(43,20,32,.6)] sm:w-[92px]";

/** Resumo de leitura: o acompanhamento completo e a conversa ficam dentro. */
export function Dupla({ l, eu, recados }: { l: Coread; eu: string; recados: number }) {
  const escuro = useModoEscuro();
  const total = totalDe(l);
  const minha = l.pessoas.find(p => p.usuario_id === eu);
  const outras = naLeitura(l).filter(p => p.usuario_id !== eu);
  const primeiro = (p: (typeof outras)[number]) => nomeDe(p.pessoa).split(" ")[0];
  const nomes = outras.length > 1 ? `${primeiro(outras[0])} e mais ${outras.length - 1}` : outras.length ? primeiro(outras[0]) : null;
  const titulo = tituloLimpo(l.livro.titulo);
  if (!minha) return null;
  const leitores: CorredorResumo[] = [minha, ...outras].map((p, i) => {
    const pct = p.terminou || total > 0 || p.pagina === 0 ? pctDe(p, total) : null;
    return { id: p.usuario_id, pessoa: p.pessoa, nome: i === 0 ? "você" : primeiro(p), pct, souEu: i === 0, rotulo: pct === null ? `p. ${p.pagina}` : `${pct}%` };
  });

  return (
    <li className="min-w-0">
      <Link href={`/co-read/${l.id}`} className={`relative flex h-full min-h-[236px] flex-col overflow-hidden rounded-[24px] border transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo ${escuro ? "border-white/10 text-[#fbf3ea]" : "border-linha text-ameixa"}`}>
        <FundoDaCapa livro={l.livro} escuro={escuro} />
        <div className="relative flex flex-1 gap-4 p-4">
          <CapaAuto livro={l.livro} className={capaGrande} />
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex min-w-0 items-center gap-2">
              {outras.length ? <AvataresDoResumo pessoas={outras.map(p => p.pessoa)} /> : null}
              <span className={`min-w-0 truncate text-[12px] font-extrabold ${escuro ? "" : "text-bordo"}`}>{nomes ? `você e ${nomes}` : "aguardando companhia"}</span>
            </div>
            <p style={SERIFA} className="mt-3 line-clamp-3 text-[22px] leading-[1.08] font-semibold [overflow-wrap:anywhere]">{titulo}</p>
            <p className={`mt-1 truncate text-[12px] ${escuro ? "opacity-95" : "text-cinza"}`}>{[l.livro.autor, l.prazo ? `até ${dataCurta(l.prazo)}` : ""].filter(Boolean).join(" · ")}</p>
            <span className={`mt-auto self-start rounded-full px-3 py-1 text-[12px] font-bold ${recados > 0 ? "bg-bordo [color:var(--color-creme-quente)]" : escuro ? "bg-white/15" : "bg-white/75 text-bordo"}`}>{recados > 0 ? `${recados} ${recados === 1 ? "recado novo" : "recados novos"}` : "abrir leitura ›"}</span>
          </div>
        </div>
        <div className="relative px-3 pb-3"><FaixaDeLeitura corredores={leitores} escuro={escuro} /></div>
      </Link>
    </li>
  );
}

export function Clube({ c, eu, marcas, pessoas }: { c: ResumoClube; eu: string | null | undefined; marcas: Progresso[] | null; pessoas: Map<string, PessoaResumo> }) {
  const escuro = useModoEscuro();
  const n = c.membros.length;
  const identidade = estiloDaIdentidade(lerIdentidade(c.identidade), escuro);
  const atual = c.lendo;
  const sugestoes = c.sugestoes;
  const tituloLivro = atual ? tituloLimpo(atual.livro.titulo) : null;
  const corredores: CorredorResumo[] = atual && marcas ? c.membros.map(id => {
    const p = marcas.find(m => m.clube_livro_id === atual.id && m.usuario_id === id);
    const total = atual.livro.paginas ?? 0;
    const pct = p?.status === "terminei" ? 100 : !p || p.status === "nao_comecei" ? 0 : p.unidade === "pagina" && p.numero != null && total > 0 ? Math.max(0, Math.min(99, Math.round(p.numero / total * 100))) : null;
    const pessoa = pessoas.get(id) ?? null;
    const rotulo = pct !== null ? `${pct}%` : p?.numero != null ? `${p.unidade === "capitulo" ? "cap." : "p."} ${p.numero}` : "lendo";
    return { id, pessoa, nome: id === eu ? "você" : nomeDe(pessoa).split(" ")[0], pct, rotulo, souEu: id === eu };
  }).sort((a, b) => Number(b.souEu) - Number(a.souEu) || (b.pct ?? -1) - (a.pct ?? -1)) : [];
  const cor = identidade["--club-primary" as keyof typeof identidade] as string | undefined;
  return (
    <li className="min-w-0">
      <Link href={`/clubes/${c.id}`} style={escuro ? { ...identidade, color: "#fbf3ea" } : identidade} className={`relative flex h-full min-h-[236px] flex-col overflow-hidden rounded-[24px] border transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo ${atual ? (escuro ? "border-white/10 text-[#fbf3ea]" : "border-linha text-ameixa") : escuro ? "border-white/10 bg-[color-mix(in_srgb,var(--club-primary)_18%,#171512)] text-[#fbf3ea]" : "border-[color-mix(in_srgb,var(--club-primary)_25%,var(--color-linha))] bg-[color-mix(in_srgb,var(--club-claro)_55%,var(--color-creme-quente))] text-ameixa"}`}>
        {atual ? <FundoDaCapa livro={atual.livro} escuro={escuro} /> : null}
        <div className="relative flex min-w-0 items-center gap-2 px-4 pt-4">
          <span className="flex-none rounded-full border-2 border-white/80"><IconeDoClube foto={c.foto} nome={c.nome} tamanho={24} /></span>
          <span className="min-w-0 flex-1 truncate text-[13px] font-extrabold" style={escuro ? undefined : { color: cor }}>{c.nome}</span>
          <span className={`flex-none text-[12px] ${escuro ? "opacity-95" : "text-cinza"}`}>{n} {n === 1 ? "membro" : "membros"}</span>
        </div>
        {atual ? (
          <>
            <div className="relative flex flex-1 gap-4 px-4 pt-3 pb-4">
              <CapaAuto livro={atual.livro} className={capaGrande} />
              <div className="flex min-w-0 flex-1 flex-col">
                <p style={SERIFA} className="line-clamp-3 text-[22px] leading-[1.08] font-semibold [overflow-wrap:anywhere]">{tituloLivro}</p>
                <p className={`mt-1 truncate text-[12px] ${escuro ? "opacity-95" : "text-cinza"}`}>{atual.livro.autor}</p>
                <span className={`mt-auto self-start rounded-full px-3 py-1 text-[12px] font-bold ${escuro ? "bg-white/15" : "bg-white/75"}`} style={escuro ? undefined : { color: cor }}>{atual.prazo ? (atual.prazo.slice(0, 10) < diaLocal() ? "o prazo passou" : `até ${dataCurta(atual.prazo)}`) : "lendo agora"}</span>
              </div>
            </div>
            <div className="relative px-3 pb-3">
              {corredores.length ? <FaixaDeLeitura corredores={corredores} escuro={escuro} /> : marcas === null ? <p className="px-1 text-[12px] opacity-75">progresso indisponível</p> : null}
            </div>
          </>
        ) : (
          <div className="relative flex flex-1 flex-col px-4 pt-3 pb-4">
            <div className="flex flex-1 items-center gap-4">
              {c.sugeridos.length ? (
                <span aria-hidden className="relative h-[104px] w-[124px] flex-none">
                  {c.sugeridos.slice(0, 3).map((s, i) => (
                    <span key={s.id} className="absolute top-0 w-[58px]" style={{ left: i * 33, top: [8, 0, 10][i], transform: `rotate(${[-8, 1, 9][i]}deg)` }}>
                      <CapaAuto livro={s.livro} className="w-full rounded-[4px] shadow-[0_10px_18px_-10px_rgba(43,20,32,.6)]" />
                    </span>
                  ))}
                </span>
              ) : (
                <span aria-hidden className={`grid size-14 flex-none place-items-center rounded-full ${escuro ? "bg-white/15" : "bg-[var(--club-claro)]"}`} style={escuro ? undefined : { color: cor }}>
                  <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 6C9.5 4.3 6.6 4 4 4.6v13.2c2.6-.6 5.5-.3 8 1.4 2.5-1.7 5.4-2 8-1.4V4.6C17.4 4 14.5 4.3 12 6ZM12 6v13.2"/></svg>
                </span>
              )}
              <div className="min-w-0 flex-1">
                <span className={`inline-block rounded-full px-3 py-1 text-[12px] font-bold ${escuro ? "bg-white/15" : "bg-white/80"}`} style={escuro ? undefined : { color: cor }}>{sugestoes ? (c.escolha === "votacao" ? "votação aberta" : "sugestões abertas") : "sem livro ainda"}</span>
                <p style={SERIFA} className="mt-2 text-[22px] leading-[1.08] font-semibold">{sugestoes ? <>qual vai ser <em className="font-normal" style={escuro ? undefined : { color: cor }}>o próximo?</em></> : <>escolham <em className="font-normal" style={escuro ? undefined : { color: cor }}>o primeiro livro</em></>}</p>
                {sugestoes ? <p className={`mt-1 text-[12px] ${escuro ? "opacity-95" : "text-cinza"}`}>{sugestoes} {sugestoes === 1 ? "sugestão" : "sugestões"}{c.escolha === "votacao" ? ` · ${c.votaram} de ${n} votaram` : ""}</p> : null}
              </div>
            </div>
            <span className={`mt-3 flex h-11 items-center justify-center rounded-full text-[15px] font-extrabold ${escuro ? "bg-[#fbf3ea] text-[#2b2527]" : "text-white"}`} style={escuro ? undefined : { background: cor }}>
              {sugestoes ? (c.escolha === "votacao" ? "votar" : "ver sugestões") : "sugerir um livro"}
            </span>
          </div>
        )}
      </Link>
    </li>
  );
}

type Qual = "leitura" | "publica" | "clube" | "desafio";
const CONVITES: Record<Qual, { chamada: string; destaque: string; texto: string; href: string; capas: string[]; claro: [string, string]; escuro: [string, string] }> = {
  leitura: {
    chamada: "leia", destaque: "junto", texto: "um livro, você e quem convidar", href: "/co-read/novo",
    capas: ["hamnet--maggie-o-farrell", "a-sombra-do-vento--carlos-ruiz-zafon"],
    claro: ["radial-gradient(120% 140% at 100% 0,#dfe0ab,transparent 60%),radial-gradient(120% 120% at 100% 100%,#f1dfd8,transparent 60%),#e8cdb8", "#3a1210"],
    escuro: ["radial-gradient(120% 140% at 100% 0,#b9b055,transparent 60%),radial-gradient(120% 120% at 100% 100%,#d9a0a0,transparent 60%),#d3a382", "#2c0d0c"],
  },
  publica: {
    chamada: "leitura", destaque: "pública", texto: "aberta para quem quiser entrar", href: "/co-read/novo?publica=1",
    capas: ["o-cacador-de-pipas--khaled-hosseini", "o-oceano-no-fim-do-caminho--neil-gaiman", "o-avesso-da-pele--jeferson-tenorio"],
    claro: ["radial-gradient(120% 140% at 100% 0,#d5ebe2,transparent 60%),radial-gradient(120% 120% at 0 100%,#cfd8f2,transparent 60%),#b9d6e8", "#10283c"],
    escuro: ["radial-gradient(120% 140% at 100% 0,#26756e,transparent 60%),radial-gradient(120% 120% at 0 100%,#3b4fa8,transparent 60%),#1d638d", "#f3f6ff"],
  },
  clube: {
    chamada: "comece um", destaque: "clube", texto: "a sua turma lendo o mesmo livro", href: "/clubes/novo",
    capas: ["lendas-lattes--travis-baldree", "o-gato-que-salvava-livros--sosuke-natsukawa"],
    claro: ["radial-gradient(120% 140% at 100% 0,#f8dcc0,transparent 60%),radial-gradient(120% 120% at 0 100%,#f7ecc8,transparent 60%),#f3dc9c", "#3d2408"],
    escuro: ["radial-gradient(120% 140% at 100% 0,#d98a5b,transparent 60%),radial-gradient(120% 120% at 0 100%,#e8d08a,transparent 60%),#dcb253", "#2e1a05"],
  },
  desafio: {
    chamada: "desafio", destaque: "entre amigos", texto: "uma meta para vencer em grupo", href: "/desafios/novo",
    capas: ["hibisco-roxo--chimamanda-ngozi-adichie", "a-vegetariana--han-kang"],
    claro: ["radial-gradient(120% 140% at 100% 0,#f6d6cd,transparent 60%),radial-gradient(120% 120% at 0 100%,#f0d9f0,transparent 60%),#e6bfe6", "#3a1038"],
    escuro: ["radial-gradient(120% 140% at 100% 0,#c22a4d,transparent 60%),radial-gradient(120% 120% at 0 100%,#5a1c9c,transparent 60%),#8a1f9a", "#fff1fb"],
  },
};
const GIROS = ["-rotate-[8deg]", "-ml-4", "-ml-4 rotate-[8deg]"];

/** o convite do que a pessoa ainda não tem: uma faixa baixa na cor das capas, que abre direto a criação */
export function Convite({ qual }: { qual: Qual }) {
  const { chamada, destaque, texto, href, capas, claro, escuro } = CONVITES[qual];
  const [fundo, tinta] = useModoEscuro() ? escuro : claro;
  return (
    <Link href={href} style={{ background: fundo, color: tinta }} className="flex h-full min-h-20 items-center gap-3 rounded-[20px] px-3 py-3 font-sans transition-transform duration-150 active:scale-[.98] motion-reduce:transition-none">
      <span aria-hidden className="flex w-20 flex-none justify-center">
        {capas.map((c, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={c} src={`/capas-semana/${c}.webp`} alt="" loading="lazy" decoding="async" style={{ zIndex: 3 - i }} className={`relative aspect-[2/3] w-9 rounded-[4px] object-cover shadow-[0_8px_14px_-8px_rgba(30,5,15,.6)] ${GIROS[i]}`} />
        ))}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] leading-tight font-semibold">{chamada} <em style={SERIFA} className="italic">{destaque}</em></span>
        <span className="mt-1 block text-[13px] leading-snug opacity-80">{texto}</span>
      </span>
      <svg aria-hidden className="size-4 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg>
    </Link>
  );
}
