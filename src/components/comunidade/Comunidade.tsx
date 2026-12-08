"use client";

/* eslint-disable @next/next/no-img-element */
import { livroNaEstante } from "@/lib/identidade-livro";
import { dadosDoTermino, PerguntaTermino, type Termino } from "@/components/PerguntaTermino";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { Emblema } from "@/components/clube/Emblema";
import { Avatares } from "@/components/clube/Pecas";
import { ListaDeDesafios } from "@/components/desafios/Lista";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { andamento, encontrosDe, marcarMarca, marcarProgresso, meusClubes, modoDe, progressoDoClube, type Encontro, type Progresso, type ResumoClube } from "@/lib/clubes";
import { temas } from "@/lib/dados";
import { emblemaDe, estiloDaIdentidade, lerIdentidade, paletaDe } from "@/lib/identidade";
import { aceitarConvite, minhasLeiturasJuntas, recusarConvite, sincronizarProgressoNosCoreads, type LeituraJunta, type PessoaNaLeitura } from "@/lib/lerjunto";
import { usePerfil } from "@/lib/perfil-store";
import { nomeDe, pessoasPorId, useConsulta, useMeuId } from "@/lib/social";

/*
 * Comunidade — entre leitores. Mistura das opções B e C:
 *  · os livros primeiro: o que você está lendo com outras pessoas (clubes e
 *    leituras a dois), com capa, progresso e atualização de página ali mesmo;
 *  · a semana entre leitores: convites, prazos e encontros dos próximos dias;
 *  · seus clubes e suas leituras compartilhadas, em listas enxutas.
 */

type LeituraComPessoas = LeituraJunta & { pessoas: PessoaNaLeitura[] };
type LivroDaLeitura = { id: string; titulo: string; autor: string; capa?: string; paginas?: number };
type Dados = {
  clubes: ResumoClube[];
  pessoas: Awaited<ReturnType<typeof pessoasPorId>>;
  encontros: (Encontro & { clube: ResumoClube })[];
  progresso: Progresso[];
  leituras: LeituraComPessoas[];
};

const quando = (iso: string) => new Date(iso).toLocaleString("pt-BR", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "");
const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }).replace(":", "h");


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

/** "semana de 24 a 30 de novembro" (de segunda a domingo) */
function semanaAtual() {
  const hoje = new Date();
  const ini = new Date(hoje);
  ini.setHours(0, 0, 0, 0);
  ini.setDate(ini.getDate() - ((ini.getDay() + 6) % 7));
  const fim = new Date(ini);
  fim.setDate(ini.getDate() + 6);
  fim.setHours(23, 59, 59, 999);
  const mes = (d: Date) => d.toLocaleDateString("pt-BR", { month: "long" });
  const rotulo = mes(ini) === mes(fim) ? `semana de ${ini.getDate()} a ${fim.getDate()} de ${mes(fim)}` : `semana de ${ini.getDate()} de ${mes(ini)} a ${fim.getDate()} de ${mes(fim)}`;
  return { ini, fim, rotulo };
}

const pctDe = (pagina: number | null | undefined, total: number | null | undefined, terminou?: boolean) =>
  terminou ? 100 : total && pagina ? Math.min(100, Math.round((pagina / total) * 100)) : 0;

type Aba = "clubes" | "junto" | "desafios";

function Conteudo() {
  const eu = useMeuId();
  const [aba, setAba] = useState<Aba>("clubes");
  useEffect(() => { const ler = () => { const a = new URLSearchParams(window.location.search).get("aba"); setAba(a === "junto" || a === "desafios" ? a : "clubes"); }; ler(); window.addEventListener("popstate", ler); return () => window.removeEventListener("popstate", ler); }, []);
  function trocar(a: Aba) { setAba(a); const u = new URL(window.location.href); if (a === "clubes") u.searchParams.delete("aba"); else u.searchParams.set("aba", a); u.searchParams.delete("codigo"); u.searchParams.delete("concluidos"); window.history.pushState(null, "", u); }
  const meusLivros = usePerfil((s) => s.livros);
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
  const leiturasAtivas = (d?.leituras ?? []).filter((l) => !l.encerrada_em && !convites.includes(l));
  const semana = semanaAtual();

  // o que estou lendo com outras pessoas: clubes com leitura + leituras a dois
  const meuDe = (livro: LivroDaLeitura) => livroNaEstante(meusLivros, livro);
  const lendoJunto: LendoJunto[] = d
    ? [
        ...d.clubes
          .filter((c) => c.lendo)
          .map((c): LendoJunto => {
            const lendo = c.lendo!;
            const meu = meuDe(lendo.livro);
            const prog = d.progresso.filter((p) => p.clube_livro_id === lendo.id);
            const and = andamento(lendo);
            const concluiram = prog.filter((p) => p.status === "terminei").length;
            return {
              chave: `c-${c.id}`,
              livro: lendo.livro,
              href: `/clubes/${c.id}`,
              contexto: c.nome,
              tipo: "clube",
              meuPct: meu ? pctDe(meu.paginaAtual, meu.paginas, meu.status === "lido") : 0,
              detalhe: `${concluiram} de ${c.membros.length} concluíram${and ? ` · ${and.faltam > 1 ? `${and.faltam} dias restantes` : and.faltam === 1 ? "1 dia restante" : +and.fim >= Date.now() ? "prazo hoje" : "prazo encerrado"}` : ""}`,
              clubeLivroId: lendo.id,
            };
          }),
        ...leiturasAtivas.map((l): LendoJunto => {
          const minha = l.pessoas.find((p) => p.usuario_id === eu);
          const outras = l.pessoas.filter((p) => p.usuario_id !== eu && p.estado !== "convidada");
          const total = l.livro.paginas ?? 0;
          return {
            chave: `l-${l.id}`,
            livro: l.livro,
            href: `/co-read/${l.id}`,
            contexto: outras.length ? `${outras.length === 1 ? "em dupla" : "em grupo"} com ${outras.map((p) => nomeDe(p.pessoa)).join(", ")}` : "convite enviado",
            tipo: "dupla",
            meuPct: minha ? pctDe(minha.pagina, total, minha.terminou) : 0,
            pausa: minha?.estado === "pausou",
            outras: outras.slice(0, 2).map((p) => ({ nome: nomeDe(p.pessoa), pct: pctDe(p.pagina, total, p.terminou) })),
          };
        }),
      ]
    : [];

  const compartilhadas=lendoJunto.filter(x=>x.tipo==="dupla");
  const historico=(d?.leituras??[]).filter(l=>l.encerrada_em || (l.pessoas.filter(p=>p.estado!=="convidada").length>0 && l.pessoas.filter(p=>p.estado!=="convidada").every(p=>p.terminou)));
  return <>
    <header className="flex items-center justify-between gap-3">
      <h1 className="font-revista text-[28px] leading-tight text-ameixa lg:text-[34px]">Comunidade</h1>
      <Link href="/co-read?aba=convites" className="flex min-h-10 items-center gap-2 rounded-full border border-linha px-3 text-xs font-semibold text-bordo">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>Convites{convites.length ? ` (${convites.length})` : ""}
      </Link>
    </header>
    <nav aria-label="Comunidade" className="mx-auto my-5 flex w-fit gap-1 rounded-full bg-creme-quente p-1">
      {([["clubes","Clubes"],["junto","Ler junto"],["desafios","Desafios"]] as const).map(([id,n])=><button key={id} type="button" aria-pressed={aba===id} onClick={()=>trocar(id)} className={`flex min-h-10 items-center gap-2 rounded-full px-4 text-sm whitespace-nowrap sm:px-5 ${aba===id?"bg-creme font-semibold text-bordo shadow-sm":"text-cinza"}`}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{id==="clubes"?<><circle cx="9" cy="8" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5"/></>:id==="desafios"?<path d="M7 3h10v6a5 5 0 0 1-10 0V3ZM7 5H3v3a4 4 0 0 0 5 4m9-7h4v3a4 4 0 0 1-5 4m-4 2v6m-4 1h8"/>:<><path d="M12 7c-3-3-6-4-9-3v15c3-1 6 0 9 3 3-3 6-4 9-3V4c-3-1-6 0-9 3v15"/></>}</svg>{n}</button>)}
    </nav>
    {aba==="clubes"?<>
      {listaClubes.erro?<ErroOuFalta erro={listaClubes.erro} onTentar={listaClubes.recarregar}/>:null}
      {listaClubes.carregando&&!clubes?<p className="py-8 text-sm text-cinza" role="status">Carregando clubes…</p>:d?<SeusClubes clubes={d.clubes} dados={d} eu={eu}/>:null}
      <Link href="/clubes/entrar" className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-xl border border-dashed border-bege px-4 text-sm text-bordo">Entrar em um clube com convite <span aria-hidden>↗</span></Link>
    </>:aba==="desafios"?<div className="font-sans"><ListaDeDesafios /></div>:<>
      {leiturasConsulta.erro?<ErroOuFalta erro={leiturasConsulta.erro} onTentar={leiturasConsulta.recarregar}/>:null}
      {convites.length?<Convites convites={convites} depois={recarregar}/>:null}
      <section className="mt-4">
        <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-revista text-[22px] text-ameixa">Leituras compartilhadas</h2><Link href="/co-read/novo" className="shrink-0 rounded-full bg-bordo px-3 py-2 text-xs font-semibold text-creme">+ Nova leitura</Link></div>
        {leiturasConsulta.carregando&&!leiturasConsulta.dados?<p className="py-6 text-sm text-cinza" role="status">Carregando leituras…</p>:compartilhadas.filter(x=>!historico.some(l=>`l-${l.id}`===x.chave)).length?<ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{compartilhadas.filter(x=>!historico.some(l=>`l-${l.id}`===x.chave)).map(x=><CartaoLendo key={x.chave} x={x} depois={recarregar}/>)}</ul>:<div className="rounded-xl border border-linha px-4 py-7 text-center"><p className="text-sm text-cinza">Nenhuma leitura compartilhada em andamento.</p><Link href="/co-read/novo" className="mt-2 inline-block text-sm font-semibold text-bordo">Ler com alguém</Link></div>}
        <Link href="/co-read?aba=nossas" className="mt-5 flex items-center justify-between border-y border-linha py-4 text-sm font-medium text-ameixa"><span>Leituras anteriores{historico.length?` · ${historico.length}`:""}</span><span aria-hidden>›</span></Link>
        <Link href="/co-read?aba=convites" className="mt-2 flex items-center justify-between py-3 text-sm text-bordo"><span>Entrar com código ou ver convites</span><span aria-hidden>›</span></Link>
      </section>
    </>}
  </>;
}

const ehHoje = (d: Date) => d.toDateString() === new Date().toDateString();

type LendoJunto = {
  chave: string;
  livro: LivroDaLeitura;
  href: string;
  contexto: string;
  tipo: "clube" | "dupla";
  meuPct: number;
  detalhe?: string;
  pausa?: boolean;
  outras?: { nome: string; pct: number }[];
  clubeLivroId?: string;
};
type ItemSemana = { chave: string; quando: Date; tipo: "prazo" | "encontro" | "novidade"; titulo: string; linha: string; href: string; hora?: string };

/* ───────── convites: faixa no topo, responde ali mesmo ───────── */

function Convites({ convites, depois }: { convites: LeituraComPessoas[]; depois: () => void }) {
  const [ocupado, setOcupado] = useState<string | null>(null);
  async function responder(id: string, sim: boolean) {
    setOcupado(id);
    try {
      await (sim ? aceitarConvite(id) : recusarConvite(id));
      depois();
    } finally {
      setOcupado(null);
    }
  }
  return (
    <ul aria-label="convites" className="mt-5 space-y-2">
      {convites.map((l) => {
        const quem = l.pessoas.find((p) => p.usuario_id === l.criado_por)?.pessoa;
        return (
          <li key={l.id} className="flex flex-wrap items-center gap-3 rounded-[8px] bg-rosa-editorial/60 px-3.5 py-3">
            <CapaAuto livro={l.livro} className="w-[34px] flex-none [&>span:last-child]:hidden" />
            <p className="min-w-0 flex-1 text-[13px] text-ameixa">
              <strong className="font-semibold">{quem ? nomeDe(quem) : "Alguém"}</strong> convidou você para ler <em className="font-revista text-[15px]">{l.nome || l.livro.titulo}</em>
            </p>
            <span className="flex gap-2">
              <button type="button" disabled={ocupado === l.id} onClick={() => responder(l.id, true)} className="h-9 rounded-[6px] bg-bordo px-3 text-[12px] font-semibold text-creme disabled:opacity-50">
                Aceitar
              </button>
              <button type="button" disabled={ocupado === l.id} onClick={() => responder(l.id, false)} className="h-9 rounded-[6px] border border-bege bg-creme-quente px-3 text-[12px] font-semibold text-ameixa disabled:opacity-50">
                Recusar
              </button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/* ───────── cartão do livro lido junto ───────── */

function CartaoLendo({ x, depois }: { x: LendoJunto; depois: () => void }) {
  const [aberto, setAberto] = useState(false);
  return (
    <li className="min-w-0">
      <div className="flex h-full flex-col rounded-xl border border-linha bg-creme-quente p-4">
        <div className="flex gap-3.5">
          <Link href={x.href} tabIndex={-1} aria-hidden className="flex-none">
            <CapaAuto livro={x.livro} className="w-[76px] shadow-[2px_6px_14px_-6px_rgba(43,20,32,.45)] [&>span:last-child]:hidden" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-semibold tracking-[.06em] text-cinza uppercase">{x.tipo === "clube" ? `clube · ${x.contexto}` : x.contexto}</p>
            <Link href={x.href} className="mt-1 line-clamp-2 font-revista text-[18px] leading-tight text-ameixa hover:text-bordo">
              {x.livro.titulo}
            </Link>
            <p className="mt-0.5 truncate text-[12px] text-cinza">{x.livro.autor}</p>
          </div>
        </div>
        <div className="mt-3 space-y-1.5">
          <Barra rotulo="você" pct={x.meuPct} texto={x.pausa ? "em pausa" : x.meuPct === 100 ? "concluí" : `${x.meuPct}%`} />
          {x.outras?.map((o) => <Barra key={o.nome} rotulo={o.nome} pct={o.pct} texto={o.pct === 100 ? "concluiu" : `${o.pct}%`} suave />)}
          {x.detalhe ? <p className="pt-0.5 text-[11px] text-cinza">{x.detalhe}</p> : null}
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          {x.meuPct < 100 ? (
            <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} className="h-9 rounded-[6px] border border-bege px-3 text-[13px] font-semibold text-ameixa hover:border-bordo">
              {x.meuPct ? "Atualizar página" : "Começar a leitura"}
            </button>
          ) : (
            <span />
          )}
          <Link href={x.href} className="text-[12px] font-semibold text-bordo">
            Abrir
          </Link>
        </div>
        {aberto ? <AtualizarLeitura livro={x.livro} clubeLivroId={x.clubeLivroId} depois={() => (setAberto(false), depois())} /> : null}
      </div>
    </li>
  );
}

function Barra({ rotulo, pct, texto, suave }: { rotulo: string; pct: number; texto: string; suave?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-14 flex-none truncate text-[11px] text-tinta-suave">{rotulo}</span>
      <span aria-hidden className="block h-[4px] min-w-0 flex-1 rounded-full bg-linha">
        <span className={`block h-full rounded-full ${suave ? "bg-rosa-antigo" : "bg-progresso"}`} style={{ width: `${pct}%` }} />
      </span>
      <span className="w-12 flex-none text-right text-[11px] tabular-nums text-tinta-suave">{texto}</span>
    </div>
  );
}

/* ───────── seus clubes: lista enxuta com a ação do momento ───────── */

function SeusClubes({ clubes, dados, eu }: { clubes: ResumoClube[]; dados: Dados; eu: string | null }) {
  return (
    <section aria-labelledby="c-clubes" className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="c-clubes" className="font-revista text-[22px] leading-none text-ameixa">
          Seus clubes
        </h2>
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
  const banner = c.capa ? `center / cover no-repeat url("${c.capa}")` : ident ? (estiloDaIdentidade(ident) as Record<string, string>)["--club-banner"] : tema?.fundo;
  return <li className="min-w-0 overflow-hidden rounded-[16px] border border-linha bg-creme-quente">
    {/* a cor e o padrão do clube, como uma capa */}
    <Link href={base} aria-hidden tabIndex={-1} className="block h-14" style={{ background: banner ?? "var(--color-papel)" }} />
    <div className="p-4 pt-0">
    <Link href={base} className="flex items-start gap-3 pt-2">
      <span className="relative -mt-8 shrink-0">
        {usaEmblema?<Emblema e={emblemaDe(ident!,c.nome)} paleta={paletaDe(ident!)} tamanho={48}/>:c.foto?<img src={c.foto} alt="" className="block size-12 rounded-lg object-cover"/>:<span className="grid size-12 shrink-0 place-items-center rounded-lg bg-rosa-fundo font-revista text-xl text-bordo">{c.nome.charAt(0)}</span>}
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

function ResumoLeituras({ total, ativas }: { total: number; ativas: number }) {
  return (
    <section aria-labelledby="c-leituras">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 id="c-leituras" className="font-revista text-[22px] leading-none text-ameixa">
          Leituras compartilhadas
        </h2>
        {total ? (
          <Link href="/co-read" className="text-[12px] font-semibold text-bordo">
            ver todas
          </Link>
        ) : null}
      </div>
      <p className="text-[13px] text-tinta-suave">
        {ativas ? `${ativas} em andamento, lá em cima em “lendo agora”.` : "Nenhuma em andamento."}{" "}
        <Link href="/co-read/novo" className="font-semibold text-bordo">
          Ler com alguém
        </Link>
      </p>
    </section>
  );
}

/** atualizar a página sem sair da Comunidade: estante pessoal, clube e leituras compartilhadas juntos */
function AtualizarLeitura({ livro, clubeLivroId, depois }: { livro: LivroDaLeitura; clubeLivroId?: string; depois: () => void }) {
  const livros = usePerfil((s) => s.livros);
  const editarLivro = usePerfil((s) => s.editarLivro);
  const meu = livroNaEstante(livros, livro);
  const total = meu?.paginas ?? livro.paginas ?? 0;
  const [pagina, setPagina] = useState<number>(meu?.paginaAtual ?? 0);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(false);
  const [concluindo, setConcluindo] = useState(false);
  async function salvar(termino?: Termino) {
    if (salvando) return;
    const terminou = !!termino;
    setSalvando(true);
    setErro(false);
    const p = terminou ? total || pagina : pagina;
    const agora = new Date().toISOString();
    editarLivro(
      { id: meu?.id ?? livro.id, titulo: meu?.titulo ?? livro.titulo, autor: meu?.autor ?? livro.autor, capa: meu?.capa ?? livro.capa, genero: meu?.genero },
      { status: terminou ? "lido" : "lendo", paginaAtual: p, paginas: total || undefined, iniciadoEm: meu?.iniciadoEm ?? agora, ...(termino ? dadosDoTermino(termino) : {}) },
    );
    try {
      if (clubeLivroId) await (terminou ? marcarProgresso(clubeLivroId, "terminei") : marcarMarca(clubeLivroId, "pagina", p));
      await sincronizarProgressoNosCoreads({ id: livro.id, titulo: livro.titulo, paginas: total || undefined }, p, terminou);
      depois();
    } catch {
      setErro(true);
    } finally {
      setSalvando(false);
    }
  }
  return (
    <div className="mt-3 rounded-[6px] border border-linha bg-creme p-3">
      <label className="block text-[12px] font-semibold text-ameixa">
        Em que página você está?
        <span className="mt-1.5 flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={total || undefined}
            value={pagina || ""}
            onChange={(e) => setPagina(Math.max(0, Math.min(total || 99999, Number(e.target.value) || 0)))}
            className="h-10 w-24 rounded-[6px] border border-bege bg-creme-quente px-2 text-[15px] outline-none focus:border-bordo"
          />
          <span className="text-[12px] font-normal text-cinza">{total ? `de ${total}` : ""}</span>
        </span>
      </label>
      {total ? <input type="range" min={0} max={total} value={pagina} onChange={(e) => setPagina(Number(e.target.value))} aria-label="Página atual" className="mt-2 w-full accent-[var(--color-bordo)]" /> : null}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" disabled={salvando} onClick={() => salvar()} className="h-9 rounded-[6px] bg-bordo px-3 text-[13px] font-semibold text-creme disabled:opacity-50">
          {salvando ? "Salvando…" : "Salvar progresso"}
        </button>
        <button type="button" disabled={salvando} onClick={() => setConcluindo(true)} className="h-9 rounded-[6px] border border-bege px-3 text-[13px] font-semibold text-ameixa disabled:opacity-50">
          Concluí o livro
        </button>
      </div>
      {concluindo ? <PerguntaTermino titulo={livro.titulo} autor={livro.autor} capa={livro.capa} anterior={meu}
        onCancelar={() => setConcluindo(false)}
        onConfirmar={(termino) => { setConcluindo(false); void salvar(termino); }} /> : null}
      {erro ? <p className="mt-2 text-[12px] text-erro">Não foi possível salvar. Verifique sua conexão e tente novamente.</p> : null}
    </div>
  );
}

