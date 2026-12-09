"use client";

/* eslint-disable @next/next/no-img-element */
import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { Emblema } from "@/components/clube/Emblema";
import { LerJunto } from "@/components/coread/LerJunto";
import { Avatares } from "@/components/clube/Pecas";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { encontrosDe, meusClubes, modoDe, progressoDoClube, type Encontro, type Progresso, type ResumoClube } from "@/lib/clubes";
import { temas } from "@/lib/dados";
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
      {listaClubes.carregando&&!clubes?<p className="py-8 text-sm text-cinza" role="status">Carregando clubes…</p>:d?<SeusClubes clubes={d.clubes} dados={d} eu={eu}/>:null}
      <Link href="/clubes/entrar" className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-xl border border-dashed border-bege px-4 text-sm text-bordo">Entrar em um clube com convite <span aria-hidden>↗</span></Link>
    </>:<>
      <LerJunto aoMudar={recarregar}/>
    </>}
  </>;
}

/* ───────── seus clubes: lista enxuta com a ação do momento ───────── */

function SeusClubes({ clubes, dados, eu }: { clubes: ResumoClube[]; dados: Dados; eu: string | null }) {
  return (
    <section aria-labelledby="c-clubes" className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <Titulo id="c-clubes">
          seus clubes
        </Titulo>
        <Link href="/clubes/novo" className="flex h-11 flex-none items-center gap-1.5 rounded-full bg-bordo pr-5 pl-4 text-[14px] font-semibold text-creme hover:bg-bordo-suave">
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
          Novo clube
        </Link>
      </div>
      {clubes.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {clubes.map((c) => (
            <CartaoClube key={c.id} c={c} dados={dados} eu={eu} />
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

function CartaoClube({ c, dados, eu }: { c: ResumoClube; dados: Dados; eu: string | null }) {
  const ident = lerIdentidade(c.identidade);
  const tema = temas.find((t) => t.id === c.tema);
  const usaEmblema = ident && (ident.emblema?.noAvatar || !c.foto);
  const pessoas = c.membros.map((id) => dados.pessoas.get(id)!).filter(Boolean);
  const base = `/clubes/${c.id}`;
  const lendo = c.lendo;
  const prog = lendo ? dados.progresso.filter((p) => p.clube_livro_id === lendo.id) : [];
  const terminei = prog.find((p) => p.usuario_id === eu)?.status === "terminei";
  const concluiram = prog.filter((p) => p.status === "terminei").length;
  const encontro = dados.encontros.find((e) => e.clube_id === c.id) ?? null;
  const encontroPerto = encontro && +new Date(encontro.quando) - Date.now() < 3 * 864e5;
  const votacao = !lendo && c.sugestoes && modoDe(c) === "votacao";
  const acao = encontroPerto
    ? { rotulo: "Ver encontro", href: `${base}/agenda` }
    : votacao
      ? { rotulo: "Votar", href: `${base}/livros` }
      : lendo && terminei
        ? { rotulo: "Registrar impressões", href: `${base}/ficha/${lendo.id}` }
        : { rotulo: "Abrir clube", href: base };
  const banner = ident ? (estiloDaIdentidade(ident) as Record<string, string>)["--club-banner"] : tema?.fundo;
  return <li className="min-w-0 overflow-hidden rounded-[16px] border border-linha bg-creme-quente">
    {/* a cor e o padrão do clube, como uma capa */}
    <Link href={base} aria-hidden tabIndex={-1} className="block h-14" style={{ background: banner ?? "var(--color-papel)" }} />
    <div className="p-4 pt-0">
    <Link href={base} className="flex items-start gap-3 pt-2">
      <span className="relative -mt-8 shrink-0">
        {usaEmblema?<Emblema nome={c.nome} e={emblemaDe(ident!,c.nome)} paleta={paletaDe(ident!)} tamanho={48}/>:c.foto?<img src={c.foto} alt="" className="block size-12 rounded-lg object-cover"/>:<span className="grid size-12 shrink-0 place-items-center rounded-lg bg-rosa-fundo font-revista text-xl text-bordo">{c.nome.charAt(0)}</span>}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-revista text-[19px] leading-tight text-ameixa">{c.nome}</h3>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-cinza">
          <Avatares pessoas={pessoas.slice(0,4)} tamanho={18}/>
          <span className="whitespace-nowrap">{c.membros.length} {c.membros.length === 1 ? "membro" : "membros"}</span>
        </div>
      </div>
      <span aria-hidden className="shrink-0 self-center text-lg text-bordo">›</span>
    </Link>
    {lendo?<Link href={base} className="mt-3 flex items-center gap-3 border-t border-linha pt-3">
      <CapaAuto livro={lendo.livro} className="w-[46px] flex-none [&>span:last-child]:hidden"/>
      <div className="min-w-0 flex-1"><p className="text-[11px] text-cinza">Leitura do clube</p><p className="line-clamp-2 text-sm font-semibold text-ameixa">{lendo.livro.titulo}</p><p className="mt-1 text-xs text-cinza">{concluiram} de {c.membros.length} concluíram</p><span className="mt-2 block h-1 rounded-full bg-linha"><span className="block h-full rounded-full bg-bordo" style={{width:`${Math.min(100,100*concluiram/Math.max(1,c.membros.length))}%`}}/></span></div>
    </Link>:<p className="mt-3 border-t border-linha pt-3 text-xs text-cinza">{votacao?"Votação aberta":"Sem leitura atual"}</p>}
    {votacao?<Link href={`${base}/livros`} className="mt-2 inline-block text-xs font-semibold text-bordo">Votar na próxima leitura</Link>:null}
    </div>
  </li>;

}
