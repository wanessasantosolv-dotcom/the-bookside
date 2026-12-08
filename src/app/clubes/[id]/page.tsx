"use client";

import Link from "next/link";
import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { BlocoDaFase } from "@/components/clube/BlocoDaFase";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { ResumoConquistas } from "@/components/clube/Conquistas";
import { useClube } from "@/components/clube/Contexto";
import { FaseEncontro, FaseEscolher, FaseFechar, NotaPendente } from "@/components/clube/Fases";
import { adicionarLidoAoClube, fichasDoClube, type Ficha, type LivroDoClube } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";

/** Primeiros passos de quem acabou de criar o clube. Some sozinho quando tudo estiver feito. */
function PrimeirosPassos() {
  const { clube, membros, livros, encontros, organizo, modoEncontro } = useClube();
  if (!organizo) return null;
  const passos = [
    { feito: membros.length > 1, nome: "Convidar pessoas", href: `/clubes/${clube.id}/pessoas` },
    { feito: livros.length > 0, nome: "Sugerir ou escolher o primeiro livro" },
    ...(modoEncontro === "sempre" ? [{ feito: encontros.length > 0, nome: "Marcar o primeiro encontro" }] : []),
  ];
  if (passos.every((p) => p.feito) || livros.some((l) => l.estado === "lido")) return null;
  return (
    <section aria-label="Primeiros passos" className="rounded-2xl bg-rosa-fundo/60 p-5">
      <p className="font-revista text-[20px] text-ameixa">Primeiros passos</p>
      <ol className="mt-3 space-y-2">
        {passos.map((p, i) => (
          <li key={p.nome} className="flex items-center gap-3 text-[14px]">
            <span className={`grid size-6 flex-none place-items-center rounded-full text-[12px] font-semibold ${p.feito ? "bg-bordo text-creme" : "border border-bordo/40 text-bordo"}`}>
              {p.feito ? "✓" : i + 1}
            </span>
            {p.href && !p.feito ? (
              <Link href={p.href} className="font-semibold text-bordo underline-offset-4 hover:underline">
                {p.nome}
              </Link>
            ) : (
              <span className={p.feito ? "text-cinza line-through" : "text-tinta"}>{p.nome}</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Quem organiza monta o histórico: um livro que o clube leu antes de usar o app. */
function AdicionarLido() {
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
      await adicionarLidoAoClube(clube.id, livro, new Date(`${mes}-15T12:00:00`).toISOString());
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
      <button type="button" onClick={() => setAberto(true)} className="min-h-11 text-[13px] font-semibold text-bordo">
        + Adicionar livro já lido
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

function Lidos() {
  const { lidos, organizo } = useClube();
  const fichas = useConsulta(() => fichasDoClube(lidos.map((l) => l.id)), [lidos.map((l) => l.id).join()]);
  if (!lidos.length)
    return organizo ? (
      <section aria-label="Livros já lidos" className="mt-8">
        <h2 className="font-revista text-[22px] text-ameixa">Já lemos</h2>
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
        <h2 id="lidos" className="font-revista text-[22px] text-ameixa">
          Já lemos <span className="text-[15px] text-cinza">· {lidos.length}</span>
        </h2>
        {organizo ? <AdicionarLido /> : null}
      </div>
      <Link href={`/clubes/${lidos[0].clube_id}/ano`} className="mt-1 inline-flex min-h-10 items-center gap-1.5 text-[13px] font-semibold text-bordo">
        ✦ O ano do clube em livros
      </Link>
      <ul className="mt-3 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-5 lg:grid-cols-6">
        {lidos.map((l) => {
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

export default function ClubePage() {
  const { fase } = useClube();
  return (
    <div className="space-y-4 px-6 pt-5 lg:px-0">
      <BlocoDaFase key={fase} />
      <PrimeirosPassos />
      {fase === "escolher" ? (
        <>
          <FaseEscolher />
          <NotaPendente />
        </>
      ) : fase === "lendo" || fase === "encontro" ? (
        // o livro sempre em cima; se há encontro marcado, o cartãozinho dele vem embaixo
        <FaseEncontro />
      ) : (
        <FaseFechar />
      )}
      <ResumoConquistas />
      <Lidos />
    </div>
  );
}
