"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { anoDe, GradeSelos, ranking, selos, useDadosDoClube, type Dados, type LinhaRanking } from "@/components/clube/Conquistas";
import { Avatar } from "@/components/social/Pessoas";
import type { LivroDoClube } from "@/lib/clubes";
import { corDoLivro } from "@/lib/cores";
import css from "./faixas.module.css";

/**
 * A jornada do clube: o mesmo jeito da jornada pessoal (faixas coloridas, como
 * lombadas empilhadas), mas com o que o clube viveu junto. O ranking vira uma
 * pilha de livros por pessoa e os destaques viram prêmios com objeto.
 */

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const num = (n: number) => n.toLocaleString("pt-BR");
const contar = (n: number, um: string, varios: string) => `${num(n)} ${n === 1 ? um : varios}`;

function Faixa({ cor, categoria, sub, children, className = "" }: { cor: number; categoria: string; sub?: string; children?: ReactNode; className?: string }) {
  return (
    <section className={`relative overflow-hidden px-6 py-5 sm:px-8 lg:rounded-2xl ${css.cor} ${css[`f${cor}`]} ${className}`}>
      <p className="text-[14px] leading-[22px] font-medium">
        <strong className="text-[17px] font-bold">{categoria}</strong>
        {sub ? <span> · {sub}</span> : null}
      </p>
      {children}
    </section>
  );
}

// ───────── a pilha de cada um ─────────

type Pilha = { linha: LinhaRanking; livros: LivroDoClube[]; noPrazo: Set<string>; comFicha: Set<string> };

function pilhasDe(linhas: LinhaRanking[], livros: LivroDoClube[], d: Dados, ano: number | null): Pilha[] {
  const doPeriodo = new Map(livros.filter((l) => l.estado !== "sugerido" && (ano === null || anoDe(l) === ano)).map((l) => [l.id, l]));
  return linhas.map((linha) => {
    const minhas = d.progresso.filter((p) => p.usuario_id === linha.m.usuario_id && p.status === "terminei" && doPeriodo.has(p.clube_livro_id));
    const noPrazo = new Set(
      minhas.filter((p) => {
        const prazo = doPeriodo.get(p.clube_livro_id)?.prazo;
        return prazo && p.atualizado_em.slice(0, 10) <= prazo.slice(0, 10);
      }).map((p) => p.clube_livro_id),
    );
    const comFicha = new Set(d.fichas.filter((f) => f.autor === linha.m.usuario_id && doPeriodo.has(f.clube_livro_id)).map((f) => f.clube_livro_id));
    const meus = minhas.map((p) => doPeriodo.get(p.clube_livro_id)!).sort((a, b) => (a.encerrado_em ?? a.criado_em).localeCompare(b.encerrado_em ?? b.criado_em));
    return { linha, livros: meus, noPrazo, comFicha };
  });
}

/** Um livro deitado na pilha: largura pelo número de páginas, fitinha se deixou ficha, estrela se terminou no prazo. */
function LivroDeitado({ l, ficha, prazo, i }: { l: LivroDoClube; ficha: boolean; prazo: boolean; i: number }) {
  const pag = l.livro.paginas ?? 250;
  const largura = Math.max(62, Math.min(100, 50 + pag / 12));
  const altura = Math.max(11, Math.min(20, 8 + pag / 60));
  return (
    <span
      title={`${l.livro.titulo}${prazo ? " · no prazo" : ""}${ficha ? " · com ficha" : ""}`}
      style={{ width: `${largura}%`, height: altura, background: corDoLivro(l.livro.id), marginLeft: `${((i * 37) % 9) - 4}%` }}
      className="relative block flex-none rounded-[3px] shadow-[inset_0_-2px_0_rgba(0,0,0,.18)]"
    >
      <span aria-hidden className="absolute inset-y-[3px] left-[8%] w-[2px] rounded bg-white/35" />
      {ficha ? <span aria-hidden className="absolute -bottom-[7px] left-[62%] h-[9px] w-[5px] bg-[var(--acento)] [clip-path:polygon(0_0,100%_0,100%_100%,50%_70%,0_100%)]" /> : null}
      {prazo ? (
        <svg aria-hidden viewBox="0 0 24 24" className="absolute top-1/2 right-[7%] size-[9px] -translate-y-1/2 fill-white/85">
          <path d="m12 2 2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6Z" />
        </svg>
      ) : null}
    </span>
  );
}

function Coroa() {
  return (
    <svg aria-hidden viewBox="0 0 32 20" className="mx-auto mb-1 block w-8 fill-[var(--acento)]">
      <path d="M2 18h28l-2-13-7 6-5-9-5 9-7-6Z" />
      <circle cx="2.5" cy="4" r="2" />
      <circle cx="16" cy="2" r="2" />
      <circle cx="29.5" cy="4" r="2" />
    </svg>
  );
}

function AsPilhas({ pilhas, eu }: { pilhas: Pilha[]; eu: string | null }) {
  const alta = Math.max(1, ...pilhas.map((p) => p.livros.length));
  return (
    <>
      <div className="-mx-6 mt-4 flex items-end gap-3 overflow-x-auto px-6 pb-1 sm:mx-0 sm:px-0">
        {pilhas.map((p) => {
          const lider = p.linha.posicao === 1 && p.linha.pontos > 0;
          const nome = p.linha.m.usuario_id === eu ? "você" : nomeCurto(p.linha.m.pessoa.nome) || p.linha.m.pessoa.usuario || "alguém";
          return (
            <div key={p.linha.m.usuario_id} className="flex w-[86px] flex-none flex-col items-center">
              {lider ? <Coroa /> : <span className="mb-1 text-[12px] font-semibold opacity-70">{p.linha.posicao}º</span>}
              <div style={{ minHeight: Math.min(alta, 14) * 17 + 4 }} className="flex w-full flex-col-reverse items-center justify-start gap-[3px]">
                {p.livros.length ? (
                  p.livros.slice(-14).map((l, i) => <LivroDeitado key={l.id} l={l} i={i} ficha={p.comFicha.has(l.id)} prazo={p.noPrazo.has(l.id)} />)
                ) : (
                  <span className="block h-[11px] w-[70%] rounded-[3px] border border-dashed border-current opacity-40" />
                )}
              </div>
              <span className="mt-1 block h-[3px] w-full rounded bg-[var(--texto)] opacity-25" />
              <span className="mt-2 block rounded-full ring-2 ring-[var(--faixa)]">
                <Avatar pessoa={p.linha.m.pessoa} tamanho={lider ? 44 : 36} />
              </span>
              <span className={`mt-1 max-w-full truncate text-[13px] font-semibold ${p.linha.m.usuario_id === eu ? "text-[var(--acento)]" : ""}`}>{nome}</span>
              <span className="text-[12px] opacity-75">{contar(p.linha.pontos, "ponto", "pontos")}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] opacity-80">
        <span>cada livro é uma leitura terminada · 3 pts</span>
        <span>★ no prazo · +1</span>
        <span>fitinha = deixou ficha · +2</span>
      </p>
    </>
  );
}

// ───────── os prêmios ─────────

type Premio = { id: string; objeto: string; nome: string; porque: string; quem: LinhaRanking[]; icone: string };

const ICONES = {
  pilha: "M5 19h14M6 15h12v4H6zM7 11h10v4H7zM8 7h8v4H8z",
  maratona: "M13 4a2 2 0 1 0 0 .1M9 21l2-6 3 2v4m-7-9 3-3 4 1 2 3h3M10 9l-1 5",
  relogio: "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm0-12v4l3 2M9 2h6",
  caneta: "M4 20l4-1 11-11-3-3L5 16l-1 4Zm10-13 3 3",
  largada: "M5 21V4m0 0h11l-2 4 2 4H5",
  coracao: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z",
  lupa: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm4.7-1.8L20 20",
};

function premiosDe(linhas: LinhaRanking[], pilhas: Pilha[], livros: LivroDoClube[], d: Dados): Premio[] {
  const melhores = (valor: (l: LinhaRanking) => number | null, menor = false) => {
    const com = linhas.filter((l) => (valor(l) ?? 0) > 0);
    if (!com.length) return [];
    const vs = com.map((l) => valor(l)!);
    const alvo = menor ? Math.min(...vs) : Math.max(...vs);
    return com.filter((l) => valor(l) === alvo);
  };
  // quem terminou primeiro cada livro do período
  const primeiras = new Map<string, number>();
  const ids = new Set(pilhas.flatMap((p) => p.livros.map((l) => l.id)));
  for (const id of ids) {
    const ordem = d.progresso.filter((p) => p.clube_livro_id === id && p.status === "terminei").sort((a, b) => a.atualizado_em.localeCompare(b.atualizado_em));
    if (ordem[0]) primeiras.set(ordem[0].usuario_id, (primeiras.get(ordem[0].usuario_id) ?? 0) + 1);
  }
  void livros;
  const lista: Premio[] = [];
  const add = (id: keyof typeof ICONES, objeto: string, nome: string, quem: LinhaRanking[], porque: (l: LinhaRanking) => string) => {
    if (quem.length && quem.length < linhas.length) lista.push({ id, objeto, nome, quem, porque: porque(quem[0]), icone: ICONES[id] });
    else if (quem.length && linhas.length === 1) lista.push({ id, objeto, nome, quem, porque: porque(quem[0]), icone: ICONES[id] });
  };
  add("pilha", "a pilha", "quem mais leu", melhores((l) => l.leituras), (l) => contar(l.leituras, "livro", "livros"));
  add("maratona", "a maratona", "mais páginas viradas", melhores((l) => l.paginas), (l) => contar(l.paginas, "página", "páginas"));
  add("largada", "a largada", "primeiro a terminar", melhores((l) => primeiras.get(l.m.usuario_id) ?? 0), (l) => contar(primeiras.get(l.m.usuario_id) ?? 0, "vez", "vezes"));
  add("relogio", "o relógio", "sempre no prazo", melhores((l) => l.emDia), (l) => contar(l.emDia, "leitura no prazo", "leituras no prazo"));
  add("caneta", "a caneta", "quem mais escreveu", melhores((l) => l.fichas), (l) => contar(l.fichas, "ficha", "fichas"));
  if (linhas.filter((l) => l.media !== null).length >= 2) {
    const mole = melhores((l) => l.media);
    const afiada = melhores((l) => l.media, true);
    if (mole[0] && afiada[0] && mole[0].media !== afiada[0].media) {
      const media = (l: LinhaRanking) => `média ${l.media!.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ★`;
      add("coracao", "o coração mole", "as notas mais generosas", mole, media);
      add("lupa", "a lupa", "o crítico mais exigente", afiada, media);
    }
  }
  return lista;
}

function OsPremios({ premios, eu }: { premios: Premio[]; eu: string | null }) {
  const nome = (l: LinhaRanking) => (l.m.usuario_id === eu ? "você" : nomeCurto(l.m.pessoa.nome) || l.m.pessoa.usuario || "alguém");
  return (
    <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
      {premios.map((p) => (
        <li key={p.id} className="relative flex flex-col rounded-2xl bg-[color-mix(in_srgb,var(--color-creme)_78%,transparent)] p-3.5 text-ameixa">
          <span aria-hidden className="grid size-11 place-items-center rounded-full bg-[var(--faixa)] text-[var(--acento)]">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d={p.icone} />
            </svg>
          </span>
          <span className="mt-2 font-revista text-[19px] leading-tight">{p.objeto}</span>
          <span className="text-[12px] text-cinza">{p.nome}</span>
          <span className="mt-3 flex items-center gap-2">
            <span className="flex -space-x-2">
              {p.quem.slice(0, 3).map((q) => (
                <span key={q.m.usuario_id} className="block rounded-full ring-2 ring-creme">
                  <Avatar pessoa={q.m.pessoa} tamanho={26} />
                </span>
              ))}
            </span>
            <span className="min-w-0 truncate text-[13px] font-semibold text-bordo">{p.quem.length > 2 ? `${nome(p.quem[0])} e +${p.quem.length - 1}` : p.quem.map(nome).join(" e ")}</span>
          </span>
          <span className="mt-0.5 text-[12px] text-cinza">{p.porque}</span>
        </li>
      ))}
    </ul>
  );
}

// ───────── a página ─────────

export function JornadaDoClube() {
  const { clube, membros, livros, encontros, eu } = useClube();
  const d = useDadosDoClube();
  const atual = new Date().getFullYear();
  const anos = useMemo(() => [...new Set([atual, ...livros.filter((l) => l.estado === "lido").map(anoDe)])].sort((a, b) => b - a), [livros, atual]);
  const [ano, setAno] = useState<number | null>(atual);

  const lidos = useMemo(() => livros.filter((l) => l.estado === "lido" && (ano === null || anoDe(l) === ano)), [livros, ano]);
  const linhas = useMemo(() => (d ? ranking(membros, livros, d, ano) : []), [d, membros, livros, ano]);
  const pilhas = useMemo(() => (d ? pilhasDe(linhas, livros, d, ano) : []), [d, linhas, livros, ano]);
  const premios = useMemo(() => (d ? premiosDe(linhas, pilhas, livros, d) : []), [d, linhas, pilhas, livros]);
  const listaSelos = useMemo(() => (d ? selos(clube, membros, livros, encontros, d) : []), [d, clube, membros, livros, encontros]);
  const paginas = lidos.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);
  const porMes = MESES.map((_, m) => lidos.filter((l) => new Date(l.encerrado_em ?? l.criado_em).getMonth() === m).length);
  const max = Math.max(...porMes);
  const fichasNoPeriodo = d ? d.fichas.filter((f) => lidos.some((l) => l.id === f.clube_livro_id)).length : 0;
  const ganhos = listaSelos.filter((s) => s.valor >= s.meta);
  const periodo = ano === null ? "desde o início" : `em ${ano}`;

  return (
    <div className="pt-5">
      <header className="flex items-center justify-between px-6 lg:px-0">
        <h2 className="text-[26px] leading-tight font-medium text-ameixa">jornada do clube</h2>
        <select
          aria-label="Período da jornada"
          value={ano ?? "sempre"}
          onChange={(e) => setAno(e.target.value === "sempre" ? null : Number(e.target.value))}
          className="h-11 bg-transparent text-[16px] font-semibold text-bordo"
        >
          {anos.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
          <option value="sempre">desde o início</option>
        </select>
      </header>

      {!d ? (
        <p className="px-6 pt-6 text-[13px] text-cinza lg:px-0">Carregando…</p>
      ) : (
        <div className="mt-3 flex flex-col lg:gap-3">
          <Faixa cor={0} categoria="o clube leu" sub={paginas ? `${num(paginas)} páginas juntas` : periodo} className="min-h-[150px]">
            <p className="mt-1 pr-[120px] text-[46px] leading-[1.1] font-medium tracking-[-.025em] text-[var(--acento)]">{contar(lidos.length, "livro", "livros")}</p>
            <p className="mt-1 pr-[120px] text-[13px] opacity-80">
              {contar(fichasNoPeriodo, "ficha deixada", "fichas deixadas")}
              {encontros.length ? ` · ${contar(encontros.filter((e) => ano === null || new Date(e.quando).getFullYear() === ano).length, "encontro", "encontros")}` : ""}
            </p>
            {lidos.length ? (
              <span aria-hidden className="absolute top-4 right-5 flex">
                {lidos.slice(0, 3).map((l, i) => (
                  <span key={l.id} style={{ transform: `rotate(${[-8, 3, 10][i]}deg)`, marginLeft: i ? -34 : 0 }} className="block">
                    <CapaAuto livro={l.livro} className="w-[62px] rounded-[3px] shadow-md sm:w-[76px]" />
                  </span>
                ))}
              </span>
            ) : null}
          </Faixa>

          {membros.length > 1 ? (
            <Faixa cor={1} categoria="a pilha de cada um" sub={linhas.some((l) => l.pontos) ? "quem tem mais pontos fica com a coroa" : "a primeira leitura terminada abre a disputa"}>
              <AsPilhas pilhas={pilhas} eu={eu} />
            </Faixa>
          ) : null}

          {premios.length ? (
            <Faixa cor={2} categoria="os prêmios" sub={periodo}>
              <OsPremios premios={premios} eu={eu} />
            </Faixa>
          ) : null}

          {lidos.length ? (
            <Faixa cor={3} categoria="mês a mês" sub={max > 1 ? `${MESES[porMes.indexOf(max)]} foi o mais cheio` : periodo}>
              <ol className="-mx-6 mt-4 flex gap-3 overflow-x-auto px-6 pb-1 sm:mx-0 sm:px-0">
                {[...lidos]
                  .sort((x, y) => (x.encerrado_em ?? x.criado_em).localeCompare(y.encerrado_em ?? y.criado_em))
                  .map((l) => {
                    const notas = d.fichas.filter((f) => f.clube_livro_id === l.id && f.nota).map((f) => f.nota!);
                    const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
                    return (
                      <li key={l.id} className="w-[84px] flex-none sm:w-[96px]">
                        <p className="text-[11px] font-semibold tracking-wide uppercase opacity-75">{MESES[new Date(l.encerrado_em ?? l.criado_em).getMonth()]}</p>
                        <Link href={`/clubes/${clube.id}/livro/${l.id}`} className="mt-1 block">
                          <CapaAuto livro={l.livro} className="aspect-[2/3] w-full rounded-[4px] shadow-md" />
                          <p className="mt-1.5 line-clamp-2 text-[12px] leading-snug font-semibold">{l.livro.titulo}</p>
                          <p className="text-[11px] opacity-75">{media !== null ? `${media.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ★` : "sem notas"}</p>
                        </Link>
                      </li>
                    );
                  })}
              </ol>
            </Faixa>
          ) : null}

          <Faixa cor={4} categoria="selos do clube" sub={`${ganhos.length} de ${listaSelos.length}`}>
            <div className="mt-4 rounded-2xl bg-[color-mix(in_srgb,var(--color-creme)_78%,transparent)] p-4">
              <GradeSelos lista={listaSelos} />
            </div>
          </Faixa>

          <div className="flex flex-wrap gap-x-5 px-6 pt-4 lg:px-0">
            {ano !== null && lidos.length ? (
              <Link href={`/clubes/${clube.id}/ano`} className="min-h-11 content-center text-[13px] font-semibold text-bordo">
                ✦ A retrospectiva de {ano}
              </Link>
            ) : null}
          </div>
          <p className="px-6 text-[12px] leading-relaxed text-cinza lg:px-0">Pontos: 3 por leitura do clube terminada, +1 quando termina no prazo e 2 por ficha deixada. Conta só o que acontece no clube.</p>
        </div>
      )}
    </div>
  );
}
