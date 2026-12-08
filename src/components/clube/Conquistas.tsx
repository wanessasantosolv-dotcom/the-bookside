"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { Selo } from "@/components/desafios/Selo";
import { Avatar } from "@/components/social/Pessoas";
import { fichasDoClube, progressoDoClube, type Ficha, type LivroDoClube, type Membro, type Progresso } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";
import css from "./faixas.module.css";

/**
 * Ranking e selos do clube. Tudo sai só dos dados do clube (leituras, progresso,
 * fichas e encontros), sem baixar a estante de ninguém.
 */

type Dados = { progresso: Progresso[]; fichas: Ficha[] };

export function useDadosDoClube() {
  const { livros } = useClube();
  const ids = livros.filter((l) => l.estado !== "sugerido").map((l) => l.id);
  const chave = ids.join();
  const progresso = useConsulta(() => progressoDoClube(ids), [chave]);
  const fichas = useConsulta(() => fichasDoClube(ids), [chave]);
  const dados: Dados | null = progresso.dados && fichas.dados ? { progresso: progresso.dados, fichas: fichas.dados } : null;
  return dados;
}

export type LinhaRanking = { m: Membro; leituras: number; emDia: number; fichas: number; paginas: number; media: number | null; pontos: number; posicao: number };

const anoDe = (l: LivroDoClube) => new Date(l.encerrado_em ?? l.iniciado_em ?? l.criado_em).getFullYear();

/** pontos: 3 por leitura terminada, +1 se terminou no prazo, 2 por ficha deixada */
export function ranking(membros: Membro[], livros: LivroDoClube[], d: Dados, ano: number | null): LinhaRanking[] {
  const doPeriodo = new Map(livros.filter((l) => l.estado !== "sugerido" && (ano === null || anoDe(l) === ano)).map((l) => [l.id, l]));
  const linhas = membros.map((m) => {
    const minhas = d.progresso.filter((p) => p.usuario_id === m.usuario_id && p.status === "terminei" && doPeriodo.has(p.clube_livro_id));
    const emDia = minhas.filter((p) => {
      const prazo = doPeriodo.get(p.clube_livro_id)?.prazo;
      return prazo && p.atualizado_em.slice(0, 10) <= prazo.slice(0, 10);
    }).length;
    const minhasFichas = d.fichas.filter((f) => f.autor === m.usuario_id && doPeriodo.has(f.clube_livro_id));
    const fichas = minhasFichas.length;
    const paginas = minhas.reduce((t, p) => t + (doPeriodo.get(p.clube_livro_id)?.livro.paginas ?? 0), 0);
    const notas = minhasFichas.map((f) => f.nota).filter((n): n is number => !!n);
    const media = notas.length >= 2 ? notas.reduce((a, b) => a + b, 0) / notas.length : null;
    return { m, leituras: minhas.length, emDia, fichas, paginas, media, pontos: minhas.length * 3 + emDia + fichas * 2, posicao: 0 };
  });
  linhas.sort((a, b) => b.pontos - a.pontos || b.leituras - a.leituras || a.m.entrou_em.localeCompare(b.m.entrou_em));
  let anterior = -1;
  let pos = 0;
  linhas.forEach((l, i) => {
    if (l.pontos !== anterior) pos = i + 1;
    anterior = l.pontos;
    l.posicao = pos;
  });
  return linhas;
}

type SeloDoClube = {
  id: string;
  nome: string;
  como: string;
  tipo: "livros" | "paginas" | "pilha" | "bingo" | "minutos" | "dias";
  numero?: number;
  rotulo: string;
  cor: string;
  valor: number;
  meta: number;
};

/** os selos coletivos: o que o clube conquista junto */
export function selos(clube: { criado_em: string }, membros: Membro[], livros: LivroDoClube[], encontros: { quando: string }[], d: Dados): SeloDoClube[] {
  const lidos = livros.filter((l) => l.estado === "lido");
  const paginas = lidos.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);
  const passados = encontros.filter((e) => Date.parse(e.quando) <= Date.now()).length;
  const todosTerminaram = lidos.some((l) => membros.length > 1 && d.progresso.filter((p) => p.clube_livro_id === l.id && p.status === "terminei").length >= membros.length);
  const todasAsNotas = lidos.some((l) => membros.length > 1 && new Set(d.fichas.filter((f) => f.clube_livro_id === l.id && f.nota).map((f) => f.autor)).size >= membros.length);
  const dias = Math.floor((Date.now() - Date.parse(clube.criado_em)) / 86400000);
  return [
    { id: "l1", nome: "Primeira leitura", como: "Terminar o primeiro livro juntos", tipo: "livros", numero: 1, rotulo: "juntos", cor: "#B8785F", valor: lidos.length, meta: 1 },
    { id: "l5", nome: "Cinco livros", como: "Terminar 5 livros juntos", tipo: "livros", numero: 5, rotulo: "juntos", cor: "#692536", valor: lidos.length, meta: 5 },
    { id: "l10", nome: "Dez livros", como: "Terminar 10 livros juntos", tipo: "livros", numero: 10, rotulo: "juntos", cor: "#59634F", valor: lidos.length, meta: 10 },
    { id: "p1k", nome: "Mil páginas", como: "Somar mil páginas lidas juntos", tipo: "paginas", rotulo: "mil páginas", cor: "#788B96", valor: paginas, meta: 1000 },
    { id: "p5k", nome: "Cinco mil páginas", como: "Somar 5 mil páginas lidas juntos", tipo: "paginas", rotulo: "5 mil páginas", cor: "#692536", valor: paginas, meta: 5000 },
    { id: "todos", nome: "Ninguém ficou para trás", como: "Uma leitura em que todo mundo terminou", tipo: "bingo", rotulo: "todo mundo leu", cor: "#59634F", valor: todosTerminaram ? 1 : 0, meta: 1 },
    { id: "notas", nome: "Todas as notas", como: "Uma leitura em que todo mundo deu nota", tipo: "pilha", rotulo: "todas as notas", cor: "#C6AA70", valor: todasAsNotas ? 1 : 0, meta: 1 },
    { id: "e1", nome: "Primeiro encontro", como: "Fazer o primeiro encontro", tipo: "dias", rotulo: "encontro", cor: "#D3A6A8", valor: passados, meta: 1 },
    { id: "e5", nome: "Cinco encontros", como: "Fazer 5 encontros", tipo: "dias", rotulo: "5 encontros", cor: "#B8785F", valor: passados, meta: 5 },
    { id: "ano", nome: "Um ano de clube", como: "Completar um ano juntos", tipo: "minutos", rotulo: "1 ano de clube", cor: "#692536", valor: dias, meta: 365 },
  ];
}

type Faixa = { id: string; categoria: string; sub: string; vencedores: LinhaRanking[] };

/** os destaques do período, um por faixa (empates aparecem juntos) */
function faixasDe(linhas: LinhaRanking[]): Faixa[] {
  const melhores = (valor: (l: LinhaRanking) => number | null, menor = false) => {
    const com = linhas.filter((l) => {
      const v = valor(l);
      return v !== null && v > 0;
    });
    if (!com.length) return [];
    const alvo = menor ? Math.min(...com.map((l) => valor(l)!)) : Math.max(...com.map((l) => valor(l)!));
    return com.filter((l) => valor(l) === alvo);
  };
  const n = (x: number, um: string, varios: string) => `${x.toLocaleString("pt-BR")} ${x === 1 ? um : varios}`;
  const lista: Faixa[] = [];
  const lider = melhores((l) => l.pontos);
  if (lider.length) lista.push({ id: "pontos", categoria: "mais pontos", sub: n(lider[0].pontos, "ponto", "pontos"), vencedores: lider });
  const leituras = melhores((l) => l.leituras);
  if (leituras.length) lista.push({ id: "leituras", categoria: "mais leituras", sub: n(leituras[0].leituras, "leitura terminada", "leituras terminadas"), vencedores: leituras });
  const paginas = melhores((l) => l.paginas);
  if (paginas.length) lista.push({ id: "paginas", categoria: "mais páginas", sub: n(paginas[0].paginas, "página", "páginas"), vencedores: paginas });
  const fichas = melhores((l) => l.fichas);
  if (fichas.length) lista.push({ id: "fichas", categoria: "mais fichas", sub: n(fichas[0].fichas, "ficha", "fichas"), vencedores: fichas });
  const prazo = melhores((l) => l.emDia);
  if (prazo.length) lista.push({ id: "prazo", categoria: "sempre no prazo", sub: n(prazo[0].emDia, "leitura no prazo", "leituras no prazo"), vencedores: prazo });
  const comMedia = linhas.filter((l) => l.media !== null);
  if (comMedia.length >= 2) {
    const generosa = melhores((l) => l.media);
    const exigente = melhores((l) => l.media, true);
    if (generosa.length && generosa[0].media !== exigente[0]?.media) {
      lista.push({ id: "generosa", categoria: "nota mais generosa", sub: `média ${generosa[0].media!.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ★`, vencedores: generosa });
      lista.push({ id: "exigente", categoria: "mais exigente", sub: `média ${exigente[0].media!.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ★`, vencedores: exigente });
    }
  }
  return lista;
}

/** Os destaques em faixas coloridas, no jeito da jornada: categoria em negrito, resultado grande, a foto de quem levou. */
export function FaixasDoRanking({ linhas, eu }: { linhas: LinhaRanking[]; eu: string | null }) {
  const faixas = faixasDe(linhas);
  if (!faixas.length) return null;
  const nome = (l: LinhaRanking) => (l.m.usuario_id === eu ? "você" : nomeCurto(l.m.pessoa.nome) || l.m.pessoa.usuario || "alguém");
  return (
    <ol className="overflow-hidden rounded-2xl">
      {faixas.map((f, i) => {
        const titulo = f.vencedores.length > 2 ? `${nome(f.vencedores[0])} e mais ${f.vencedores.length - 1}` : f.vencedores.map(nome).join(" e ");
        return (
          <li key={f.id} className={`relative flex flex-col justify-center px-5 py-3 ${i === 0 ? "min-h-[118px]" : "min-h-[84px]"} ${css.cor} ${css[`f${i % 6}`]}`}>
            <span className="block pr-24 text-[14px] leading-[22px] font-medium">
              <strong className="text-[17px] font-bold whitespace-nowrap">{f.categoria}</strong>
              <span className="whitespace-nowrap"> · {f.sub}</span>
            </span>
            <span className={`block pr-24 leading-[1.15] font-medium tracking-[-.025em] text-[var(--acento)] first-letter:uppercase ${i === 0 ? "text-[38px]" : "text-[28px]"}`}>{titulo}</span>
            <span aria-hidden className="absolute top-1/2 right-5 flex -translate-y-1/2 -space-x-3">
              {f.vencedores.slice(0, 3).map((v) => (
                <span key={v.m.usuario_id} className="block rounded-full ring-2 ring-[var(--faixa)]">
                  <Avatar pessoa={v.m.pessoa} tamanho={i === 0 ? 56 : 44} />
                </span>
              ))}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Medalha({ posicao }: { posicao: number }) {
  const cor = posicao === 1 ? "bg-manteiga text-ameixa" : posicao === 2 ? "bg-creme text-tinta" : posicao === 3 ? "bg-rosa-claro text-ameixa" : "bg-transparent text-cinza";
  return <span className={`grid size-7 flex-none place-items-center rounded-full text-[13px] font-semibold ${cor}`}>{posicao}</span>;
}

export function ListaRanking({ linhas, limite, eu }: { linhas: LinhaRanking[]; limite?: number; eu: string | null }) {
  const mostrar = limite ? linhas.slice(0, limite) : linhas;
  return (
    <ol className="space-y-2.5">
      {mostrar.map((l) => (
        <li key={l.m.usuario_id} className="flex items-center gap-3">
          <Medalha posicao={l.posicao} />
          <Avatar pessoa={l.m.pessoa} tamanho={32} />
          <div className="min-w-0 flex-1">
            <p className={`truncate text-[14px] font-semibold ${l.m.usuario_id === eu ? "text-bordo" : "text-tinta"}`}>
              {l.m.usuario_id === eu ? "Você" : nomeCurto(l.m.pessoa.nome) || l.m.pessoa.usuario || "Alguém"}
            </p>
            <p className="text-[12px] text-cinza">
              {l.leituras === 1 ? "1 leitura" : `${l.leituras} leituras`}
              {l.emDia ? ` · ${l.emDia} no prazo` : ""} · {l.fichas === 1 ? "1 ficha" : `${l.fichas} fichas`}
            </p>
          </div>
          <span className="flex-none text-[14px] font-semibold text-ameixa">{l.pontos}</span>
        </li>
      ))}
    </ol>
  );
}

export function GradeSelos({ lista, compacta }: { lista: SeloDoClube[]; compacta?: boolean }) {
  return (
    <ul className={compacta ? "flex gap-3 overflow-x-auto pb-2" : "grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-5"}>
      {lista.map((s) => {
        const ganhou = s.valor >= s.meta;
        return (
          <li key={s.id} className={`flex flex-col items-center text-center ${compacta ? "w-[84px] flex-none" : ""}`}>
            <span className={ganhou ? "" : "opacity-45 grayscale"}>
              <Selo tipo={s.tipo} numero={s.numero} rotulo={s.rotulo} cor={s.cor} estado={ganhou ? "concluido" : "encerrado"} tamanho={compacta ? 60 : 72} />
            </span>
            <span className="mt-1.5 text-[12px] leading-tight font-semibold text-tinta">{s.nome}</span>
            {!compacta ? (
              <span className="mt-0.5 text-[11px] leading-snug text-cinza">
                {ganhou ? "Conquistado" : s.meta > 1 ? `${Math.min(s.valor, s.meta).toLocaleString("pt-BR")} de ${s.meta.toLocaleString("pt-BR")}` : s.como}
              </span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/** Página inteira: ranking por ano (ou desde o início), como os pontos funcionam e todos os selos. */
export function PaginaConquistas() {
  const { clube, membros, livros, encontros, eu } = useClube();
  const d = useDadosDoClube();
  const anos = useMemo(() => {
    const s = new Set(livros.filter((l) => l.estado !== "sugerido").map(anoDe));
    s.add(new Date().getFullYear());
    return [...s].sort((a, b) => b - a);
  }, [livros]);
  const [ano, setAno] = useState<number | null>(anos[0]);
  const linhas = useMemo(() => (d ? ranking(membros, livros, d, ano) : []), [d, membros, livros, ano]);
  const lista = useMemo(() => (d ? selos(clube, membros, livros, encontros, d) : []), [d, clube, membros, livros, encontros]);
  return (
    <div className="px-6 pt-5 lg:px-0">
      <Link href={`/clubes/${clube.id}`} className="-ml-1 inline-flex min-h-11 items-center px-1 text-[13px] font-semibold text-bordo">
        ← Voltar
      </Link>
      <h2 className="mt-1 font-revista text-[30px] text-ameixa">Conquistas do clube</h2>

      <section aria-labelledby="ranking" className="mt-5">
        <h3 id="ranking" className="font-revista text-[22px] text-ameixa">
          Ranking
        </h3>
        <div role="group" aria-label="Período" className="mt-2 flex flex-wrap gap-2">
          {[...anos.map((a) => [a, String(a)] as const), [null, "Desde o início"] as const].map(([v, nome]) => (
            <button
              key={nome}
              type="button"
              aria-pressed={ano === v}
              onClick={() => setAno(v)}
              className={`min-h-9 rounded-pill border px-3.5 text-[13px] font-semibold ${ano === v ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
            >
              {nome}
            </button>
          ))}
        </div>
        {d ? (
          <div className="mt-4">
            <FaixasDoRanking linhas={linhas} eu={eu} />
          </div>
        ) : null}
        <div className="mt-4 rounded-2xl border border-linha bg-creme-quente p-4">{d ? <ListaRanking linhas={linhas} eu={eu} /> : <p className="text-[13px] text-cinza">Carregando…</p>}</div>
        <p className="mt-2 text-[12px] leading-relaxed text-cinza">
          Pontos: 3 por leitura do clube terminada, +1 quando termina dentro do prazo e 2 por ficha deixada. Conta só o que acontece no clube.
        </p>
      </section>

      <section aria-labelledby="selos" className="mt-8">
        <h3 id="selos" className="font-revista text-[22px] text-ameixa">
          Selos do clube
        </h3>
        <p className="mt-1 text-[13px] text-cinza">Conquistas de todo mundo junto.</p>
        <div className="mt-4">{d ? <GradeSelos lista={lista} /> : null}</div>
      </section>
    </div>
  );
}
