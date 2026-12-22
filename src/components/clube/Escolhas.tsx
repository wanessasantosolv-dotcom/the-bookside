"use client";

import Link from "next/link";
import { CapaAuto } from "@/components/CapaAuto";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { PrateleirasDoClube } from "@/components/clube/PrateleirasDoClube";
import { Titulo } from "@/components/ui/Titulo";
import { tituloLimpo } from "@/lib/titulo-limpo";

export function AtalhoEscolhas() {
  const { clube, fase, jeito, rodizio, sugeridos, votacao, eu } = useClube();
  const vez = rodizio.vez;
  const quem = vez?.usuario_id === eu ? "você" : nomeCurto(vez?.pessoa.nome) || vez?.pessoa.usuario;
  const detalhe = jeito === "rodizio" && quem ? `${quem} ${fase === "escolher" ? "escolhe agora" : "escolhe depois"}`
    : jeito === "votacao" && fase === "escolher" && votacao.aberta ? (votacao.encerrada ? "votação encerrada" : "votação aberta")
    : jeito === "sorteio" ? "escolha por sorteio" : "sugestões do clube";
  return (
    <Link id={fase === "escolher" ? "minha-acao" : undefined} href={`/clubes/${clube.id}/escolhas`} className="m-3 flex min-w-0 items-center gap-3 rounded-2xl bg-[var(--club-claro,var(--color-rosa-claro))] px-3.5 py-3 text-ameixa lg:m-4">
      <span aria-hidden className="grid size-10 flex-none place-items-center rounded-xl border border-current/20 text-bordo">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 6c-2.5-1.7-5-2-9-1v13c4-1 6.5-.7 9 1 2.5-1.7 5-2 9-1V5c-4-1-6.5-.7-9 1Zm0 0v13M6 9h3m-3 4h3"/><path d="M15 9a1.8 1.8 0 1 1 2.1 2.8c-.6.3-1.1.6-1.1 1.3m0 2.4h.01"/></svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">próxima leitura</span>
        <span className="block text-[12px] leading-snug opacity-80">{detalhe} · {sugeridos.length} {sugeridos.length === 1 ? "sugestão" : "sugestões"}</span>
      </span>
      <span className="flex-none text-[12px] font-semibold text-bordo">ver escolhas ›</span>
    </Link>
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
      <p className="mt-0.5 truncate text-[11px] text-bordo" title={`por ${por}`}>por {por}</p>
    </>;
  };
  return (
    <section id="queremos-ler" aria-labelledby="titulo-queremos" className="scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Titulo id="titulo-queremos">queremos ler <span className="text-[15px] text-cinza">· {livros.length}</span></Titulo>
        {!naAbaEscolhas ? <Link href={`/clubes/${clube.id}/escolhas`} className="inline-flex min-h-10 items-center text-[13px] font-semibold text-bordo">ver escolhas ›</Link> : null}
      </div>
      {livros.length ? (
        emPrateleiras ? <PrateleirasDoClube livros={livros} legenda={legenda} semLink /> :
        <ul className="mt-3 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-5 lg:grid-cols-6">
          {livros.map(l => (
              <li key={l.id} className="min-w-0">
                <CapaAuto livro={l.livro} className="aspect-[2/3] w-full rounded-[5px] shadow-sm" />
                <div className="mt-1.5">{legenda(l)}</div>
              </li>
          ))}
        </ul>
      ) : <p className="mt-2 rounded-2xl border border-dashed border-linha px-4 py-5 text-[13px] text-cinza">As próximas histórias começam com uma sugestão.</p>}
      {!naAbaEscolhas && souMembro && !(jeito === "votacao" && votacao.aberta) && !(jeito === "sorteio" && fase === "escolher" && (clube.metas as { sorteioAtual?: unknown } | null)?.sorteioAtual) ? <Link href={`/clubes/${clube.id}/escolhas#sugerir`} className="mt-3 flex min-h-11 items-center justify-center rounded-pill border border-bordo/40 text-[14px] font-semibold text-bordo">+ sugerir livro</Link> : null}
    </section>
  );
}

export function EstanteEstamosLendo({ emPrateleiras = false }: { emPrateleiras?: boolean }) {
  const { lendo, clube } = useClube();
  if (!lendo) return emPrateleiras ? <section><Titulo>estamos lendo</Titulo><p className="mt-4 text-sm text-cinza">Nenhuma leitura em andamento.</p><Link href={`/clubes/${clube.id}/escolhas`} className="mt-2 inline-flex min-h-11 items-center font-semibold text-bordo">ver escolhas ›</Link></section> : null;
  const agendado = !!lendo.iniciado_em && lendo.iniciado_em.slice(0, 10) > new Date().toLocaleDateString("sv-SE");
  return (
    <section aria-labelledby="titulo-estamos-lendo">
      <Titulo id="titulo-estamos-lendo">{agendado ? "próxima leitura" : "estamos lendo"}</Titulo>
      {emPrateleiras ? <PrateleirasDoClube livros={[lendo]} legenda={l => <>
        <p className="text-[12px] font-semibold leading-snug text-tinta">{tituloLimpo(l.livro.titulo)}</p>
        <p className="text-[11px] text-cinza">{l.livro.autor}</p>
      </>} /> : <Link href={`/clubes/${clube.id}/livro/${lendo.id}`} className="mt-3 flex items-center gap-4 rounded-2xl border border-linha bg-creme-quente p-3">
        <CapaAuto livro={lendo.livro} className="h-[102px] w-[68px] flex-none rounded-[5px] shadow-sm" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-tinta">{tituloLimpo(lendo.livro.titulo)}</p>
          <p className="mt-1 text-[13px] text-cinza">{lendo.livro.autor}</p>
          <p className="mt-2 text-[12px] font-semibold text-bordo">ver leitura ›</p>
        </div>
      </Link>}
    </section>
  );
}
