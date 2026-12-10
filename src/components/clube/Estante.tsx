"use client";

import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { GradeSelos, selos, useDadosDoClube } from "@/components/clube/Conquistas";
import { useClube } from "@/components/clube/Contexto";
import { PeriodoDoClube, useAnosDoClube } from "@/components/clube/Periodo";
import { anoDe } from "@/components/clube/Conquistas";
import { adicionarLidoAoClube, fichasDoClube, type Ficha, type LivroDoClube } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";

/** Quem organiza monta o histórico: um livro que o clube leu antes de usar o app. */
export function AdicionarLido({ rotulo = "+ Adicionar livro já lido", className = "min-h-11 text-[13px] font-semibold text-bordo", aoAdicionar }: { rotulo?: string; className?: string; aoAdicionar?: (l: LivroDoClube["livro"]) => void }) {
  const { clube, recarregar } = useClube();
  const hoje = new Date();
  const [aberto, setAberto] = useState(false);
  const [livro, setLivro] = useState<LivroDoClube["livro"] | null>(null);
  const [mes, setMes] = useState(`${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const fechar = () => {
    setAberto(false);
    setLivro(null);
    setErro(false);
  };
  async function salvar() {
    if (!livro) return;
    setOcupado(true);
    setErro(false);
    try {
      await adicionarLidoAoClube(clube.id, livro, new Date(Math.min(Date.parse(`${mes}-15T12:00:00`), Date.now())).toISOString());
      aoAdicionar?.(livro);
      fechar();
      recarregar();
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }
  if (!aberto)
    return (
      <button type="button" onClick={() => setAberto(true)} className={className}>
        {rotulo}
      </button>
    );
  if (!livro)
    return (
      <div className="mt-3">
        <BuscarLivro rotulo="Qual livro o clube leu?" acao="Escolher" aoFechar={fechar} aoEscolher={(l) => setLivro(l)} />
      </div>
    );
  return (
    <div className="mt-3 rounded-2xl border border-linha bg-creme-quente p-4">
      <p className="text-[14px] text-tinta">
        <b className="font-semibold">{livro.titulo}</b> <span className="text-cinza">· {livro.autor}</span>
      </p>
      <label className="mt-3 block">
        <span className="text-[12px] font-semibold text-cinza">Quando o clube terminou</span>
        <input
          type="month"
          value={mes}
          max={`${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`}
          onChange={(e) => setMes(e.target.value)}
          className="mt-1 block w-full rounded-xl border border-linha bg-creme px-4 py-2.5 text-[15px]"
        />
      </label>
      <p className="mt-2 text-[12px] text-cinza">Depois, cada pessoa pode abrir o livro e deixar a nota dela.</p>
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={ocupado || !mes} onClick={salvar} className="min-h-11 flex-1 rounded-pill bg-bordo px-5 text-[14px] font-semibold text-creme disabled:opacity-50">
          {ocupado ? "Adicionando…" : "Adicionar aos lidos"}
        </button>
        <button type="button" onClick={() => setLivro(null)} className="min-h-11 rounded-pill border border-bordo/40 px-4 text-[14px] font-semibold text-bordo">
          Trocar livro
        </button>
      </div>
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu para adicionar. Tente de novo.</p> : null}
    </div>
  );
}

export function Lidos() {
  const { lidos, livros, organizo } = useClube();
  const anos = useAnosDoClube(livros);
  const [ano, setAno] = useState<number | null>(null);
  const doPeriodo = ano === null ? lidos : lidos.filter((l) => anoDe(l) === ano);
  const fichas = useConsulta(() => fichasDoClube(lidos.map((l) => l.id)), [lidos.map((l) => l.id).join()]);
  if (!lidos.length)
    return organizo ? (
      <section aria-label="Livros já lidos" className="mt-8">
        <Titulo>já lemos</Titulo>
        <p className="mt-1 text-[13px] text-cinza">O clube já existia antes do app? Adicione os livros que vocês leram.</p>
        <AdicionarLido />
      </section>
    ) : null;
  const mediaDe = (id: string) => {
    const ns = (fichas.dados ?? []).filter((f: Ficha) => f.clube_livro_id === id && f.nota).map((f) => f.nota as number);
    return ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null;
  };
  return (
    <section aria-labelledby="lidos" className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <Titulo id="lidos">
          já lemos <span className="text-[15px] text-cinza">· {doPeriodo.length}</span>
        </Titulo>
        <PeriodoDoClube anos={anos} ano={ano} onMudar={setAno} />
      </div>
      {organizo ? <AdicionarLido /> : null}
      {!doPeriodo.length ? <p className="mt-3 text-[13px] text-cinza">Nenhum livro terminado em {ano}.</p> : null}
      <ul className="mt-3 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-5 lg:grid-cols-6">
        {doPeriodo.map((l) => {
          const m = mediaDe(l.id);
          return (
            <li key={l.id}>
              <Link href={`/clubes/${l.clube_id}/livro/${l.id}`} className="block">
              <CapaAuto livro={l.livro} className="aspect-[2/3] w-full rounded-[4px] shadow-sm" />
              <p className="mt-1.5 line-clamp-2 text-[12px] font-semibold leading-snug text-tinta">{l.livro.titulo}</p>
              <p className="text-[11px] text-cinza">
                {m !== null ? `${m.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ★` : "sem notas"}
                {l.encerrado_em ? ` · ${new Date(l.encerrado_em).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).replace(".", "")}` : ""}
              </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}


/** Os selos coletivos, na estante: o que o clube conquistou lendo junto. */
export function SelosDaEstante() {
  const { clube, membros, livros, encontros } = useClube();
  const d = useDadosDoClube();
  const lista = useMemo(() => (d ? selos(clube, membros, livros, encontros, d) : []), [d, clube, membros, livros, encontros]);
  if (!d) return null;
  const ganhos = lista.filter((s) => s.valor >= s.meta).length;
  return (
    <section aria-labelledby="selos" className="mt-10">
      <Titulo id="selos">
        selos do clube <span className="text-[15px] text-cinza">· {ganhos} de {lista.length}</span>
      </Titulo>
      <p className="mt-1 text-[13px] text-cinza">Conquistas de todo mundo junto.</p>
      <div className="mt-4">
        <GradeSelos lista={lista} />
      </div>
    </section>
  );
}
