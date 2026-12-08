"use client";

import { ArteCarta } from "@/components/entrelinhas/Carta";
import Link from "next/link";
import { OrnamentoTema } from "@/components/OrnamentoTema";
import { temaApp } from "@/lib/temas";
import { useState, type CSSProperties, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { CapaDoLivro } from "@/components/estantes/Biblioteca";
import { lembrarLivros } from "@/lib/catalogo";
import { meusClubes } from "@/lib/clubes";
import { estrelas, porDataDeLeitura } from "@/lib/estantes";
import { generoGenerico, generosDoCatalogo } from "@/lib/generos";
import {generosSeguros,generosValidosDoLivro} from "@/lib/genero-seguro";
import type { Match } from "@/lib/match";
import { usePerfil, type LivroSalvo, type Perfil } from "@/lib/perfil-store";
import { ehCarta, nomeDaCarta, type CartaId } from "@/lib/entrelinhas";
import { atividadesDe, quandoFoi, useConsulta, verbo } from "@/lib/social";

/*
 * O perfil: identidade literária (banner, foto, nome, bio, números, ações)
 * e quatro abas (visão geral, jornada, resenhas, estantes). O mesmo
 * componente serve o seu perfil e o de outra pessoa, no celular e no
 * computador; a cor de destaque vem do tema do perfil (--acc).
 */

export type AbaDoPerfil = "geral" | "jornada" | "resenhas" | "estantes";

const ABAS: { id: AbaDoPerfil; nome: string; icone: ReactNode }[] = [
  {
    id: "geral",
    nome: "visão geral",
    icone: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
      </>
    ),
  },
  { id: "estantes", nome: "estantes", icone: <path d="M4 4v16M9 4v16M14 6l4 14M3 20h18" /> },
  {
    id: "jornada",
    nome: "jornada",
    icone: <path d="M5 20v-7M10 20V9M15 20v-5M20 20V5" strokeWidth="2.6" />,
  },
  { id: "resenhas", nome: "resenhas", icone: <path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" /> },
];

const suave = (pct: number): CSSProperties => ({ background: `color-mix(in srgb, var(--acc) ${pct}%, transparent)` });
const titulo = "text-[15px] leading-tight font-semibold text-[var(--tinta)] lg:text-[17px]";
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

/** "@usuario · 12 seguidores · 8 seguindo" numa linha */
function Identificacao({ usuario, numeros, base }: { usuario?: string; numeros: { seguidores: number; seguindo: number } | null; base: string }) {
  return (
    <p className="mt-1 text-[13px] text-[var(--suave)]">
      @{usuario}
      {numeros ? (
        <>
          {" · "}
          <Link href={`${base}/seguidores`} className="whitespace-nowrap hover:underline">{numeros.seguidores} {numeros.seguidores === 1 ? "seguidor" : "seguidores"}</Link>
          {" · "}
          <Link href={`${base}/seguidores?aba=seguindo`} className="whitespace-nowrap hover:underline">{numeros.seguindo} seguindo</Link>
        </>
      ) : null}
    </p>
  );
}

// ───────── visão geral ─────────

function LivrosFavoritos({ favoritos, proprio }: { favoritos: LivroSalvo[]; proprio: boolean }) {
  if (!favoritos.length) return proprio ? <Convite href="/perfil/favoritos" texto="escolha seus livros favoritos" /> : null;
  return (
    <section aria-labelledby="t-favoritos">
      {/* 4 capas sempre ocupando a largura toda; se houver mais, as outras rolam para o lado */}
      <ul className="grid snap-x auto-cols-[calc((100%-3*.625rem)/4)] grid-flow-col items-end gap-2.5 overflow-x-auto [scrollbar-width:none] sm:auto-cols-[calc((100%-3*1.25rem)/4)] sm:gap-5">
        {favoritos.map((l) => (
          <li key={l.id} className="min-w-0 snap-start">
            <Link href={`/livro/${l.id}`} aria-label={`${l.titulo}, de ${l.autor}`} className="block">
              <CapaDoLivro livro={l} altura={170} className="aspect-[2/3] !h-auto !w-full !max-w-none !min-w-0 object-cover" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-1.5 flex min-h-9 items-center justify-between text-[13px]">
        <h2 id="t-favoritos" className="!text-[13px] !font-normal !tracking-normal text-[var(--suave)]">{favoritos.length === 1 ? "livro favorito" : "livros favoritos"}</h2>
        {proprio ? <Link href="/perfil/favoritos" className={linkSecao}>trocar</Link> : null}
      </div>
    </section>
  );
}

function Citacao({ p, proprio, onEscolher }: { p: Perfil; proprio: boolean; onEscolher: () => void }) {
  const c = p.citacaoPerfil;
  if (!c && !proprio) return null;
  if (!c)
    return (
      <section aria-label="citação favorita">
        <button type="button" onClick={onEscolher} className="inline-flex min-h-10 items-center text-[14px] text-[var(--suave)] hover:text-[var(--acc)]">
          adicione uma citação ao seu perfil <span className="ml-1 text-[var(--acc)]">→</span>
        </button>
      </section>
    );
  return (
    <figure className="rounded-[10px] px-5 py-5" style={suave(8)}>
      <span aria-hidden className="block font-revista text-[44px] leading-[.6] text-[var(--acc)]">
        “
      </span>
      <blockquote className="mt-2 font-revista text-[19px] leading-[1.4] text-[var(--tinta)]">
        <i>{c.texto}</i>
      </blockquote>
      <figcaption className="mt-3 text-[12px] text-[var(--suave)]">
        {c.autor ? <span className="font-semibold">{c.autor}</span> : null}
        {c.livro ? (
          <>
            {c.autor ? " · " : ""}
            {c.livroId ? (
              <Link href={`/livro/${c.livroId}`} className="hover:underline">
                {c.livro}
              </Link>
            ) : (
              c.livro
            )}
          </>
        ) : null}
      </figcaption>
      {proprio ? (
        <button type="button" onClick={onEscolher} className="mt-2 min-h-9 text-[12px] font-semibold text-[var(--acc)] hover:underline">
          trocar citação
        </button>
      ) : null}
    </figure>
  );
}

/** uma linha por livro: a capa, o título e quanto já foi */
function LendoAgora({ lendo, proprio }: { lendo: LivroSalvo[]; proprio: boolean }) {
  if (!lendo.length) return null;
  return (
    <section aria-label="lendo agora" className="border-y border-[var(--linha)]">
      <ul className="divide-y divide-[var(--linha)]">
        {lendo.slice(0, 3).map((l) => {
          const pct = l.paginas && l.paginaAtual ? Math.min(100, Math.round((l.paginaAtual / l.paginas) * 100)) : null;
          return (
            <li key={l.id} className="flex items-center gap-3.5 py-3">
              <Link href={`/livro/${l.id}`} className="flex min-w-0 flex-1 items-center gap-3.5">
                <span className="w-[38px] flex-none"><CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] text-[var(--suave)]">lendo agora</span>
                  <span className="line-clamp-2 font-revista text-[18px] leading-tight text-[var(--tinta)]">{l.titulo}</span>
                </span>
              </Link>
              {proprio ? (
                <Link href={`/livro/${l.id}/progresso`} aria-label={`registrar leitura de ${l.titulo}`} className="flex min-h-11 flex-none items-center text-[14px] font-semibold text-[var(--acc)] hover:underline">{pct !== null ? `${pct}%` : "registrar"}</Link>
              ) : pct !== null ? <span className="flex-none text-[14px] font-semibold text-[var(--acc)]">{pct}%</span> : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function UltimasLeituras({ lidos, href }: { lidos: LivroSalvo[]; href: string }) {
  if (!lidos.length) return null;
  return (
    <Secao id="t-ultimas" nome="últimas leituras" acao={<Link href={href} className={linkSecao}>acervo completo</Link>}>
      <ul className="-mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-6 sm:overflow-visible sm:px-0">
        {lidos.slice(0, 6).map((l) => (
          <li key={l.id} className="w-[26%] min-w-[88px] flex-none snap-start sm:w-auto sm:min-w-0">
            <Link href={`/livro/${l.id}`} className="block">
              <CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" />
              <span className="mt-1.5 block text-[11px] text-[var(--acc)]" aria-label={l.nota ? `nota ${l.nota}` : "sem nota"}>
                {l.nota ? estrelas(l.nota) : ""}
              </span>
              {l.lidoEm ? (
                <span className="block text-[10px] text-[var(--suave)]">
                  {l.lidoSoAno ? new Date(l.lidoEm).getFullYear() : new Date(l.lidoEm).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "")}
                </span>
              ) : null}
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
      <div className="space-y-6">
        {ordem.slice(0, 3).map((l) => (
          <article key={l.id} className="flex gap-3.5">
            <Link href={`/livro/${l.id}`} className="w-[60px] flex-none sm:w-[72px]" tabIndex={-1} aria-hidden>
              <CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" />
            </Link>
            <div className="min-w-0 flex-1">
              <h3 className="font-revista text-[18px] leading-tight"><Link href={`/livro/${l.id}`} className="hover:text-[var(--acc)]">{l.titulo}</Link></h3>
              <p className="mt-0.5 text-[13px] text-[var(--suave)]">{l.autor}{l.nota ? <span className="ml-2 text-[var(--acc)]" aria-label={`nota ${l.nota}`}>{estrelas(l.nota)}</span> : null}</p>
              <p className="mt-1.5 line-clamp-3 text-[14px] leading-[1.55] whitespace-pre-line">{l.resenhaSpoiler ? <Link href={`/livro/${l.id}`} className="text-[var(--suave)] underline underline-offset-4">contém spoiler, ver no livro</Link> : l.resenha}</p>
            </div>
          </article>
        ))}
      </div>
    </Secao>
  );
}

function Preferencias({ p, proprio }: { p: Perfil; proprio: boolean }) {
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
  if (!declaradas.length && !lidos.length && !proprio) return null;
  const etiqueta = "inline-flex min-h-8 items-center rounded-full border border-[var(--linha)] px-3 text-[13px] text-[var(--tinta)]";
  return (
    <Secao id="t-pref" nome="preferências literárias" acao={proprio ? <Link href="/perfil/editar" className={linkSecao}>editar</Link> : undefined}>
      {declaradas.length ? (
        <>
          <p className="mb-2 text-[11px] text-[var(--suave)]">{proprio ? "você escolheu" : "escolhidas"}</p>
          <ul className="flex flex-wrap gap-2">
            {declaradas.map((g) => (
              <li key={g} className={etiqueta} style={suave(8)}>
                {g}
              </li>
            ))}
          </ul>
        </>
      ) : proprio ? (
        <Convite href="/perfil/editar" texto="conte o que você gosta de ler" />
      ) : null}
      {lidos.length ? (
        <>
          <p className="mt-4 mb-2 text-[11px] text-[var(--suave)]">pelo que {proprio ? "você lê" : "lê"}</p>
          <ul className="flex flex-wrap gap-2">
            {lidos.map((g) => (
              <li key={g} className={etiqueta}>
                {g}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </Secao>
  );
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
  return (
    <section aria-labelledby="t-afinidade" className="rounded-[10px] px-5 py-5" style={suave(8)}>
      <h2 id="t-afinidade" className={titulo}>
        afinidade literária
      </h2>
      {!temAlgo ? (
        <p className="mt-3 text-[14px] text-[var(--suave)]">ainda não há leituras suficientes para comparar vocês.</p>
      ) : (
        <>
          {suficiente ? (
            <p className="mt-3 flex items-baseline gap-2">
              <span className="font-revista text-[44px] leading-none text-[var(--acc)] tabular-nums">{match.pontos}%</span>
              <span className="text-[13px] text-[var(--suave)]">de afinidade</span>
            </p>
          ) : null}
          <ul className="mt-3 space-y-1 text-[14px] text-[var(--tinta)]">
            {match.emComum.length ? <li>{match.emComum.length} {match.emComum.length === 1 ? "livro lido em comum" : "livros lidos em comum"}</li> : null}
            {favEmComum.length ? <li>{favEmComum.length} {favEmComum.length === 1 ? "favorito em comum" : "favoritos em comum"}</li> : null}
            {match.concordam ? <li>{match.concordam} com notas quase iguais</li> : null}
            {match.generos.length ? <li>gêneros em comum: {match.generos.slice(0, 3).join(", ")}</li> : null}
            {match.autorias.length ? <li>autorias em comum: {match.autorias.slice(0, 3).join(", ")}</li> : null}
          </ul>
          {match.amaram.length ? (
            <>
              <p className="mt-4 text-[12px] text-[var(--suave)]">vocês gostaram de</p>
              <ul className="mt-2 flex gap-2 overflow-x-auto [scrollbar-width:none]">
                {match.amaram.slice(0, 6).map((l) => (
                  <li key={l.id} className="w-[48px] flex-none">
                    <Link href={`/livro/${l.id}`} title={l.titulo}>
                      <CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {suficiente ? (
            <p className="mt-4 text-[11px] leading-snug text-[var(--suave)]">
              calculada por livros em comum e notas parecidas, autorias, gêneros e indicações cruzadas.
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}

function Clubes() {
  const consulta = useConsulta(() => meusClubes().catch(() => []), []);
  const clubes = consulta.dados ?? [];
  if (!clubes.length) return null;
  return (
    <Secao id="t-clubes" nome="clubes de leitura">
      <ul className="space-y-3">
        {clubes.slice(0, 5).map((c) => (
          <li key={c.id}>
            <Link href={`/clubes/${c.id}`} className="flex items-center gap-3 hover:opacity-85">
              {c.foto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.foto} alt="" className="size-10 flex-none rounded-full object-cover" />
              ) : (
                <span className="flex size-10 flex-none items-center justify-center rounded-full font-revista text-[16px] text-[var(--acc)] italic" style={suave(12)}>
                  {c.nome.charAt(0).toLowerCase()}
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-semibold text-[var(--tinta)]">{c.nome}</span>
                <span className="block truncate text-[12px] text-[var(--suave)]">
                  {c.lendo ? `lendo ${c.lendo.livro.titulo}` : `${c.membros.length} pessoas`}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Secao>
  );
}

function Atividade({ pessoaId, proprio }: { pessoaId: string | null; proprio: boolean }) {
  const consulta = useConsulta(async () => {
    if (!pessoaId) return [];
    const a = await atividadesDe(pessoaId, 4);
    lembrarLivros(a.map((x) => x.livro));
    return a;
  }, [pessoaId]);
  const lista = consulta.dados ?? [];
  if (!lista.length) return null;
  return (
    <Secao id="t-atividade" nome="atividade recente" acao={proprio ? <Link href="/atividade" className={linkSecao}>ver mais</Link> : undefined}>
      <ol>
        {lista.map((a) => (
          <li key={a.id} className="flex items-baseline gap-3 border-b border-[var(--linha)] py-2.5 text-[14px] last:border-b-0">
            <span className="w-[72px] flex-none text-[11px] text-[var(--suave)]">{quandoFoi(a.criado_em)}</span>
            <span className="min-w-0 text-[var(--tinta)]">
              {verbo[a.tipo]}{" "}
              {a.livro.id.startsWith("encontro-") ? null : (
                <Link href={`/livro/${a.livro.id}`} className="font-revista italic hover:text-[var(--acc)]">
                  {a.livro.titulo}
                </Link>
              )}
              {a.nota ? <span className="ml-1.5 text-[12px] text-[var(--acc)]">{estrelas(Number(a.nota))}</span> : null}
            </span>
          </li>
        ))}
      </ol>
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

// ───────── a página ─────────

export function PerfilEditorial({
  p,
  proprio,
  pessoaId,
  numeros,
  acoesDela,
  match,
  aba,
  onAba,
  conteudoAba,
}: {
  p: Perfil;
  proprio: boolean;
  /** id da pessoa (para a atividade) */
  pessoaId: string | null;
  numeros: { seguidores: number; seguindo: number } | null;
  /** no perfil de outra pessoa: seguir etc. */
  acoesDela?: ReactNode;
  match?: Match | null;
  aba: AbaDoPerfil;
  onAba: (a: AbaDoPerfil) => void;
  /** conteúdo das abas jornada, resenhas e estantes */
  conteudoAba: Partial<Record<Exclude<AbaDoPerfil, "geral">, ReactNode>>;
}) {
  const [escolhendo, setEscolhendo] = useState(false);
  const base = `/u/${p.usuario}`;
  const nome = p.nome || p.usuario || "leitor";
  const favoritos = (p.favoritos ?? []).map((id) => p.livros.find((l) => l.id === id)).filter((l): l is LivroSalvo => !!l).slice(0, 6);
  const lendo = p.livros.filter((l) => !l.status || l.status === "lendo");
  const lidos = p.livros.filter((l) => l.status === "lido").sort(porDataDeLeitura);
  const geral = aba === "geral";

  const acoes = proprio ? (
    <div className="flex items-center gap-2">
      <Link href="/perfil/editar" className="inline-flex min-h-11 items-center text-[13px] font-semibold text-[var(--acc)] hover:underline">
        editar perfil
      </Link>
    </div>
  ) : (
    <div className="flex items-center gap-2">{acoesDela}</div>
  );

  return (
    <div className="relative min-h-dvh bg-[var(--papel)] pb-12 text-[var(--tinta)]">
      {geral ? (
        // no computador a capa ocupa a coluna toda, de ponta a ponta (ao lado do menu)
        <div
          aria-hidden
          className={`absolute inset-x-0 top-0 hidden h-[280px] bg-cover bg-center lg:block ${p.capaImagem ? "" : `pat-${p.capa}`}`}
          style={p.capaImagem ? { backgroundImage: `url("${p.capaImagem}")`, backgroundPosition: `center ${p.capaPosY ?? 50}%` } : undefined}
        />
      ) : null}
      <div className="relative mx-auto w-full max-w-[1240px] lg:px-12">
        {geral ? (
          <header>
            {/* a disposição de antes: capa alta, ações sobre a capa, foto saindo da capa */}
            <div
              className={`relative h-[96px] bg-cover bg-center sm:h-[220px] lg:h-[280px] lg:!bg-transparent lg:!bg-none ${p.capaImagem ? "" : `pat-${p.capa}`}`}
              style={p.capaImagem ? { backgroundImage: `url("${p.capaImagem}")`, backgroundPosition: `center ${p.capaPosY ?? 50}%` } : undefined}
            >
              {/* configurações: um acesso independente, no canto da capa */}
              {proprio ? (
                <Link href="/configuracoes" aria-label="configurações" title="configurações" className="absolute top-3 right-3 grid size-10 place-items-center rounded-full bg-creme/85 text-bordo shadow-sm backdrop-blur-md hover:bg-creme lg:top-4 lg:right-14">
                  <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
                </Link>
              ) : null}
              <div className="absolute bottom-0 left-5 translate-y-1/2 lg:left-2">
                <span className="lg:hidden">
                  <Foto p={p} tamanho={84} />
                </span>
                <span className="hidden lg:block">
                  <Foto p={p} tamanho={136} />
                </span>
              </div>
            </div>
            <div className="flex min-h-12 items-center justify-end px-5 lg:px-2">{acoes}</div>
            <div className="px-5 lg:px-2 lg:pt-7">
              <h1 className="text-[26px] leading-[1.15] font-medium tracking-[-.02em] lg:text-[40px]">{nome}</h1>
              <Identificacao usuario={p.usuario} numeros={numeros} base={base} />
              {p.frase ? (
                <p className="mt-2.5 max-w-[60ch] font-revista text-[17px] leading-[1.4] lg:text-[21px]">{p.frase}</p>
              ) : proprio ? (
                <Convite href="/perfil/editar" texto="escreva um pouco sobre você" />
              ) : null}
              {ehCarta(p.cartaLiteraria?.carta) ? (
                <Link href={proprio ? "/nas-entrelinhas?ver=carta" : `/nas-entrelinhas?carta=${p.cartaLiteraria!.carta}${p.cartaLiteraria!.forma ? `&forma=${p.cartaLiteraria!.forma}` : ""}`} className="mt-1 inline-flex min-h-11 max-w-full items-center gap-2 text-[12px] text-[var(--acc)] hover:underline" aria-label="Ver arquétipo literário">
                  <span className="shrink-0"><ArteCarta carta={p.cartaLiteraria!.carta as CartaId} forma={p.cartaLiteraria!.forma} largura={24} /></span>
                  <span className="min-w-0 break-words">{nomeDaCarta(p.cartaLiteraria!.carta as CartaId, p.cartaLiteraria!.forma)}</span><span aria-hidden>↗</span>
                </Link>
              ) : null}
              {temaApp(p.tema) ? <OrnamentoTema tema={temaApp(p.tema)!} nivel={p.decoracao ?? temaApp(p.tema)!.decoracao} className="mt-4 max-w-[220px]" /> : null}
            </div>
          </header>
        ) : (
          <header className="flex items-center gap-3 px-5 pt-4 pb-2 lg:px-2 lg:pt-8">
            <Foto p={p} tamanho={44} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-[22px] leading-tight font-semibold text-[var(--acc)] italic">{nome}</span>
              <span className="block text-[12px] text-[var(--suave)]">@{p.usuario}</span>
            </span>
            {proprio ? null : acoesDela}
          </header>
        )}

        {proprio && !geral ? (
          <button type="button" onClick={() => onAba("geral")} className="mx-5 flex min-h-11 items-center text-[13px] font-semibold text-[var(--acc)] lg:mx-2">‹ perfil</button>
        ) : null}
        {/* no seu perfil tudo fica numa página só; as abas são do perfil dos outros */}
        {/* abas: linha discreta embaixo da selecionada; presas no topo ao rolar */}
        {proprio ? null : <div className="sticky top-[var(--topo)] z-20 mt-3 bg-[var(--papel)] px-5 lg:px-2">
          <nav role="tablist" aria-label="seções do perfil" className={`grid border-y border-[var(--linha)] grid-cols-4`}>
            {ABAS.map((a) => (
              <button
                key={a.id}
                role="tab"
                type="button"
                aria-selected={aba === a.id}
                onClick={() => onAba(a.id)}
                className={`-mb-px flex min-h-[44px] items-center justify-center gap-2 border-b-2 px-1 text-[13px] whitespace-nowrap sm:text-[15px] ${
                  aba === a.id ? "border-[var(--acc)] text-[var(--acc)]" : "border-transparent text-[var(--suave)] hover:text-[var(--tinta)]"
                }`}
              >
                <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="hidden flex-none sm:block">
                  {a.icone}
                </svg>
                {a.nome}
              </button>
            ))}
          </nav>
        </div>}

        {geral ? (
          <div className="grid gap-7 px-5 pt-5 lg:grid-cols-[minmax(0,1.85fr)_minmax(280px,1fr)] lg:gap-14 lg:px-2 lg:pt-9">
            <div className="min-w-0 space-y-6 lg:space-y-9">
              <LivrosFavoritos favoritos={favoritos} proprio={proprio} />
              {/* no celular, a afinidade vem logo depois dos favoritos */}
              {!proprio && match ? (
                <div className="lg:hidden">
                  <Afinidade match={match} favoritosDela={favoritos} />
                </div>
              ) : null}
              <LendoAgora lendo={lendo} proprio={proprio} />
              <Resenhas p={p} onTodas={() => { onAba("resenhas"); window.scrollTo(0, 0); }} />
              {proprio ? null : <UltimasLeituras lidos={lidos} href={`${base}/estantes/lidos`} />}
              <div className="lg:hidden">
                <Citacao p={p} proprio={proprio} onEscolher={() => setEscolhendo(true)} />
              </div>
              <div className="lg:hidden">
                <Preferencias p={p} proprio={proprio} />
              </div>
              {proprio ? (
                <div className="lg:hidden">
                  <Clubes />
                </div>
              ) : null}
              {proprio ? null : <Atividade pessoaId={pessoaId} proprio={proprio} />}
            </div>
            <aside className="hidden min-w-0 space-y-10 lg:block">
              <Citacao p={p} proprio={proprio} onEscolher={() => setEscolhendo(true)} />
              <Preferencias p={p} proprio={proprio} />
              {!proprio && match ? <Afinidade match={match} favoritosDela={favoritos} /> : null}
              {proprio ? <Clubes /> : null}
            </aside>
          </div>
        ) : (
          <div className="px-5 pt-6 lg:px-2 lg:pt-8">{conteudoAba[aba]}</div>
        )}
      </div>

      {escolhendo ? <EscolherCitacao onFechar={() => setEscolhendo(false)} /> : null}
    </div>
  );
}
