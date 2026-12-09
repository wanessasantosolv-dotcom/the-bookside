"use client";

/* eslint-disable @next/next/no-img-element */
import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { Emblema } from "@/components/clube/Emblema";
import { LerJunto } from "@/components/coread/LerJunto";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { Avatares } from "@/components/clube/Pecas";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { encontrosDe, meusClubes, modoDe, progressoDoClube, type Encontro, type Progresso, type ResumoClube } from "@/lib/clubes";
import { emblemaDe, estiloDaIdentidade, lerIdentidade, paletaDe } from "@/lib/identidade";
import { minhasLeiturasJuntas, type LeituraJunta, type PessoaNaLeitura } from "@/lib/lerjunto";
import { pessoasPorId, useConsulta, useMeuId } from "@/lib/social";

/*
 * Comunidade — entre leitores. Mistura das opções B e C:
 *  · os livros primeiro: o que você está lendo com outras pessoas (clubes e
 *    leituras a dois), com capa, progresso e atualização de página ali mesmo;
 *  · seus clubes e suas leituras compartilhadas, em listas enxutas.
 */

type LeituraComPessoas = LeituraJunta & { pessoas: PessoaNaLeitura[] };
type Dados = {
  clubes: ResumoClube[];
  pessoas: Awaited<ReturnType<typeof pessoasPorId>>;
  encontros: (Encontro & { clube: ResumoClube })[];
  progresso: Progresso[];
  leituras: LeituraComPessoas[];
};

export function Comunidade() {
  return (
    <AppShell aba="clubes">
      <div className="flex flex-1 flex-col px-5 pt-3 pb-12 lg:bg-jornal lg:px-12 lg:pt-8">
        <div className="mx-auto w-full max-w-[1120px]">
          <ComConta>
            <Conteudo />
          </ComConta>
        </div>
      </div>
    </AppShell>
  );
}

type Aba = "clubes" | "junto";

function Conteudo() {
  const eu = useMeuId();
  const [aba, setAba] = useState<Aba>("clubes");
  useEffect(() => { const ler = () => { const a = new URLSearchParams(window.location.search).get("aba"); setAba(a === "junto" ? a : "clubes"); }; ler(); window.addEventListener("popstate", ler); return () => window.removeEventListener("popstate", ler); }, []);
  function trocar(a: Aba) { setAba(a); const u = new URL(window.location.href); if (a === "clubes") u.searchParams.delete("aba"); else u.searchParams.set("aba", a); u.searchParams.delete("codigo"); u.searchParams.delete("concluidos"); window.history.pushState(null, "", u); }
  const leiturasConsulta = useConsulta(minhasLeiturasJuntas, [eu]);
  const listaClubes = useConsulta(meusClubes, [eu]);
  const clubes = listaClubes.dados;
  const detalhes = useConsulta(async () => {
    if (!clubes) return null;
    const [pessoas, todos, progresso] = await Promise.all([
      pessoasPorId(clubes.flatMap((c) => c.membros)),
      Promise.all(clubes.map((c) => encontrosDe(c.id).catch(() => [] as Encontro[]))),
      progressoDoClube(clubes.map((c) => c.lendo?.id).filter((x): x is string => !!x)).catch(() => [] as Progresso[]),
    ]);
    const agora = new Date().toISOString();
    const encontros = clubes
      .flatMap((c, i) => todos[i].filter((e) => e.quando >= agora).map((e) => ({ ...e, clube: c })))
      .sort((a, b) => a.quando.localeCompare(b.quando));
    return { pessoas, encontros, progresso };
  }, [clubes]);

  const d: Dados | undefined = clubes || leiturasConsulta.dados ? {
    clubes: clubes ?? [],
    pessoas: detalhes.dados?.pessoas ?? new Map(),
    encontros: detalhes.dados?.encontros ?? [],
    progresso: detalhes.dados?.progresso ?? [],
    leituras: leiturasConsulta.dados ?? [],
  } : undefined;
  const recarregar = () => { listaClubes.recarregar(); detalhes.recarregar(); leiturasConsulta.recarregar(); };
  const convites = (leiturasConsulta.dados ?? []).filter((l) => !l.encerrada_em && l.pessoas.some((p) => p.usuario_id === eu && p.estado === "convidada"));

  return <>
    <header className="flex items-center justify-between gap-3">
      <Titulo nivel="tela">comunidade</Titulo>
      <Link href="/co-read?aba=convites" className="flex min-h-10 items-center gap-2 rounded-full border border-linha px-3 text-xs font-semibold text-bordo">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>Convites{convites.length ? ` (${convites.length})` : ""}
      </Link>
    </header>
    <nav aria-label="Comunidade" className="mx-auto my-5 flex w-fit gap-1 rounded-full bg-creme-quente p-1">
      {([["clubes","Clubes"],["junto","Ler junto"]] as const).map(([id,n])=><button key={id} type="button" aria-pressed={aba===id} onClick={()=>trocar(id)} className={`flex min-h-10 items-center gap-2 rounded-full px-4 text-sm whitespace-nowrap sm:px-5 ${aba===id?"bg-creme font-semibold text-bordo shadow-sm":"text-cinza"}`}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{id==="clubes"?<><circle cx="9" cy="8" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5"/></>:<><path d="M12 7c-3-3-6-4-9-3v15c3-1 6 0 9 3 3-3 6-4 9-3V4c-3-1-6 0-9 3v15"/></>}</svg>{n}</button>)}
    </nav>
    {aba==="clubes"?<>
      {listaClubes.erro?<ErroOuFalta erro={listaClubes.erro} onTentar={listaClubes.recarregar}/>:null}
      {listaClubes.carregando&&!clubes?<p className="py-8 text-sm text-cinza" role="status">Carregando clubes…</p>:d?<SeusClubes clubes={d.clubes} dados={d}/>:null}
      <Link href="/clubes/entrar" className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-xl border border-dashed border-bege px-4 text-sm text-bordo"><Estrela className="size-3.5" />entrar em um clube com convite</Link>
    </>:<>
      <LerJunto aoMudar={recarregar}/>
    </>}
  </>;
}

/* ───────── seus clubes: lista enxuta com a ação do momento ───────── */

function SeusClubes({ clubes, dados }: { clubes: ResumoClube[]; dados: Dados }) {
  return (
    <section aria-labelledby="c-clubes" className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <Titulo id="c-clubes">
          seus clubes
        </Titulo>
        <Link href="/clubes/novo" className="flex h-11 flex-none items-center gap-1.5 rounded-full bg-bordo pr-5 pl-4 text-[14px] font-semibold text-creme hover:bg-bordo-suave">
          <Estrela className="size-3.5" />
          novo clube
        </Link>
      </div>
      {clubes.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {clubes.map((c) => (
            <CartaoClube key={c.id} c={c} dados={dados} />
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-tinta-suave">
          Você ainda não está em nenhum clube.{" "}
          <Link href="/clubes/entrar" className="font-semibold text-bordo">
            Entrar com convite
          </Link>
        </p>
      )}
    </section>
  );
}

function CartaoClube({ c, dados }: { c: ResumoClube; dados: Dados }) {
  const ident = lerIdentidade(c.identidade);
  const usaEmblema = ident && (ident.emblema?.noAvatar || !c.foto);
  const pessoas = c.membros.map((id) => dados.pessoas.get(id)!).filter(Boolean);
  const base = `/clubes/${c.id}`;
  const lendo = c.lendo;
  const prog = lendo ? dados.progresso.filter((p) => p.clube_livro_id === lendo.id) : [];
  const concluiram = prog.filter((p) => p.status === "terminei").length;
  const votacao = !lendo && c.sugestoes && modoDe(c) === "votacao";
  const quantos = c.membros.length;
  // cada clube é uma carteirinha pequena, na cor, na letra e com o selo dele
  return <li style={ident ? estiloDaIdentidade(ident) : undefined} className="flex min-w-0 flex-col overflow-hidden rounded-[20px] bg-bordo text-creme">
    <Link href={base} className="flex items-center gap-4 p-4 text-creme">
      <span className="flex-none">
        {usaEmblema ? (
          <Emblema nome={c.nome} e={{ ...emblemaDe(ident!, c.nome), fundo: emblemaDe(ident!, c.nome).tinta, tinta: emblemaDe(ident!, c.nome).fundo }} paleta={paletaDe(ident!)} furo="var(--color-bordo)" tamanho={72} className="block" />
        ) : c.foto ? (
          <img src={c.foto} alt="" className="block size-[72px] rounded-full border-[3px] border-creme object-cover" />
        ) : (
          <span className="relative grid size-[72px] place-items-center text-creme">
            <Estrela className="absolute inset-0 size-full" />
            <span className="relative font-revista text-[24px] text-bordo italic">{c.nome.charAt(0)}</span>
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <h3 className="nome-do-clube line-clamp-2 text-[21px] leading-tight break-words text-creme">{c.nome}</h3>
        <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
          <Avatares pessoas={pessoas.slice(0, 4)} tamanho={20} />
          <span className="whitespace-nowrap opacity-80">{quantos} {quantos === 1 ? "pessoa" : "pessoas"}</span>
        </span>
      </span>
      <span aria-hidden className="flex-none text-lg">›</span>
    </Link>
    <div className="mx-2.5 mt-auto mb-2.5 flex min-h-[94px] items-center rounded-[14px] bg-creme-quente p-3 text-tinta">
      {lendo ? (
        <Link href={base} className="flex w-full items-center gap-3">
          <CapaAuto livro={lendo.livro} className="w-[44px] flex-none [&>span:last-child]:hidden" />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-[11px] text-cinza"><Estrela className="size-2.5 text-bordo" />leitura do clube</span>
            <span className="line-clamp-1 text-sm font-semibold text-ameixa">{lendo.livro.titulo}</span>
            <span className="mt-0.5 block text-xs text-cinza">{concluiram} de {quantos} concluíram</span>
            <span className="mt-1.5 block h-1 rounded-full bg-linha"><span className="block h-full rounded-full bg-bordo" style={{ width: `${Math.min(100, (100 * concluiram) / Math.max(1, quantos))}%` }} /></span>
          </span>
        </Link>
      ) : (
        <Link href={votacao ? `${base}/livros` : base} className="flex w-full items-center gap-3">
          <span aria-hidden className="grid h-[62px] w-[44px] flex-none place-items-center rounded-[4px] border-[1.5px] border-dashed border-cinza/45 text-cinza/50"><Estrela className="size-4" /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-revista text-[16px] text-bordo italic">{votacao ? "votação aberta" : "sem leitura por enquanto"}</span>
            <span className="mt-0.5 block text-xs text-cinza">{votacao ? "votar na próxima leitura →" : "escolher o próximo livro →"}</span>
          </span>
        </Link>
      )}
    </div>
  </li>;
}
