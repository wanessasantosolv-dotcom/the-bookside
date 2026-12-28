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

/** as estrelas dos banners de "ainda não tem nada": cada convite com a sua arte */
export function ArteDoBanner({ qual }: { qual: "leitura" | "publica" | "clube" | "desafio" }) {
  const estrela = (cx: number, cy: number, r: number, fill: string, pontas = 8, opacity = 1) => {
    const pts = Array.from({ length: pontas * 2 }, (_, i) => {
      const a = (Math.PI * i) / pontas - Math.PI / 2, rr = i % 2 ? r * 0.38 : r;
      return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
    }).join(" ");
    return <polygon key={`${cx}${cy}`} points={pts} fill={fill} opacity={opacity} />;
  };
  return (
    <svg aria-hidden viewBox="0 0 160 120" className="pointer-events-none absolute right-0 bottom-0 h-full max-h-[150px] w-auto" fill="none">
      {qual === "leitura" ? <>{estrela(128, 38, 34, "#EE6F9A", 9)}{estrela(78, 86, 20, "#711427", 8)}{estrela(88, 30, 9, "#FFF4D6", 4, 0.9)}</> : null}
      {qual === "publica" ? <>
        <path d="M30 104 52 84 90 62 126 44 142 26" stroke="#5B7BD6" strokeWidth="1.2" opacity=".7" />
        {estrela(142, 26, 11, "#FFF1C9", 4)}{estrela(126, 44, 8, "#FFF1C9", 4, 0.8)}{estrela(90, 62, 10, "#711427", 8)}{estrela(52, 84, 8, "#5B7BD6", 4)}{estrela(30, 104, 5, "#711427", 8)}
        {estrela(140, 96, 30, "#B8C7EE", 9, 0.65)}
      </> : null}
      {qual === "clube" ? <>{estrela(124, 44, 30, "#711427", 8, 0.9)}{estrela(86, 92, 14, "#FFF4D6", 4)}{estrela(146, 100, 8, "#711427", 4, 0.6)}</> : null}
      {qual === "desafio" ? <>
        {estrela(126, 40, 28, "#FBDB91", 8)}{estrela(150, 14, 7, "#F4B6C6", 4)}
        {[[116, 80, 3.2], [104, 92, 3.2], [92, 102, 3.2], [80, 110, 3.2]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#F4B6C6" />)}
      </> : null}
    </svg>
  );
}

/** o cartão de quem ainda não tem nada naquela seção (e o dos desafios) */
export function Convite({ cor, qual, chamada, destaque, texto, href, botao, segundo }: { cor: "bordo" | "manteiga" | "rosa" | "azul"; qual: "leitura" | "publica" | "clube" | "desafio"; chamada: string; destaque: string; texto: string; href: string; botao: string; segundo?: { href: string; nome: string } }) {
  const escuro = useModoEscuro();
  const tons = {
    bordo: { fundo: "inverso bg-bordo text-creme", botao: "bg-manteiga text-[#3b0716]", destaque: "text-manteiga" },
    manteiga: { fundo: "bg-manteiga text-[#3b0716]", botao: "bg-bordo text-creme", destaque: "text-bordo" },
    azul: { fundo: "bg-[#DFE6F5] text-[#283A67]", botao: "bg-bordo text-creme", destaque: "text-[#283A67]" },
    rosa: { fundo: "bg-rosa-claro text-[#3b0716]", botao: "bg-bordo text-creme", destaque: "text-bordo" },
    escuro: { fundo: "bg-creme-quente text-tinta", botao: "bg-bordo text-creme", destaque: "text-bordo" },
  } as Record<string, { fundo: string; botao: string; destaque: string }>;
  const tom = tons[escuro ? "escuro" : cor];
  return (
    <div className={`relative flex min-h-[150px] flex-col gap-2 overflow-hidden rounded-[24px] p-4 font-sans ${tom.fundo}`}>
      <ArteDoBanner qual={qual} />
      <p className="relative text-[20px] leading-[1.25] font-semibold">{chamada} <em style={SERIFA} className={`font-semibold italic ${tom.destaque}`}>{destaque}</em></p>
      <p className="relative max-w-[62%] text-[13px] leading-[1.45] opacity-80">{texto}</p>
      <div className="relative flex flex-wrap items-center gap-2 pt-2">
        <Link href={href} className={`inline-flex min-h-11 items-center rounded-full px-5 text-[13px] font-bold ${tom.botao}`}>{botao}</Link>
        {segundo ? <Link href={segundo.href} className="inline-flex min-h-11 items-center rounded-full border border-current/40 px-5 text-[13px] font-bold">{segundo.nome}</Link> : null}
      </div>
    </div>
  );
}
