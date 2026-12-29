"use client";

import { ResenhaProtegida } from "@/components/marginalia/ResenhaProtegida";
import { visiveis } from "@/lib/ocultos";
import { destacar, Titulo } from "@/components/ui/Titulo";
import { Estrela } from "@/components/cadastro/Arte";
import { Conta } from "@/components/Conta";
import Link from "next/link";
import { CitacaoManual } from "./CitacaoManual";
import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import vivo from "@/components/comunidade/Comunidade.module.css";
import { DesafioEmUmaLinha } from "@/components/inicio/novo/DesafioEmUmaLinha";
import { LembreteEmprestado } from "@/components/inicio/novo/Emprestados";
import { ParaLerDepois } from "@/components/inicio/novo/ParaLerDepois";
import { SeusDias } from "@/components/inicio/novo/SeusDias";
import { ComConta } from "@/components/social/Estados";
import { usePintura } from "@/components/comunidade/cores";
import { MiniaturaCaderno } from "@/components/caderno/CapaCaderno";
import { FONTE_MAO } from "@/components/caderno/Folha";
import { anosDoCaderno, cadernoPublico } from "@/lib/caderno";
import { useModoEscuro } from "@/components/Aparencia";
import { juntar } from "@/components/numeros/jornada/Pecas";
import { Voltar } from "@/components/Voltar";
import { Carteirinha, CompartilharCarteirinha } from "./Carteirinha";
import { paginasDoLivro } from "@/lib/numeros";
import { concluidasNoAno, leiturasConcluidas } from "@/lib/leituras";
import { MenuSecoes } from "@/components/ui/MenuSecoes";
import { livrosComConclusao } from "@/lib/leituras";
import { estrelas, porDataDeLeitura } from "@/lib/estantes";
import { generoGenerico, generosDoCatalogo } from "@/lib/generos";
import {generosSeguros,generosValidosDoLivro} from "@/lib/genero-seguro";
import type { Match } from "@/lib/match";
import { percentualDoLivro } from "@/lib/progresso-modelo";
import { usePerfil, type LivroSalvo, type Perfil } from "@/lib/perfil-store";
import { ehCarta, type CartaId } from "@/lib/entrelinhas";
import { useEntrelinhas } from "@/lib/entrelinhas-store";
import { useMeuId } from "@/lib/social";
import { supabase } from "@/lib/supabase";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { ControlesFinos, FolhaQuemVe, SelinhoQuemVe } from "@/components/privacidade/QuemVe";

/*
 * Carteirinha persistente e quatro abas: perfil, estantes, jornada e conquistas.
 * O mesmo componente serve o seu perfil e o de outra pessoa.
 */

export type AbaDoPerfil = "geral" | "estantes" | "publicacoes" | "jornada" | "conquistas" | "resenhas";

const ABAS: { id: AbaDoPerfil; nome: string }[] = [{ id: "geral", nome: "perfil" }, { id: "estantes", nome: "estantes" }, { id: "jornada", nome: "jornada" }, { id: "publicacoes", nome: "publicações" }, { id: "resenhas", nome: "resenhas" }, { id: "conquistas", nome: "conquistas" }];

const titulo = "!text-[20px] leading-tight !font-semibold text-[var(--tinta)]";
const linhaSecao = "mb-2 flex min-h-9 items-center justify-between gap-3";
const linkSecao = "flex min-h-9 items-center text-[13px] font-semibold text-[var(--acc)] hover:underline";

function Secao({ id, nome, acao, children }: { id: string; nome: string; acao?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <div className={linhaSecao}>
        <h2 id={id} className={titulo}>
          {destacar(nome, undefined, "text-[var(--acc)]")}
        </h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

function Convite({ href, texto }: { href: string; texto: string }) {
  return (
    <Link href={href} className="inline-flex min-h-10 items-center text-[15px] text-[var(--suave)] hover:text-[var(--acc)]">
      {texto} <span className="ml-1 text-[var(--acc)]">→</span>
    </Link>
  );
}

// ───────── cabeçalho ─────────

/** "@usuario" e, embaixo, "12 seguidores · 8 seguindo" */
function Identificacao({ usuario, numeros, base, selo }: { usuario?: string; numeros: { seguidores: number; seguindo: number } | null; base: string; selo?: React.ReactNode }) {
  return (
    <p className="mt-1 text-[13px] leading-snug">
      <span className="break-all">@{usuario}</span>
      {numeros ? (
        <>
          <br />
          <Link href={`${base}/seguidores`} className="whitespace-nowrap hover:underline">{numeros.seguidores} {numeros.seguidores === 1 ? "seguidor" : "seguidores"}</Link>
          {" · "}
          <Link href={`${base}/seguidores?aba=seguindo`} className="whitespace-nowrap hover:underline">{numeros.seguindo} seguindo</Link>
        </>
      ) : null}
      {selo ? <><br />{selo}</> : null}
    </p>
  );
}

// ───────── as seções ─────────

/** o livro da vez num cartão com a cor da capa; os outros em uma linha cada */
function LendoAgora({ lendo, proprio }: { lendo: LivroSalvo[]; proprio: boolean }) {
  if (!lendo.length) return proprio ? <Secao id="t-lendo" nome="lendo agora"><Convite href="/descobrir" texto="escolher o próximo livro" /></Secao> : null;
  const [destaque, ...outros] = lendo.slice(0, 4);
  return (
    <section aria-labelledby="t-lendo">
      <LivroDaVez l={destaque} proprio={proprio} />
      {outros.length ? (
        <ul className="mt-2 divide-y divide-[var(--linha)] px-2">
          {outros.map((l) => {
            const p = percentualDoLivro(l);
            return (
              <li key={l.id}>
                <Link href={proprio ? `/livro/${l.id}/progresso` : `/livro/${l.id}`} aria-label={proprio ? `registrar leitura de ${tituloLimpo(l.titulo)}` : undefined} className="flex min-h-11 items-center justify-between gap-3 text-[15px]">
                  <span className="truncate">{tituloLimpo(l.titulo)}</span>
                  {p !== null ? <span className="flex-none text-[13px] font-semibold text-[var(--acc)]">{p}%</span> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}

function LivroDaVez({ l, proprio }: { l: LivroSalvo; proprio: boolean }) {
  const pct = percentualDoLivro(l);
  return (
    <div style={usePintura(l)} className={`${vivo.vivo} flex items-center gap-4 rounded-3xl p-4`}>
      <Link href={`/livro/${l.id}`} tabIndex={-1} aria-hidden className="w-20 flex-none"><CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" /></Link>
      <div className="min-w-0 flex-1">
        <h2 id="t-lendo" className="!text-[12px] !font-normal">lendo agora</h2>
        <h3 className="mt-1 line-clamp-2 !text-[17px] !leading-tight !font-semibold"><Link href={`/livro/${l.id}`}>{tituloLimpo(l.titulo)}</Link></h3>
        {pct !== null ? <span aria-hidden className="mt-3 block h-1.5 overflow-hidden rounded-full bg-current/20"><span className="block h-full rounded-full bg-current" style={{ width: `${pct}%` }} /></span> : <p className="mt-1 truncate text-[13px]">{l.autor}</p>}
        <div className="mt-3 flex min-h-10 items-center justify-between gap-3">
          <span className="text-[15px] font-semibold tabular-nums">{pct !== null ? `${pct}%` : ""}</span>
          {proprio ? <Link href={`/livro/${l.id}/progresso`} aria-label={`registrar leitura de ${tituloLimpo(l.titulo)}`} className="flex min-h-11 items-center rounded-full bg-bordo px-5 text-[13px] font-semibold text-creme">registrar</Link> : null}
        </div>
      </div>
    </div>
  );
}

function Favoritos({ favoritos, proprio, base }: { favoritos: LivroSalvo[]; proprio: boolean; base: string }) {
  if (!favoritos.length) return proprio ? <Secao id="t-favoritos" nome="favoritos"><Convite href="/perfil/favoritos" texto="você ainda não escolheu seus favoritos · escolher aqui" /></Secao> : null;
  return (
    <Secao id="t-favoritos" nome="favoritos" acao={<Link href={proprio ? "/perfil/favoritos" : `${base}/estantes/favoritos`} className={linkSecao}>{proprio ? "escolher" : "ver"}</Link>}>
      <ul className={`grid gap-3 sm:grid-cols-6 lg:gap-3 ${favoritos.length > 4 ? "grid-cols-3" : "grid-cols-4"}`}>
        {favoritos.map((l) => (
          <li key={l.id}>
            <Link href={`/livro/${l.id}`} aria-label={`${tituloLimpo(l.titulo)}, de ${l.autor}`} className="block">
              <CapaAuto livro={l} className="aspect-[2/3] w-full shadow-md [&>span:last-child]:hidden" />
            </Link>
          </li>
        ))}
      </ul>
    </Secao>
  );
}

/** Uma miniatura personalizada antiga não pode derrubar a página inteira do perfil. */
class ProtegeCardCaderno extends Component<{ children: ReactNode; href: string }, { falhou: boolean }> {
  state = { falhou: false };
  static getDerivedStateFromError() { return { falhou: true }; }
  render() {
    return this.state.falhou ? <Link href={this.props.href} className="flex min-h-16 items-center rounded-2xl border border-[var(--linha)] px-4 font-semibold text-[var(--acc)]">abrir caderninho →</Link> : this.props.children;
  }
}

/** O perfil mostra a capa personalizada — só a dona vê o card quando estiver privado. */
function CardCaderninho({ p, proprio, base }: { p: Perfil; proprio: boolean; base: string }) {
  const prefs = p.caderno ?? {};
  if (!proprio && !cadernoPublico(p.caderno)) return null;
  const primeiroNome = (p.nome || p.usuario || "leitor").trim().split(/\s+/)[0];
  const anoAtual = String(new Date().getFullYear());
  const anos = anosDoCaderno(p.livros);
  const ano = anos.includes(anoAtual) || !anos.length ? anoAtual : anos[0];
  if (proprio) {
    // uma linha só; mostrar ou ocultar fica dentro do caderninho
    return (
      <Link href="/caderno" aria-label="Abrir meu caderninho" className="flex items-center gap-4 rounded-3xl bg-[var(--color-creme-quente)] p-4">
        <span className="w-12 flex-none -rotate-3"><MiniaturaCaderno prefs={prefs} ano={ano} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] leading-tight font-semibold text-[var(--tinta)]">meu caderninho</span>
          <span className="mt-1 block text-[12px] text-[var(--suave)]">{cadernoPublico(p.caderno) ? "visível no seu perfil" : "só você pode ver"}</span>
        </span>
        <span aria-hidden className="text-[var(--acc)]">›</span>
      </Link>
    );
  }
  return (
    <Link href={proprio ? "/caderno" : `${base}/caderno`} aria-label={proprio ? "Abrir meu caderninho" : `Abrir caderninho de ${primeiroNome}`} className={`${FONTE_MAO} group flex min-h-[136px] items-center gap-5 rounded-[24px] border border-[var(--linha)] bg-[color-mix(in_srgb,var(--papel)_94%,var(--acc))] p-4 transition-colors hover:bg-[color-mix(in_srgb,var(--papel)_89%,var(--acc))] sm:gap-6 sm:px-6`}>
      <div className="w-[76px] flex-none -rotate-3 transition-transform group-hover:rotate-0 sm:w-[88px]"><MiniaturaCaderno prefs={prefs} ano={ano} /></div>
      <div className="min-w-0 flex-1">
        <h2 className="font-revista text-[22px] leading-tight font-semibold text-[var(--tinta)] sm:text-[28px]">{proprio ? "meu caderninho" : <>caderninho de <em>{primeiroNome}</em></>}</h2>
        {typeof prefs.nome === "string" && prefs.nome.trim() ? <p className="mt-1 line-clamp-2 text-[13px] text-[var(--suave)]">{prefs.nome}</p> : null}
        {proprio ? <p className="mt-1 text-[12px] text-[var(--suave)]">{cadernoPublico(prefs) ? "visível no seu perfil" : "só você pode ver"}</p> : null}
        <span className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-full bg-[var(--acc)] px-4 text-[13px] font-semibold text-[var(--papel)]">abrir caderninho <span aria-hidden>›</span></span>
      </div>
    </Link>
  );
}

function UltimasLeituras({ lidos, href }: { lidos: LivroSalvo[]; href: string }) {
  if (!lidos.length) return null;
  return (
    <Secao id="t-ultimas" nome="últimas leituras" acao={<Link href={href} className={linkSecao}>{lidos.length > 1 ? `ver os ${lidos.length}` : "abrir"}</Link>}>
      <ul className="-mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-9 lg:overflow-visible lg:px-0">
        {lidos.slice(0, 12).map((l, i) => (
          <li key={l.id} className={`w-[80px] flex-none snap-start lg:w-full lg:min-w-0 ${i > 8 ? "lg:hidden" : ""}`}>
            <Link href={`/livro/${l.id}`} aria-label={`${tituloLimpo(l.titulo)}${l.nota ? `, nota ${l.nota}` : ""}`} className="block">
              <CapaAuto livro={l} className="aspect-[2/3] w-full [&>span:last-child]:hidden" />
              {l.nota ? <span aria-hidden className="mt-2 flex items-center gap-1 text-[13px] font-semibold tabular-nums"><Estrela tamanho={13} cor="var(--acc)" />{l.nota.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </Secao>
  );
}

/** quantos livros no ano, em uma frase, com as últimas capas ao lado */
function MetaDoAno({ livros, lidos, meta }: { livros: LivroSalvo[]; lidos: LivroSalvo[]; meta: number | null }) {
  const ano = new Date().getFullYear();
  const n = concluidasNoAno(livros, ano).length;
  if (!n && !meta) return null;
  const sobra = meta ? n - meta : 0;
  const frase = !meta ? "definir uma meta" : sobra < 0 ? `${sobra === -1 ? "falta 1" : `faltam ${-sobra}`} para a meta de ${meta}` : sobra ? `${sobra} a mais que a meta` : "a meta está batida";
  return (
    <Link href={meta ? "/numeros" : "/perfil/editar"} className="flex min-h-14 min-w-0 items-center gap-4 px-1">
      <span className="min-w-0 flex-1">
        <span className="block text-[20px] leading-tight font-semibold tracking-tight">{n} {n === 1 ? "livro" : "livros"} em {ano}</span>
        <span className="mt-1 block text-[13px] text-[var(--suave)]">{frase}</span>
      </span>
      <span aria-hidden className="flex flex-none -space-x-3">
        {lidos.filter((l) => l.lidoEm?.startsWith(String(ano))).slice(0, 4).map((l) => <span key={l.id} className="w-9 rounded-[6px] outline-2 outline-[var(--papel)]"><CapaAuto livro={l} className="w-full !shadow-none [&>span:last-child]:hidden" /></span>)}
      </span>
    </Link>
  );
}

/** a resenha fixada primeiro, depois as mais recentes; no perfil de outra pessoa, spoiler vem coberto */
function Resenhas({ p, dono, proprio, onTodas }: { p: Perfil; dono?: string; proprio: boolean; onTodas: () => void }) {
  const comTexto = visiveis(p.livros).filter((l) => l.resenha?.trim());
  if (!comTexto.length) return null;
  const ordem = [...comTexto].sort((a, b) => Number(b.id === p.resenhaFixada) - Number(a.id === p.resenhaFixada) || (b.lidoEm ?? "").localeCompare(a.lidoEm ?? ""));
  return (
    <Secao id="t-resenha" nome="resenhas" acao={<button type="button" onClick={onTodas} className={linkSecao}>{comTexto.length > 1 ? `ver as ${comTexto.length}` : "abrir"}</button>}>
      <div className="space-y-5">
        {ordem.slice(0, 1).map((l) => (
          <article key={l.id} className="flex gap-4">
            <Link href={`/livro/${l.id}`} className="w-[48px] flex-none" tabIndex={-1} aria-hidden>
              <CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" />
            </Link>
            <div className="min-w-0 flex-1">
              <h3 className="!text-[16px] !leading-tight !font-medium"><Link href={`/livro/${l.id}`} className="hover:text-[var(--acc)]">{tituloLimpo(l.titulo)}</Link></h3>
              <p className="mt-1 text-[13px] text-[var(--suave)]">{l.autor}{l.nota ? <span className="ml-2 text-[var(--acc)]" aria-label={`nota ${l.nota}`}>{estrelas(l.nota)}</span> : null}</p>
              {proprio ? <p className="mt-2 line-clamp-3 text-[15px] leading-[1.5] whitespace-pre-line [overflow-wrap:anywhere]">{l.resenha}</p> : <ResenhaProtegida autor={dono} livro={l} marcada={l.resenhaSpoiler} texto={l.resenha}><p className="mt-2 line-clamp-3 text-[15px] leading-[1.5] whitespace-pre-line [overflow-wrap:anywhere]">{l.resenha}</p></ResenhaProtegida>}
            </div>
          </article>
        ))}
      </div>
    </Secao>
  );
}

/** até três gêneros: os que a pessoa declarou e, depois, os que mais leu */
function gostosDe(p: Perfil) {
  const declaradas = generosSeguros(p.gostos ?? []);
  const conta = new Map<string, number>();
  for (const l of livrosComConclusao(p.livros)) {
    const lista= l.classificacao?.genero ? generosValidosDoLivro(l) : generosDoCatalogo(l);
    for(const g of new Set(generosSeguros(lista).filter(g=>!generoGenerico(g))))conta.set(g,(conta.get(g)??0)+1);
  }
  const lidos = [...conta.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([g]) => g)
    .filter((g) => !declaradas.some((d) => d.toLowerCase() === g))
    .slice(0, 5);
  return juntar([...declaradas, ...lidos].slice(0, 3).map((g) => g.toLowerCase()));
}

function Afinidade({ match, favoritosDela, pessoa }: { match: Match; favoritosDela: LivroSalvo[]; pessoa: Perfil }) {
  const meuNome = usePerfil(s => s.nome);
  const minhaFoto = usePerfil(s => s.foto);
  const meus = usePerfil((s) => s.favoritos);
  const meusLivros = usePerfil((s) => s.livros);
  const chave = (l: { titulo: string }) => l.titulo.toLowerCase().trim();
  const meusFav = new Set((meus ?? []).map((id) => meusLivros.find((l) => l.id === id)).filter((l): l is LivroSalvo => !!l).map(chave));
  const favEmComum = favoritosDela.filter((l) => meusFav.has(chave(l)));
  // só mostra a porcentagem quando há dados suficientes para comparar
  const suficiente = match.emComum.length >= 3 || (match.emComum.length >= 1 && match.generos.length >= 2);
  const temAlgo = match.emComum.length || match.generos.length || match.autorias.length || favEmComum.length;
  if (!temAlgo) return null;
  const capas = [...match.amaram, ...match.emComum].filter((l, i, t) => t.findIndex((x) => x.id === l.id) === i);
  const linhas = [
    match.emComum.length ? { r: match.emComum.length === 1 ? "livro lido em comum" : "livros lidos em comum", v: String(match.emComum.length) } : null,
    favEmComum.length ? { r: favEmComum.length === 1 ? "favorito em comum" : "favoritos em comum", v: favEmComum.map((l) => l.titulo).join(", ") } : null,
    match.generos.length ? { r: "gêneros", v: match.generos.slice(0, 3).join(", ") } : null,
    match.autorias.length ? { r: "autorias", v: match.autorias.slice(0, 3).join(", ") } : null,
  ].filter((x): x is { r: string; v: string } => !!x);
  return (
    <section aria-labelledby="t-comum" className="mx-auto w-full max-w-[560px] rounded-[16px] bg-[var(--inverso-bordo,#75132c)] p-3 text-[var(--inverso-texto,#F6F0E5)] sm:p-4">
      <div className="flex items-center justify-between gap-2"><h2 id="t-comum" className="text-xs font-semibold tracking-wider text-[var(--inverso-texto,#F4E5B5)]">CONEXÃO LITERÁRIA</h2><svg aria-hidden viewBox="0 0 40 40" className="size-5 fill-[var(--inverso-texto,#F4E5B5)]"><polygon points="20,1 24,12 35,8 30,19 39,25 26,27 28,39 20,31 12,39 14,27 1,25 10,19 5,8 16,12"/></svg></div>
      <div className="mt-2 flex items-center justify-center gap-3 sm:gap-5">
        {[{nome:meuNome,foto:minhaFoto},{nome:pessoa.nome || pessoa.usuario,foto:pessoa.foto}].map((leitor,i) => <div key={i} className={`flex w-16 min-w-0 flex-col items-center gap-1 ${i===1 ? "order-3" : "order-1"}`}><span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-[var(--inverso-texto,#F4E5B5)] bg-[var(--inverso-rosa-claro,#ECAABB)] text-xl font-semibold text-[var(--inverso-bordo,#75132c)]">{leitor.foto ? <span role="img" aria-label={leitor.nome || "Leitor"} className="size-full bg-cover bg-center" style={{backgroundImage:`url(${JSON.stringify(leitor.foto)})`}}/> : (leitor.nome || "L").charAt(0).toUpperCase()}</span><span className="w-full truncate text-center text-xs">{leitor.nome || "Leitor"}</span></div>)}
        <div className="order-2 min-w-0 text-center">{suficiente ? <><p className="font-revista text-[22px] leading-none tabular-nums text-[var(--inverso-texto,#F4E5B5)]">{match.pontos}%</p><p className="mt-1 text-xs">de afinidade</p></> : <p className="font-revista text-2xl text-[var(--inverso-texto,#F4E5B5)]">✷</p>}</div>
      </div>
      <p className="mt-2 text-center font-revista text-[16px] italic">{suficiente && match.pontos >= 70 ? "Na mesma página." : "Histórias que nos aproximam."}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">{match.emComum.length > 0 && <span className="rounded-full border border-current px-3 py-1 text-xs">{match.emComum.length} {match.emComum.length === 1 ? "livro em comum" : "livros em comum"}</span>}{match.generos.length > 0 && <span className="rounded-full border border-current px-3 py-1 text-xs">{match.generos.length} {match.generos.length === 1 ? "gênero" : "gêneros"}</span>}</div>
      <details className="mt-2 border-t border-[color-mix(in_srgb,currentColor_40%,transparent)] pt-1"><summary className="cursor-pointer py-2 text-center text-xs font-semibold text-[var(--inverso-texto,#F4E5B5)]">Ver afinidades</summary><dl className="space-y-2 text-sm">{linhas.map(x => <div key={x.r} className="flex flex-wrap gap-x-2"><dt className="text-[var(--inverso-texto,#F4E5B5)]">{x.r}</dt><dd className="min-w-0 break-words">{x.v}</dd></div>)}</dl>{capas.length > 0 && <ul className="mt-3 flex flex-wrap justify-center gap-2">{capas.slice(0,6).map(l => <li key={l.id} className="w-[44px]"><Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)}><CapaAuto livro={l} className="w-full [&>span:last-child]:hidden"/></Link></li>)}</ul>}</details>
    </section>
  );
}

/** escolher a citação do perfil entre os trechos já salvos (nada inventado) */
function EscolherCitacao({ onFechar }: { onFechar: () => void }) {
  const livros = usePerfil((s) => s.livros);
  const atualizar = usePerfil((s) => s.atualizar);
  const opcoes = livros.flatMap((l) => [
    ...(l.citacao?.trim() ? [{ texto: l.citacao.trim(), livro: l.titulo, autor: l.autor, livroId: l.id }] : []),
    ...(l.trechos ?? []).filter((t) => t.texto?.trim()).map((t) => ({ texto: t.texto.trim(), livro: l.titulo, autor: l.autor, livroId: l.id })),
  ]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="escolher citação"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#38252c]/45 sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onFechar();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onFechar();
      }}
    >
      <div className="max-h-[85dvh] w-full max-w-[560px] overflow-y-auto rounded-t-[16px] bg-[var(--papel,#F6F0E5)] px-5 pt-5 pb-[max(32px,env(safe-area-inset-bottom))] sm:rounded-[16px]">
        <div className="flex items-baseline justify-between">
          <p className="font-revista text-[22px] text-[var(--acc)] italic">sua citação favorita</p>
          <button type="button" onClick={onFechar} className="min-h-10 text-[13px] font-semibold text-[var(--suave)]">
            fechar
          </button>
        </div>
        <CitacaoManual atual={usePerfil.getState().citacaoPerfil} onSalvar={(c) => { atualizar({ citacaoPerfil: c }); onFechar(); }} />
        {!opcoes.length ? (
          <p className="mt-4 text-[15px] text-[var(--suave)]">
            você ainda não salvou trechos. marque um trecho na ficha de um livro (ou importe os destaques do Kindle) e ele aparece aqui.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--linha)]">
            {opcoes.slice(0, 80).map((o, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => {
                    atualizar({ citacaoPerfil: o });
                    onFechar();
                  }}
                  className="block w-full py-3 text-left hover:opacity-80"
                >
                  <span className="line-clamp-3 font-revista text-[15px] text-[var(--tinta)] italic">“{o.texto}”</span>
                  <span className="mt-1 block text-[12px] text-[var(--suave)]">
                    {o.autor} · {o.livro}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <button type="button" onClick={() => { atualizar({ citacaoPerfil: null }); onFechar(); }} className="mt-4 min-h-10 text-[13px] text-[var(--suave)] hover:text-[var(--acc)]">
          tirar a citação do perfil
        </button>
      </div>
    </div>
  );
}

// ───────── a página ─────────

const icone = "grid size-11 place-items-center text-[var(--tinta)]";

export function PerfilEditorial({
  p,
  proprio,
  dono,
  numeros,
  acoesDela,
  menuDela,
  match,
  aba,
  onAba,
  conteudoAba,
}: {
  p: Perfil;
  proprio: boolean;
  /** de quem é o perfil visitado */
  dono?: string;
  numeros: { seguidores: number; seguindo: number } | null;
  /** no perfil de outra pessoa: seguir */
  acoesDela?: ReactNode;
  /** o "⋯" do topo, só no perfil de outra pessoa */
  menuDela?: ReactNode;
  match?: Match | null;
  aba: AbaDoPerfil;
  onAba: (a: AbaDoPerfil) => void;
  /** o que abre a partir do perfil: jornada, resenhas e estantes */
  conteudoAba: Partial<Record<Exclude<AbaDoPerfil, "geral">, ReactNode>>;
}) {
  const [escolhendo, setEscolhendo] = useState(false);
  const [compartilhando, setCompartilhando] = useState(false);
  const fecharCompartilhar = useCallback(() => setCompartilhando(false), []);
  const modoEscuro = useModoEscuro();
  const [folhaPrivacidade, setFolhaPrivacidade] = useState(false);
  const base = `/u/${p.usuario}`;
  const nome = p.nome || p.usuario || "leitor";
  const favoritos = (p.favoritos ?? []).map((id) => p.livros.find((l) => l.id === id)).filter((l): l is LivroSalvo => !!l).slice(0, 4);
  // para quem visita, o livro oculto conta nos números mas não aparece
  const aMostra = proprio ? p.livros : visiveis(p.livros);
  const lendo = aMostra.filter((l) => !l.status || l.status === "lendo");
  const lidos = livrosComConclusao(aMostra).sort(porDataDeLeitura);
  const menu = useRef<HTMLElement>(null);
  const abrir = (a: AbaDoPerfil) => {
    if (a === aba) return;
    const foraDaTela = (menu.current?.getBoundingClientRect().top ?? 0) < 0;
    onAba(a);
    if (foraDaTela) requestAnimationFrame(() => menu.current?.scrollIntoView({ block: "start" }));
  };
  // os números da carteirinha contam todo o histórico, releituras inclusive
  const concluidas = useMemo(() => leiturasConcluidas(p.livros), [p.livros]);
  const historico = {
    livros: concluidas.length,
    paginas: concluidas.reduce((n, l) => n + (paginasDoLivro(l) ?? 0), 0),
    resenhas: aMostra.filter((l) => l.resenha?.trim()).length,
  };

  const gostos = gostosDe(p);
  // A carta pública continua opcional. No próprio perfil, o resultado privado
  // da conta também pode ser exibido, inclusive em um aparelho novo.
  const eu = useMeuId();
  const resultadoLocal = useEntrelinhas((s) => s.resultado);
  const [resultadoPrivado, setResultadoPrivado] = useState<{ dono: string; carta: CartaId } | null>(null);
  useEffect(() => {
    if (!proprio || !eu || p.cartaLiteraria || !supabase) return;
    let vivo = true;
    void supabase.from("entrelinhas_execucoes").select("carta")
      .eq("usuario_id", eu).eq("estado", "concluida").not("carta", "is", null)
      .order("concluida_em", { ascending: false }).limit(1).maybeSingle()
      .then(({ data }) => {
        if (vivo) setResultadoPrivado(ehCarta(data?.carta) ? { dono: eu, carta: data.carta } : null);
      });
    return () => { vivo = false; };
  }, [proprio, eu, p.cartaLiteraria]);
  const carta = p.cartaLiteraria ?? (proprio && resultadoLocal
    ? { carta: resultadoLocal.carta, forma: p.tratamento ?? undefined }
    : proprio && eu && resultadoPrivado?.dono === eu
      ? { carta: resultadoPrivado.carta, forma: p.tratamento ?? undefined } : null);
  const pessoa = { nome, foto: p.foto, frase: p.frase, tema: p.tema, capaImagem: p.capaImagem, capaPosY: p.capaPosY, favoritos: visiveis(favoritos) };
  const cartaDoPerfil = ehCarta(carta?.carta) ? {
    id: carta.carta, forma: carta.forma,
    href: proprio ? "/nas-entrelinhas?ver=carta" : `/nas-entrelinhas?carta=${carta.carta}${carta.forma ? `&forma=${carta.forma}` : ""}`,
  } : undefined;
  const dados = [
    ...(gostos ? [{ rotulo: "gêneros favoritos", valor: gostos }] : proprio ? [{ rotulo: "gêneros favoritos", valor: <Link href="/criar-perfil/gostos" className="underline underline-offset-4">contar o que gosta de ler</Link> }] : []),
  ];
  return (
    <div className="min-h-dvh bg-[var(--papel)] pb-12 text-[var(--tinta)]">
      <div className="largura-app mx-auto w-full max-w-[1120px] lg:px-10">
        <header data-topo-proprio className="box-content flex h-[61px] items-center justify-between gap-2 pt-[env(safe-area-inset-top)] pr-2 pl-5 lg:box-border lg:h-24 lg:px-0 lg:pt-0">
          <span className="flex min-w-0 flex-1 items-center gap-3">
            {!proprio ? <Voltar padrao="/inicio" className="text-[var(--acc)]" /> : <Titulo nivel="tela" herdarCor>perfil</Titulo>}
          </span>
          {!proprio && menuDela ? <span className="flex flex-none items-center">{menuDela}</span> : null}
          {proprio ? (
            <span className="flex flex-none items-center">
              <Link href="/perfil/editar" className="flex min-h-11 items-center px-2 text-[15px] font-semibold text-[var(--acc)]">editar</Link>
              <Link href="/configuracoes" aria-label="configurações" title="configurações" className={icone}>
                <svg aria-hidden width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4" /></svg>
              </Link>
            </span>
          ) : null}
        </header>

        <div className="px-5 lg:px-0">
          <div className="mt-2">
            <Carteirinha
              p={pessoa}
              escuro={modoEscuro}
              proprio={proprio}
              sub={<Identificacao usuario={p.usuario} numeros={numeros} base={base} selo={proprio ? <SelinhoQuemVe onClick={() => setFolhaPrivacidade(true)} /> : undefined} />}
              acao={!proprio ? acoesDela : undefined}
              citacao={p.citacaoPerfil}
              dados={dados}
              carta={cartaDoPerfil}
              historico={historico}
              onCitacao={proprio ? () => setEscolhendo(true) : undefined}
              onCompartilhar={proprio ? () => setCompartilhando(true) : undefined}
            />
          </div>

          <MenuSecoes navRef={menu} rotulo="Seções do perfil" ativa={aba}
            itens={ABAS.filter(a => a.id !== "jornada" && (!proprio || a.id !== "estantes")).map(a => ({ ...a, onClick: () => abrir(a.id) }))}
            className="mx-auto mt-4 w-full max-w-[900px] lg:max-w-none" />

          {aba === "geral" ? (
            <div className="pt-5">
              <div className="mx-auto grid max-w-[900px] gap-6 lg:max-w-none lg:grid-cols-2 lg:gap-x-8 [&>*]:min-w-0">
                {!proprio && match ? <div className="lg:col-span-2"><Afinidade match={match} favoritosDela={favoritos} pessoa={p} /></div> : null}
                <div className="empty:hidden"><LendoAgora lendo={lendo} proprio={proprio} /></div>
                {proprio ? <div className="self-center empty:hidden"><MetaDoAno livros={p.livros} lidos={lidos} meta={p.meta} /></div> : null}
                <div className="lg:col-span-2"><UltimasLeituras lidos={lidos} href={proprio ? "/estantes/lidos" : `${base}/estantes/lidos`} /></div>
                {proprio || cadernoPublico(p.caderno) ? <div className="lg:col-span-2"><ProtegeCardCaderno href={proprio ? "/caderno" : `${base}/caderno`}><CardCaderninho p={p} proprio={proprio} base={base} /></ProtegeCardCaderno></div> : null}
                {proprio ? <><div className="empty:hidden"><SeusDias sempreMes /></div><div className="flex flex-col gap-4 empty:hidden"><ComConta carregando={<></>}><DesafioEmUmaLinha /></ComConta><LembreteEmprestado /><ParaLerDepois /></div></> : null}
                <div className="empty:hidden"><Resenhas p={p} dono={dono} proprio={proprio} onTodas={() => abrir("resenhas")} /></div>
              </div>
            </div>
          ) : aba === "jornada" ? (
            <div className="mx-auto max-w-[900px] pt-2 lg:max-w-none lg:pt-3">{proprio ? conteudoAba.jornada : <div className="space-y-5">
              <Secao id="t-resumo-jornada" nome="jornada literária">
                <dl className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--linha)] p-3 text-center">
                  {[{r:"livros lidos",v:historico.livros},{r:"páginas",v:historico.paginas},{r:"resenhas",v:historico.resenhas}].map(d => <div key={d.r} className="min-w-0"><dt className="text-xs text-[var(--suave)]">{d.r}</dt><dd className="mt-1 font-display text-xl font-semibold tabular-nums"><Conta valor={d.v} /></dd></div>)}
                </dl>
              </Secao>
              <Favoritos favoritos={favoritos} proprio={false} base={base} />
              <UltimasLeituras lidos={lidos.slice(0, 5)} href={`${base}/estantes/lidos`} />
              <Resenhas p={p} dono={dono} proprio={proprio} onTodas={() => abrir("resenhas")} />
              <button type="button" onClick={() => abrir("conquistas")} className="flex min-h-11 w-full items-center justify-between rounded-xl border border-[var(--linha)] px-4 text-sm font-semibold text-[var(--acc)]">Ver conquistas <span aria-hidden>→</span></button>
            </div>}</div>
          ) : (
            <div className="mx-auto max-w-[900px] pt-5 lg:max-w-none lg:pt-6">
              {conteudoAba[aba]}
            </div>
          )}
        </div>
      </div>

      {proprio ? <FolhaQuemVe aberta={folhaPrivacidade} onFechar={() => setFolhaPrivacidade(false)} finos={<ControlesFinos />} /> : null}
      {escolhendo ? <EscolherCitacao onFechar={() => setEscolhendo(false)} /> : null}
      {compartilhando ? <CompartilharCarteirinha p={pessoa} usuario={p.usuario} historico={historico} fechar={fecharCompartilhar} /> : null}
    </div>
  );
}

