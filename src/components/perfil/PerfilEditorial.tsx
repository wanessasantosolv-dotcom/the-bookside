"use client";

import Link from "next/link";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { useModoEscuro } from "@/components/Aparencia";
import { juntar, nomeDePessoa } from "@/components/numeros/jornada/Pecas";
import { Voltar } from "@/components/Voltar";
import { Carteirinha, CompartilharCarteirinha } from "./Carteirinha";
import { autoriaConhecida } from "@/lib/autores";
import { paginasDoLivro } from "@/lib/numeros";
import { leiturasConcluidas } from "@/lib/leituras";
import { formatos } from "@/lib/formatos";
import { capaDe, leiturasDoAno } from "@/lib/caderno";
import { estrelas, porDataDeLeitura } from "@/lib/estantes";
import { generoGenerico, generosDoCatalogo } from "@/lib/generos";
import {generosSeguros,generosValidosDoLivro} from "@/lib/genero-seguro";
import type { Match } from "@/lib/match";
import { percentualDoLivro } from "@/lib/progresso-modelo";
import { usePerfil, type LivroSalvo, type Perfil } from "@/lib/perfil-store";
import { ehCarta, nomeDaCarta, type CartaId } from "@/lib/entrelinhas";

/*
 * O perfil: a carteirinha no topo e quatro abas (perfil, estantes, jornada,
 * conquistas). O mesmo componente serve o seu perfil e o de outra pessoa; a
 * lista de resenhas abre a partir do perfil e das estantes.
 */

export type AbaDoPerfil = "geral" | "estantes" | "jornada" | "conquistas" | "resenhas";

const ABAS: { id: AbaDoPerfil; nome: string }[] = [{ id: "geral", nome: "perfil" }, { id: "estantes", nome: "estantes" }, { id: "jornada", nome: "jornada" }, { id: "conquistas", nome: "conquistas" }];

const titulo = "text-[15px] leading-tight font-semibold text-[var(--tinta)] ";
const linhaSecao = "mb-2 flex min-h-9 items-center justify-between gap-3";
const linkSecao = "flex min-h-9 items-center text-[13px] font-semibold text-[var(--acc)] hover:underline";

function Secao({ id, nome, acao, children }: { id: string; nome: string; acao?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <div className={linhaSecao}>
        <h2 id={id} className={titulo}>
          {nome}
        </h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

function Convite({ href, texto }: { href: string; texto: string }) {
  return (
    <Link href={href} className="inline-flex min-h-10 items-center text-[14px] text-[var(--suave)] hover:text-[var(--acc)]">
      {texto} <span className="ml-1 text-[var(--acc)]">→</span>
    </Link>
  );
}

// ───────── cabeçalho ─────────

function Foto({ p, tamanho }: { p: Perfil; tamanho: number }) {
  return (
    <span className="block overflow-hidden rounded-full border-4 border-[var(--papel)] bg-[var(--linha)]" style={{ width: tamanho, height: tamanho }}>
      {p.foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.foto} alt="" className="size-full object-cover object-[50%_30%]" />
      ) : (
        <span className="flex size-full items-center justify-center font-revista text-[var(--acc)] italic" style={{ fontSize: tamanho * 0.42 }}>
          {(p.nome || p.usuario || "?").charAt(0).toLowerCase()}
        </span>
      )}
    </span>
  );
}

/** "@usuario" e, embaixo, "12 seguidores · 8 seguindo" */
function Identificacao({ usuario, numeros, base }: { usuario?: string; numeros: { seguidores: number; seguindo: number } | null; base: string }) {
  return (
    <p className="mt-0.5 text-[13px] leading-snug">
      <span className="break-all">@{usuario}</span>
      {numeros ? (
        <>
          <br />
          <Link href={`${base}/seguidores`} className="whitespace-nowrap hover:underline">{numeros.seguidores} {numeros.seguidores === 1 ? "seguidor" : "seguidores"}</Link>
          {" · "}
          <Link href={`${base}/seguidores?aba=seguindo`} className="whitespace-nowrap hover:underline">{numeros.seguindo} seguindo</Link>
        </>
      ) : null}
    </p>
  );
}

// ───────── as seções ─────────

/** uma linha por livro: a capa, o título e quanto já foi */
function LendoAgora({ lendo, proprio }: { lendo: LivroSalvo[]; proprio: boolean }) {
  if (!lendo.length) return proprio ? <Secao id="t-lendo" nome="lendo agora"><Convite href="/descobrir" texto="escolher o próximo livro" /></Secao> : null;
  return (
    <Secao id="t-lendo" nome="lendo agora">
      <ul className="grid gap-4">
        {lendo.slice(0, 4).map((l) => {
          const pct = percentualDoLivro(l);
          return (
            <li key={l.id}>
              <Link href={proprio ? `/livro/${l.id}/progresso` : `/livro/${l.id}`} aria-label={proprio ? `registrar leitura de ${l.titulo}` : undefined} className="flex items-center gap-3.5">
                <span className="w-[48px] flex-none"><CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" /></span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-[16px] leading-tight font-medium">{l.titulo}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-[var(--suave)]">{l.autor}</span>
                  {pct !== null ? <span aria-hidden className="mt-2 block h-[3px] rounded-full bg-[var(--linha)]"><span className="block h-full rounded-full bg-[var(--acc)]" style={{ width: `${pct}%` }} /></span> : null}
                </span>
                {pct !== null ? <span className="flex-none text-[14px] text-[var(--acc)]">{pct}%</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </Secao>
  );
}

function Favoritos({ favoritos, proprio, base }: { favoritos: LivroSalvo[]; proprio: boolean; base: string }) {
  if (!favoritos.length) return proprio ? <Secao id="t-favoritos" nome="favoritos"><Convite href="/perfil/favoritos" texto="escolher seus favoritos" /></Secao> : null;
  return (
    <Secao id="t-favoritos" nome="favoritos" acao={<Link href={proprio ? "/perfil/favoritos" : `${base}/estantes/favoritos`} className={linkSecao}>{proprio ? "escolher" : "ver"}</Link>}>
      <ul className={`grid gap-2.5 sm:grid-cols-6 lg:gap-3 ${favoritos.length > 4 ? "grid-cols-3" : "grid-cols-4"}`}>
        {favoritos.map((l) => (
          <li key={l.id}>
            <Link href={`/livro/${l.id}`} aria-label={`${l.titulo}, de ${l.autor}`} className="block">
              <CapaAuto livro={l} className="aspect-[2/3] w-full shadow-md [&>span:last-child]:hidden" />
            </Link>
          </li>
        ))}
      </ul>
    </Secao>
  );
}

function UltimasLeituras({ lidos, href }: { lidos: LivroSalvo[]; href: string }) {
  if (!lidos.length) return null;
  return (
    <Secao id="t-ultimas" nome="últimas leituras" acao={<Link href={href} className={linkSecao}>{lidos.length > 1 ? `ver os ${lidos.length}` : "abrir"}</Link>}>
      <ul className="-mx-5 flex snap-x scroll-px-5 gap-2.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-6 lg:overflow-visible lg:px-0">
        {lidos.slice(0, 12).map((l, i) => (
          <li key={l.id} className={`w-[80px] flex-none snap-start lg:w-auto ${i > 5 ? "lg:hidden" : ""}`}>
            <Link href={`/livro/${l.id}`} aria-label={`${l.titulo}${l.nota ? `, nota ${l.nota}` : ""}`} className="block">
              <CapaAuto livro={l} className="aspect-[2/3] w-full [&>span:last-child]:hidden" />
              {l.nota ? <span aria-hidden className="mt-1.5 block text-[12px] whitespace-nowrap text-[var(--acc)]">{estrelas(l.nota)}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </Secao>
  );
}

/** a resenha fixada primeiro, depois as mais recentes; spoiler só aparece na página do livro */
function Resenhas({ p, onTodas }: { p: Perfil; onTodas: () => void }) {
  const comTexto = p.livros.filter((l) => l.resenha?.trim());
  if (!comTexto.length) return null;
  const ordem = [...comTexto].sort((a, b) => Number(b.id === p.resenhaFixada) - Number(a.id === p.resenhaFixada) || (b.lidoEm ?? "").localeCompare(a.lidoEm ?? ""));
  return (
    <Secao id="t-resenha" nome="resenhas" acao={<button type="button" onClick={onTodas} className={linkSecao}>{comTexto.length > 1 ? `ver as ${comTexto.length}` : "abrir"}</button>}>
      <div className="space-y-5">
        {ordem.slice(0, 2).map((l) => (
          <article key={l.id} className="flex gap-3.5">
            <Link href={`/livro/${l.id}`} className="w-[48px] flex-none" tabIndex={-1} aria-hidden>
              <CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" />
            </Link>
            <div className="min-w-0 flex-1">
              <h3 className="!text-[16px] !leading-tight !font-medium"><Link href={`/livro/${l.id}`} className="hover:text-[var(--acc)]">{l.titulo}</Link></h3>
              <p className="mt-0.5 text-[13px] text-[var(--suave)]">{l.autor}{l.nota ? <span className="ml-2 text-[var(--acc)]" aria-label={`nota ${l.nota}`}>{estrelas(l.nota)}</span> : null}</p>
              <p className="mt-1.5 line-clamp-3 text-[15px] leading-[1.5] whitespace-pre-line">{l.resenhaSpoiler ? <Link href={`/livro/${l.id}`} className="text-[var(--suave)] underline underline-offset-4">contém spoiler, ver no livro</Link> : l.resenha}</p>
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
  for (const l of p.livros.filter(x=>x.status==="lido")) {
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

/** quem a pessoa mais leu, só quando repetiu o autor */
function autorMaisLido(lidos: LivroSalvo[]) {
  const conta = new Map<string, number>();
  for (const l of lidos) if (l.autor && autoriaConhecida(l.autor)) conta.set(l.autor, (conta.get(l.autor) ?? 0) + 1);
  const [autor, vezes] = [...conta].sort((a, b) => b[1] - a[1])[0] ?? [];
  return autor && vezes! > 1 ? autor : null;
}

function Afinidade({ match, favoritosDela }: { match: Match; favoritosDela: LivroSalvo[] }) {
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
    <Secao id="t-comum" nome="em comum">
      {suficiente ? <p className="text-[15px]"><span className="mr-2 font-revista text-[28px] leading-none text-[var(--acc)] tabular-nums">{match.pontos}%</span>vocês combinam</p> : null}
      <dl className="mt-1.5 space-y-1 text-[14px]">
        {linhas.map((x) => <div key={x.r} className="flex gap-2"><dt className="flex-none text-[var(--suave)]">{x.r}</dt><dd className="min-w-0 break-words">{x.v}</dd></div>)}
      </dl>
      {capas.length ? (
        <ul className="mt-2.5 flex gap-2">
          {capas.slice(0, 6).map((l) => <li key={l.id} className="w-[44px]"><Link href={`/livro/${l.id}`} aria-label={l.titulo} className="block"><CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" /></Link></li>)}
        </ul>
      ) : null}
    </Secao>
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
      <div className="max-h-[85dvh] w-full max-w-[560px] overflow-y-auto rounded-t-[18px] bg-[var(--papel,#F6F0E5)] px-5 pt-5 pb-8 sm:rounded-[14px]">
        <div className="flex items-baseline justify-between">
          <p className="font-revista text-[22px] text-[var(--acc)] italic">sua citação favorita</p>
          <button type="button" onClick={onFechar} className="min-h-10 text-[13px] font-semibold text-[var(--suave)]">
            fechar
          </button>
        </div>
        {!opcoes.length ? (
          <p className="mt-4 text-[14px] text-[var(--suave)]">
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

/** o caderno de leitura, fechado; só o dono vê */
function MeuCaderninho({ p }: { p: Perfil }) {
  const capa = capaDe(p.caderno?.capa);
  const ano = new Date().getFullYear();
  const leituras = useMemo(() => leiturasDoAno(p.livros, String(ano)), [p.livros, ano]);
  const anotacoes = useMemo(() => Object.values(p.caderno?.anotacoes ?? {}).reduce((n, xs) => n + xs.length, 0), [p.caderno?.anotacoes]);
  const legenda = leituras.length
    ? `${leituras.length} ${leituras.length === 1 ? "livro guardado" : "livros guardados"} neste ano${anotacoes ? ` · ${anotacoes} ${anotacoes === 1 ? "anotação" : "anotações"}` : ""}`
    : "seus meses, lidos e próximos. só você vê";
  return (
    <Secao id="t-caderno" nome="meu caderninho">
      <Link href="/caderno" className="group flex w-fit items-center gap-4">
        <span aria-hidden className="relative block h-[100px] w-[72px] flex-none transition-transform group-hover:-rotate-2">
          <span className="absolute -top-2 left-[22%] h-4 w-[13%] rounded-b-[2px]" style={{ background: "#B4BFDC", boxShadow: "0 1px 2px rgba(42,11,21,.3)" }} />
          <span className="absolute inset-y-[3%] right-0 w-[12%] rounded-r-[2px]" style={{ backgroundImage: "repeating-linear-gradient(180deg, #fff9 0 1px, #cfc8b6 1px 2px)" }} />
          <span
            className="absolute inset-y-0 left-0 w-[88%] rounded-[2px_7px_7px_2px] shadow-[0_3px_8px_rgba(42,11,21,.28)]"
            style={{ backgroundColor: capa.fundo, backgroundImage: "url(/caderno/pano.webp)", backgroundBlendMode: "soft-light" }}
          >
            <span className="absolute inset-y-0 left-0 w-[7px]" style={{ background: "linear-gradient(90deg, rgba(0,0,0,.26), transparent)" }} />
            <span className="absolute top-6 left-2.5 rounded-[2px] bg-[#f4f3ef] px-1.5 text-[11px] leading-5 font-semibold text-[#4d1526] shadow-sm">{ano}</span>
          </span>
        </span>
        <span className="min-w-0">
          <span className="block text-[15px] leading-tight font-medium">{p.caderno?.nome?.trim() || `caderno de ${ano}`}</span>
          <span className="mt-1 block text-[13px] text-[var(--suave)]">{legenda}</span>
        </span>
      </Link>
    </Secao>
  );
}

// ───────── a página ─────────

const icone = "grid size-11 place-items-center text-[var(--tinta)]";

export function PerfilEditorial({
  p,
  proprio,
  numeros,
  acoesDela,
  match,
  aba,
  onAba,
  conteudoAba,
}: {
  p: Perfil;
  proprio: boolean;
  numeros: { seguidores: number; seguindo: number } | null;
  /** no perfil de outra pessoa: seguir */
  acoesDela?: ReactNode;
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
  const base = `/u/${p.usuario}`;
  const nome = p.nome || p.usuario || "leitor";
  const favoritos = (p.favoritos ?? []).map((id) => p.livros.find((l) => l.id === id)).filter((l): l is LivroSalvo => !!l).slice(0, 6);
  const lendo = p.livros.filter((l) => !l.status || l.status === "lendo");
  const lidos = p.livros.filter((l) => l.status === "lido").sort(porDataDeLeitura);
  const abrir = (a: AbaDoPerfil) => { onAba(a); window.scrollTo(0, 0); };
  // os números da carteirinha contam todo o histórico, releituras inclusive
  const concluidas = useMemo(() => leiturasConcluidas(p.livros), [p.livros]);
  const historico = {
    livros: concluidas.length,
    paginas: concluidas.reduce((n, l) => n + (paginasDoLivro(l) ?? 0), 0),
    resenhas: p.livros.filter((l) => l.resenha?.trim()).length,
  };

  const gostos = gostosDe(p);
  const autor = autorMaisLido(lidos);
  const formato = formatos.map((f) => ({ f, n: concluidas.filter((l) => l.formato === f.id).length })).sort((a, b) => b.n - a.n)[0];
  const carta = p.cartaLiteraria;
  const pessoa = { nome, foto: p.foto, frase: p.frase, tema: p.tema, capaImagem: p.capaImagem, capaPosY: p.capaPosY, favoritos };
  const dados = [
    ...(ehCarta(carta?.carta) ? [{ rotulo: "carta literária", valor: <Link href={proprio ? "/nas-entrelinhas?ver=carta" : `/nas-entrelinhas?carta=${carta!.carta}${carta!.forma ? `&forma=${carta!.forma}` : ""}`} className="underline underline-offset-4">{nomeDaCarta(carta!.carta as CartaId, carta!.forma)}</Link> }] : []),
    ...(gostos ? [{ rotulo: "gêneros favoritos", valor: gostos }] : proprio ? [{ rotulo: "gêneros favoritos", valor: <Link href="/criar-perfil/gostos" className="underline underline-offset-4">contar o que gosta de ler</Link> }] : []),
    ...(autor ? [{ rotulo: "autor mais lido", valor: nomeDePessoa(autor) }] : []),
    ...(formato.n ? [{ rotulo: "lê mais", valor: formato.f.onde }] : []),
  ];
  // a lista de resenhas faz parte das estantes
  const marcada: AbaDoPerfil = aba === "resenhas" ? "estantes" : aba;

  return (
    <div className="min-h-dvh bg-[var(--papel)] pb-12 text-[var(--tinta)]">
      <div className="mx-auto w-full max-w-[1120px] lg:px-10">
        <header className="box-content flex h-14 items-center justify-between gap-2 pt-[env(safe-area-inset-top)] pr-2 pl-5 lg:box-border lg:h-20 lg:px-0 lg:pt-0">
          {/* o topo tem sempre a mesma altura; fora da primeira aba, mostra de quem é o perfil */}
          <span className="flex min-w-0 flex-1 items-center gap-2.5">
            {proprio ? null : <Voltar padrao="/comunidade" className="-ml-2 flex min-h-11 flex-none items-center px-2 text-[15px] font-semibold text-[var(--acc)]" />}
            {aba === "geral" ? (
              proprio ? <span className="text-[20px] font-medium tracking-[-.02em] lg:text-[26px]">perfil</span> : null
            ) : (
              <>
                <Foto p={p} tamanho={36} />
                <span className="min-w-0">
                  <span className="block truncate text-[16px] leading-tight font-medium">{nome}</span>
                  <span className="block truncate text-[12px] text-[var(--suave)]">@{p.usuario}</span>
                </span>
              </>
            )}
          </span>
          {!proprio && aba !== "geral" ? <span className="flex-none">{acoesDela}</span> : null}
          {proprio ? (
            <span className="flex flex-none items-center">
              <Link href="/perfil/editar" className="flex min-h-11 items-center px-2 text-[14px] font-semibold text-[var(--acc)]">editar</Link>
              <button type="button" aria-label="compartilhar a carteirinha" title="compartilhar" onClick={() => setCompartilhando(true)} className={icone}>
                <svg aria-hidden width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V4M8 8l4-4 4 4M5 12v8h14v-8" /></svg>
              </button>
              <Link href="/configuracoes" aria-label="configurações" title="configurações" className={icone}>
                <svg aria-hidden width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4" /></svg>
              </Link>
            </span>
          ) : null}
        </header>

        <div className="px-5 lg:px-0">
          {aba !== "geral" ?           <nav aria-label="Seções do perfil" className="sticky top-[env(safe-area-inset-top)] z-10 -mx-5 grid grid-cols-4 border-b border-[var(--linha)] bg-[var(--papel,var(--color-creme))] px-5 lg:static lg:mx-0 lg:px-0">
            {ABAS.map((a) => (
              <button key={a.id} type="button" aria-current={marcada === a.id ? "page" : undefined} onClick={() => abrir(a.id)} className={`min-h-12 border-b-2 px-1 text-[14px] ${marcada === a.id ? "border-[var(--acc)] font-bold text-[var(--tinta)]" : "border-transparent text-[var(--suave)] hover:text-[var(--acc)]"}`}>
                {a.nome}
              </button>
            ))}
          </nav> : null}

          {aba === "geral" ? <div className="mt-4">
              <Carteirinha
                p={pessoa}
                escuro={modoEscuro}
                proprio={proprio}
                sub={<Identificacao usuario={p.usuario} numeros={numeros} base={base} />}
                citacao={p.citacaoPerfil}
                dados={dados}
                historico={historico}
                onCitacao={proprio ? () => setEscolhendo(true) : undefined}
              />
              {proprio ? null : <div className="mt-3 lg:max-w-[320px]">{acoesDela}</div>}
              {/* atalhos embaixo do cartão: três quadradinhos iguais */}
              <ul className="mt-3 grid grid-cols-3 gap-2.5">
                {([
                  ["jornada", <svg key="j" viewBox="0 0 48 48" className="size-10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="24" cy="24" r="17" /><circle cx="24" cy="24" r="1.6" fill="currentColor" /><path d="M31 17l-4.5 9.5L17 31l4.5-9.5z" /><path d="M24 7v3M24 38v3M7 24h3M38 24h3" /></svg>, () => abrir("jornada")],
                  ["conquistas", <svg key="c" viewBox="0 0 48 48" className="size-10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15 8h18v9a9 9 0 0 1-18 0zM15 11H8c0 5 2.500 8 7 9M33 11h7c0 5-2.500 8-7 9M24 26v7M17 40h14M19 33h10" /><path d="M24 12.500l1.500 3 3.300.4-2.400 2.300.6 3.300-3-1.600-3 1.600.6-3.300-2.400-2.300 3.300-.4z" /></svg>, () => abrir("conquistas")],
                  ...(proprio ? [["caderninho", <svg key="n" viewBox="0 0 48 48" className="size-10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="11" y="6" width="26" height="36" rx="3" /><path d="M16 6v36M21 15h11M21 21h11M21 27h7" /><path d="M32 33l5-5 3 3-5 5-4 1z" /></svg>, null] as const] : []),
                ] as const).map(([nome, icone, ir]) => {
                  const cls = "flex h-[92px] w-full flex-col items-center justify-center gap-1.5 rounded-[18px] bg-[var(--cartao,var(--color-creme-quente))] text-[13px] text-[var(--tinta)]";
                  const dentro = <><span aria-hidden className="text-[var(--acc)]">{icone}</span>{nome}</>;
                  return (
                    <li key={nome} className="min-w-0">
                      {ir ? <button type="button" onClick={ir} className={cls}>{dentro}</button> : <Link href="/caderno" className={cls}>{dentro}</Link>}
                    </li>
                  );
                })}
              </ul>
          </div> : null}

          {aba !== "geral" ? (
            <div className="pt-5 lg:pt-8">
              {aba === "estantes" ? <button type="button" onClick={() => abrir("resenhas")} className="mb-5 flex min-h-11 w-full items-center justify-between border-y border-[var(--linha)] text-[15px] font-semibold">resenhas<span aria-hidden className="text-[var(--acc)]">→</span></button> : null}
              {conteudoAba[aba]}
            </div>
          ) : (
            // no computador: capas de um lado, o resto numa coluna mais estreita
            <div className="mt-6 flex flex-col gap-7 lg:mt-8 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-x-12 [&>*]:min-w-0">
              <div className="contents lg:flex lg:flex-col lg:gap-8">
                <div className="order-3 empty:hidden"><UltimasLeituras lidos={lidos} href={proprio ? "/estantes/lidos" : `${base}/estantes/lidos`} /></div>
              </div>
              <div className="contents lg:flex lg:flex-col lg:gap-7">
                {!proprio && match ? <div className="order-1 empty:hidden"><Afinidade match={match} favoritosDela={favoritos} /></div> : null}
                <div className="order-2 empty:hidden"><LendoAgora lendo={lendo} proprio={proprio} /></div>
                <div className="order-4 empty:hidden"><Resenhas p={p} onTodas={() => abrir("resenhas")} /></div>
                {proprio ? <div className="order-5"><MeuCaderninho p={p} /></div> : null}
              </div>
            </div>
          )}
        </div>
      </div>

      {escolhendo ? <EscolherCitacao onFechar={() => setEscolhendo(false)} /> : null}
      {compartilhando ? <CompartilharCarteirinha p={pessoa} usuario={p.usuario} historico={historico} fechar={fecharCompartilhar} /> : null}
    </div>
  );
}
