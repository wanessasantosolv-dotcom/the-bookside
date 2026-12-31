"use client";

import Link from "next/link";
import { AbrirLivro } from "@/components/clube/AbrirLivro";
import { CapaAuto } from "@/components/CapaAuto";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { MudarSugestao } from "@/components/clube/MudarSugestao";
import { PrateleirasDoClube } from "@/components/clube/PrateleirasDoClube";
import vivo from "@/components/comunidade/Comunidade.module.css";
import { usePintura } from "@/components/comunidade/cores";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import lavado from "@/components/ui/Lavado.module.css";
import { Titulo } from "@/components/ui/Titulo";
import type { LivroDoClube } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

export function AtalhoEscolhas() {
  const { clube, fase, jeito, rodizio, sugeridos, votacao, eu } = useClube();
  const vez = rodizio.vez;
  const quem = vez?.usuario_id === eu ? "você" : nomeCurto(vez?.pessoa.nome) || vez?.pessoa.usuario;
  const detalhe = jeito === "rodizio" && quem ? `${quem} ${fase === "escolher" ? "escolhe agora" : "escolhe depois"}`
    : jeito === "votacao" && fase === "escolher" && votacao.aberta ? (votacao.encerrada ? "votação encerrada" : "votação aberta")
    : jeito === "sorteio" ? "escolha por sorteio" : "sugestões do clube";
  return (
    <Link href={`/clubes/${clube.id}/estante`} className={`${lavado.amarelo} flex min-w-0 items-center gap-4 rounded-3xl p-3 pr-4`}>
      <span aria-hidden className="flex min-w-10 flex-none -space-x-3">
        {sugeridos.length ? sugeridos.slice(0, 2).map((l) => <CapaAuto key={l.id} livro={l.livro} className="w-9 [&>span:last-child]:hidden" />) : <Estrela className="m-2 size-6" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-tight font-semibold">próxima leitura</span>
        <span className="mt-1 block text-[12px] leading-snug">{detalhe}{sugeridos.length ? ` · ${sugeridos.length} ${sugeridos.length === 1 ? "ideia" : "ideias"}` : ""}</span>
      </span>
      <svg aria-hidden className="size-4 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg>
    </Link>
  );
}

/** uma ideia de livro do clube: a faixa na cor da capa, de quem é e quem votou */
export function FaixaDaIdeia({ l }: { l: LivroDoClube }) {
  const { membros, eu } = useClube();
  const pessoa = membros.find((m) => m.usuario_id === l.sugerido_por)?.pessoa;
  const por = l.sugerido_por === eu ? "sua ideia" : `ideia de ${nomeCurto(pessoa?.nome) || pessoa?.usuario || "alguém do clube"}`;
  return (
    <div style={usePintura(l.livro)} className={`${vivo.vivo} flex items-center gap-3 rounded-2xl p-2 pr-4`}>
      <AbrirLivro rotulado livro={l.livro} className="flex min-w-0 flex-1 items-center gap-3">
        <CapaAuto livro={l.livro} className="w-10 flex-none [&>span:last-child]:hidden" />
        <span className="min-w-0 flex-1"><span className="line-clamp-2 text-[15px] leading-tight font-semibold">{tituloLimpo(l.livro.titulo)}</span><span className="mt-1 block truncate text-[12px]">{por}</span></span>
      </AbrirLivro>
      {l.votos.length ? <span aria-label={`${l.votos.length} ${l.votos.length === 1 ? "voto" : "votos"}`} className="flex flex-none -space-x-2">{l.votos.slice(0, 4).map((v) => <Avatar key={v.usuario_id} pessoa={membros.find((m) => m.usuario_id === v.usuario_id)?.pessoa ?? null} tamanho={28} />)}</span> : null}
      <MudarSugestao l={l} className="-mr-3" />
    </div>
  );
}

export function EstanteQueremos({ naAbaEscolhas = false, emPrateleiras = false }: { naAbaEscolhas?: boolean; emPrateleiras?: boolean }) {
  const { clube, sugeridos, membros, eu, souMembro, jeito, votacao, fase } = useClube();
  // As sugestões são registros do clube, não cópias da biblioteca pessoal.
  // Só a leitura escolhida sai da lista quando muda de estado.
  const livros = [...sugeridos].sort((a, b) => a.criado_em.localeCompare(b.criado_em));
  const legenda = (l: (typeof livros)[number]) => {
    const pessoa = membros.find(m => m.usuario_id === l.sugerido_por)?.pessoa;
    const por = l.sugerido_por === eu ? "você" : nomeCurto(pessoa?.nome) || pessoa?.usuario || "membro do clube";
    return <>
      <p className="line-clamp-2 text-[12px] font-semibold leading-snug text-tinta">{tituloLimpo(l.livro.titulo)}</p>
      <p className="truncate text-[11px] text-cinza">{l.livro.autor}</p>
      <p className="mt-1 truncate text-[11px] text-bordo" title={`por ${por}`}>por {por}</p>
    </>;
  };
  return (
    <section id="queremos-ler" aria-labelledby="titulo-queremos" className="scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Titulo id="titulo-queremos">{naAbaEscolhas ? "as ideias" : "queremos ler"}</Titulo>
        {!naAbaEscolhas ? <Link href={`/clubes/${clube.id}/estante`} className="inline-flex min-h-10 items-center text-[13px] font-semibold text-bordo">ver escolhas ›</Link> : <span className="text-[13px] text-cinza">{livros.length} {livros.length === 1 ? "livro" : "livros"}</span>}
      </div>
      {livros.length ? (
        emPrateleiras ? <PrateleirasDoClube livros={livros} legenda={legenda} semLink /> :
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">{livros.map((l) => <li key={l.id} className="min-w-0"><FaixaDaIdeia l={l} /></li>)}</ul>
      ) : <p className="mt-2 text-[13px] text-cinza">as próximas histórias começam com uma sugestão.</p>}
      {!naAbaEscolhas && souMembro && !(jeito === "votacao" && votacao.aberta) && !(jeito === "sorteio" && fase === "escolher" && (clube.metas as { sorteioAtual?: unknown } | null)?.sorteioAtual) ? <Link href={`/clubes/${clube.id}/estante#sugerir`} className="mt-3 flex min-h-11 items-center justify-center rounded-pill border border-bordo/40 text-[15px] font-semibold text-bordo">+ sugerir livro</Link> : null}
    </section>
  );
}

export function EstanteEstamosLendo({ emPrateleiras = false }: { emPrateleiras?: boolean }) {
  const { lendo, clube } = useClube();
  if (!lendo) return emPrateleiras ? <section><Titulo>estamos lendo</Titulo><p className="mt-4 text-sm text-cinza">Nenhuma leitura em andamento.</p><Link href={`/clubes/${clube.id}/estante`} className="mt-2 inline-flex min-h-11 items-center font-semibold text-bordo">ver escolhas ›</Link></section> : null;
  const agendado = !!lendo.iniciado_em && lendo.iniciado_em.slice(0, 10) > new Date().toLocaleDateString("sv-SE");
  return (
    <section aria-labelledby="titulo-estamos-lendo">
      <Titulo id="titulo-estamos-lendo">{agendado ? "próxima leitura" : "estamos lendo"}</Titulo>
      {emPrateleiras ? <PrateleirasDoClube livros={[lendo]} legenda={l => <>
        <p className="text-[12px] font-semibold leading-snug text-tinta">{tituloLimpo(l.livro.titulo)}</p>
        <p className="text-[11px] text-cinza">{l.livro.autor}</p>
      </>} /> : <Link href={`/clubes/${clube.id}/livro/${lendo.id}`} className="mt-3 flex items-center gap-4 rounded-2xl border border-linha bg-creme-quente p-3">
        <CapaAuto livro={lendo.livro} className="h-[102px] w-[68px] flex-none rounded-[4px] shadow-sm" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-tinta">{tituloLimpo(lendo.livro.titulo)}</p>
          <p className="mt-1 text-[13px] text-cinza">{lendo.livro.autor}</p>
          <p className="mt-2 text-[12px] font-semibold text-bordo">ver leitura ›</p>
        </div>
      </Link>}
    </section>
  );
}
