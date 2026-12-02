"use client";
import {DesafiosDoClube,MarcosDoClube} from "@/components/clube/AtividadesClube";
import {ProximasNaHome,DestaquesClube,ParaOEncontro} from "@/components/clube/HomeEditorial";
import {PrimeirosPassosClube,DepoisDaPrimeiraEscolha} from "@/components/clube/PrimeirosPassosClube";
import {ArteClube} from "@/components/clube/ArteClube";

import { CartaoProximas } from "@/components/clube/Proximas";
import { LeituraCompleta } from "@/components/clube/LeituraCompleta";
import { previewDosClubes } from "@/lib/homologacao";
import { VisaoExperimental, visuais, type Visual } from "@/components/clube/VisaoExperimental";
import { FeedDoClube } from "@/components/clube/FeedDoClube";
import { CapaAuto } from "@/components/CapaAuto";
import { PrateleiraMadeira } from "@/components/estantes/Biblioteca";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { Ornamento } from "@/components/clube/Ornamento";
import { ResumoLiga } from "@/components/liga/ResumoLiga";
import { modulosDe, tituloDe, type ChaveTitulo, type Modulo } from "@/lib/identidade";
import { useClube } from "@/components/clube/ClubeContexto";
import { Carregando, ErroOuFalta } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import {
  andamento,
  andamentoDasMembros,
  quemTrouxe,
  type AndamentoMembro,
  type Encontro,
  type Clube,
  type Papel,
  type Ficha,
  type LivroDoClube,
  type Membro,
  encontrosDe,
  fichasComAntigas,
  fichasDoClube,
  livrosDoClube,
  media,
  modoDe,
  virgula,
  organiza,
} from "@/lib/clubes";
import { percentualDoLivro,rotuloDoProgresso } from "@/lib/progresso-modelo";
import { usePerfil } from "@/lib/perfil-store";
import { nomeDe, useConsulta, useMeuId } from "@/lib/social";

const titulo = "font-revista text-[20px] leading-tight text-ameixa lg:text-[22px]";
const secao = "mb-4 flex items-baseline justify-between gap-3 border-b border-linha pb-2 lg:border-fio";
const linkSecao = "flex min-h-9 items-center text-[12px] font-semibold text-bordo hover:underline";
const dataLonga = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00` : iso).toLocaleDateString("pt-BR", { day: "numeric", month: "long" });

function Barra({ valor, suave }: { valor: number; suave?: boolean }) {
  return (
    <span className="block h-[5px] rounded-full bg-linha" aria-hidden>
      <span className={`block h-full rounded-full ${suave ? "bg-rosa-antigo" : "bg-bordo"}`} style={{ width: `${Math.max(0, Math.min(100, valor))}%` }} />
    </span>
  );
}

const rotuloAndamento = (a?: AndamentoMembro) =>
  !a || a.estado === "nao" ? "ainda não começou" : a.estado === "terminou" ? "concluiu" : a.unidade==="tempo"&&a.numero!=null?`${Math.floor(a.numero/60)}h${String(a.numero%60).padStart(2,"0")}`:a.unidade==="capitulo"&&a.numero!=null?`Cap. ${a.numero}`:a.pct !== undefined ? `${a.pct}%` : a.numero!=null?`Pág. ${a.numero}`:"lendo";

const pctDe = (a?: AndamentoMembro) => (!a || a.estado === "nao" ? 0 : a.estado === "terminou" ? 100 : (a.pct ?? 0));

/** a leitura da vez: capa grande, quem escolheu, prazo, meu progresso e o da turma (separados) */
function LeituraAtual({
  lendo,
  membros,
  turma,
  eu,
  clubeId,
}: {
  lendo: LivroDoClube;
  membros: Membro[];
  turma: Map<string, AndamentoMembro>;
  eu: string | null;
  clubeId: string;
}) {
  const meusLivros = usePerfil((s) => s.livros);
  const and = andamento(lendo);
  const quem = lendo.sugerido_por ? membros.find((m) => m.usuario_id === lendo.sugerido_por)?.pessoa : null;
  const meu = meusLivros.find((l) => l.id === lendo.livro.id || l.titulo.toLowerCase() === lendo.livro.titulo.toLowerCase());
  const marca=turma.get(eu??"");
  // a estante pessoal manda; se ela ainda não tem progresso, vale o que ficou registrado no clube
  const pessoal = meu ? percentualDoLivro(meu) : null;
  const meuPct = pessoal ? pessoal : marca?.pct ?? pessoal;
  const quantificados=membros.filter(m=>turma.get(m.usuario_id)?.pct!==undefined||turma.get(m.usuario_id)?.estado==="terminou");
  const coletivo=quantificados.length?Math.round(quantificados.reduce((t,m)=>t+pctDe(turma.get(m.usuario_id)),0)/quantificados.length):null;
  return (
    <article className="flex gap-4 rounded-xl bg-creme-quente p-4 sm:p-5 lg:gap-5">
      <Link href={`/clubes/${clubeId}/livro/${lendo.id}`} className="w-[88px] flex-none lg:w-[108px]">
        <CapaAuto livro={lendo.livro} className="w-full shadow-[0_18px_30px_-18px_rgba(43,20,32,.55)] [&>span:last-child]:text-xs" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] text-cinza">
          Leitura atual{lendo.rodada ? ` · Rodada ${lendo.rodada}` : ""}
          {quemTrouxe(lendo, membros, eu) ? ` · ${quemTrouxe(lendo, membros, eu)}` : ""}
        </p>
        <Link href={`/clubes/${clubeId}/livro/${lendo.id}`} className="mt-1 block font-revista text-[22px] leading-tight text-ameixa hover:text-bordo lg:text-[27px]">
          {lendo.livro.titulo}
        </Link>
        <p className="mt-1 text-[14px] text-tinta-suave">{lendo.livro.autor}</p>
        {and ? (
          <p className="mt-2 text-[12px] text-cinza">
            {dataLonga(lendo.iniciado_em!)} a {dataLonga(lendo.prazo!)} ·{" "}
            <b className="font-semibold text-bordo">{and.faltam>0 ? `${and.faltam} ${and.faltam === 1 ? "dia restante" : "dias restantes"}` : lendo.prazo&&new Date(lendo.prazo.slice(0,10)+"T23:59:59").getTime()<Date.now()?"Prazo encerrado":"Prazo de leitura hoje"}</b>
          </p>
        ) : null}
        <div className="mt-3 grid gap-3 sm:grid-cols-2 sm:gap-5">
          <div>
            <p className="flex items-baseline justify-between text-[12px]">
              <span className="font-semibold text-ameixa">Minha leitura</span>
              <span className="text-bordo tabular-nums">{meu&&meu.status!=="lido"&&(meu.unidadeProgresso==="tempo"||meu.unidadeProgresso==="capitulo")?rotuloDoProgresso(meu):marca?.unidade==="capitulo"?rotuloAndamento(marca):meuPct!==null?`${meuPct}%`:rotuloAndamento(marca)}</span>
            </p>
            <div className="mt-1.5">
              {meuPct!==null?<Barra valor={meuPct}/>:null}
            </div>
          </div>
          {coletivo !== null ? (
            <div>
              <p className="flex items-baseline justify-between text-[12px]">
                <span className="text-tinta-suave">Progresso médio</span>
                <span className="text-tinta-suave tabular-nums">{coletivo}%</span>
              </p>
              <div className="mt-1.5">
                <Barra valor={coletivo} suave />
              </div>
            </div>
          ) : null}
        </div>

      </div>
    </article>
  );
}

/** como está a turma: uma linha por pessoa, sem virar corrida */
function Turma({ membros, turma, eu, clubeId }: { membros: Membro[]; turma: Map<string, AndamentoMembro>; eu: string | null; clubeId: string }) {
  const [todos, setTodos] = useState(false);
  const lista = [...membros].sort((a, b) =>
    (a.usuario_id === eu ? -1 : b.usuario_id === eu ? 1 : 0) || (a.pessoa.nome ?? "").localeCompare(b.pessoa.nome ?? ""),
  );
  const visiveis = todos ? lista : lista.slice(0, 8);
  const terminaram = membros.filter((m) => turma.get(m.usuario_id)?.estado === "terminou").length;
  return (
    <section aria-labelledby="t-turma">
      <div className={secao}>
        <h2 id="t-turma" className={titulo}>
          <TituloEditavel k="progresso" />
        </h2>
        
        <span className="text-[12px] text-cinza">
          {terminaram} de {membros.length} {terminaram === 1 ? "concluiu" : "concluíram"}
        </span>
      </div>
      {/* discreto: avatar pequeno, nome e um fio fino de progresso, sem bordas entre as pessoas */}
      <ul className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
        {visiveis.map((m) => {
          const a = turma.get(m.usuario_id);
          return (
            <li key={m.usuario_id} className="flex min-w-0 items-center gap-2">
              <Link href={m.pessoa.usuario ? `/u/${m.pessoa.usuario}` : "#"} className="flex-none">
                <Avatar pessoa={m.pessoa} tamanho={32} />
              </Link>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-1.5 text-[12px] leading-tight">
                  <span className="truncate text-tinta-suave">{m.usuario_id === eu ? "você" : nomeDe(m.pessoa)}</span>
                  <span className={`flex-none text-[11px] ${a?.estado === "terminou" ? "text-bordo" : "text-cinza"}`}>
                    {!a || a.estado === "nao" ? "—" : rotuloAndamento(a)}
                  </span>
                </span>
                {(a?.pct!==undefined||a?.estado==="terminou")?<span className="mt-1.5 block h-1 rounded-full bg-linha" aria-hidden>
                  <span className="block h-full rounded-full bg-bordo" style={{ width: `${pctDe(a)}%` }} />
                </span>:null}
              </span>
            </li>
          );
        })}
      </ul>
      {lista.length > 8 && !todos ? (
        <button type="button" onClick={() => setTodos(true)} className={`${linkSecao} mt-2`}>
          ver mais {lista.length - 8} {lista.length - 8 === 1 ? "membro" : "membros"}
        </button>
      ) : null}
    </section>
  );
}

function ProximoEncontro({ encontro, clubeId }: { encontro: Encontro; clubeId: string }) {
  const d = new Date(encontro.quando);
  const link = encontro.local && /^https?:\/\//.test(encontro.local) ? encontro.local : null;
  return (
    <section aria-labelledby="t-encontro" className="rounded-xl bg-creme-quente p-4 sm:p-5">
      <div className={secao}>
        <h2 id="t-encontro" className={titulo}>
          <TituloEditavel k="encontro" />
        </h2>
        
        <Link href={`/clubes/${clubeId}/agenda`} className={linkSecao}>
          Agenda
        </Link>
      </div>
      <div className="flex gap-4">
        <span className="flex w-[64px] flex-none flex-col items-center rounded-[8px] bg-rosa-fundo py-2 text-bordo">
          <span className="font-revista text-[28px] leading-none">{d.getDate()}</span>
          <span className="text-[11px]">{d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</span>
        </span>
        <span className="min-w-0">
          <span className="block text-[15px] font-semibold text-ameixa">{encontro.titulo}</span>
          <span className="mt-0.5 block text-[13px] text-tinta-suave">
            {d.toLocaleDateString("pt-BR", { weekday: "long" })} · {d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
          </span>
          {encontro.local ? (
            link ? (
              <a href={link} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-9 items-center text-[13px] font-semibold text-bordo hover:underline">
                entrar no encontro →
              </a>
            ) : (
              <span className="mt-0.5 block text-[13px] text-cinza">{encontro.local}</span>
            )
          ) : null}
        </span>
      </div>
    </section>
  );
}

export default function ClubeInicioPage() {
  const [visual, setVisual] = useState<Visual>("atual");
  if (!previewDosClubes) return <VisaoAtual />;
  return <>
    <label className="mx-5 mt-4 flex flex-wrap items-center gap-2 text-xs text-tinta-suave lg:mx-0">
      Visual da visão geral
      <select className="min-h-10 rounded-full border border-linha bg-creme px-3 text-ameixa" value={visual} onChange={(e) => setVisual(e.target.value as Visual)}>
        {Object.entries(visuais).map(([id, nome]) => <option value={id} key={id}>{nome}</option>)}
      </select>
    </label>
    {visual === "atual" ? <VisaoAtual /> : <VisaoExperimental visual={visual} />}
  </>;
}

function VisaoAtual() {
  const { clube, membros, papel, identidade } = useClube();
  const eu = useMeuId();
  const [qual, setQual] = useState(0);
  const [livroLink,setLivroLink]=useState<string|null>(null);
  useEffect(()=>setLivroLink(new URLSearchParams(window.location.search).get("livro")),[]);
  const consulta = useConsulta(async () => {
    const [livros, encontros] = await Promise.all([livrosDoClube(clube.id), encontrosDe(clube.id)]);
    const fichas = await fichasDoClube(livros.filter((l) => l.estado !== "sugerido").map((l) => l.id));
    const ativos = livros.filter((l) => l.estado === "lendo");
    const turmas = await Promise.all(
      ativos.map((l) => andamentoDasMembros(l, membros, fichas).catch(() => new Map<string, AndamentoMembro>())),
    );
    return { livros, encontros, fichas, turmas };
  }, [clube.id, membros.length]);

  if (consulta.carregando && !consulta.dados) return <Carregando texto="abrindo o clube…" linhas={2} />;
  if (consulta.erro) return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  const { livros, encontros, turmas } = consulta.dados!;
  const fichas = livros.flatMap((l) =>
    fichasComAntigas(l, consulta.dados!.fichas.filter((f) => f.clube_livro_id === l.id), membros),
  );
  const ativos = livros.filter((l) => l.estado === "lendo");
  const escolhido=ativos.findIndex(l=>l.id===livroLink);
  const i = escolhido>=0?escolhido:Math.min(qual, Math.max(0, ativos.length - 1));
  const lendo = ativos[i];
  const turma = turmas[i] ?? new Map<string, AndamentoMembro>();
  const sugestoes = livros.filter((l) => l.estado === "sugerido");
  const proximo = encontros.filter((e) => new Date(e.quando).getTime() > Date.now()).sort((a, b) => a.quando.localeCompare(b.quando))[0];

  if(!livros.some(l=>l.estado!=="sugerido"))return <div className="mx-auto w-full max-w-[900px] px-4 pt-5 pb-6 lg:px-0"><PrimeirosPassosClube clube={clube} membros={membros} papel={papel} livros={livros} encontros={encontros}/>{sugestoes.length?<div className="mt-6"><CartaoProximas/></div>:null}</div>;

  // "o que a gente amou": os escolhidos (se houver) ou os de nota mais alta
  const comNota = livros
    .filter((l) => l.estado === "lido")
    .map((l) => {
      const fs = fichas.filter((f) => f.clube_livro_id === l.id && f.nota);
      return { l, m: media(fs.map((f) => f.nota)), n: fs.length };
    });
  const escolhidos = (clube.favoritos ?? []).map((id) => comNota.find((x) => x.l.id === id)).filter((x): x is (typeof comNota)[number] => !!x);
  const amados = (escolhidos.length ? escolhidos : comNota.filter((x) => (x.m ?? 0)>=4).sort((a, b) => b.m! - a.m!)).slice(0, 5);

  const leitura = lendo ? (
    <section aria-label="leitura atual">
      {ativos.length > 1 ? (
        <div role="tablist" aria-label="leituras em andamento" className="mb-3 flex gap-2 overflow-x-auto pb-1 text-[13px]">
          {ativos.map((l, k) => (
            <button
              key={l.id}
              role="tab"
              type="button"
              aria-selected={k === i}
              onClick={() => {setLivroLink(null);setQual(k)}}
              className={`min-h-10 max-w-[220px] shrink-0 truncate border-b-2 ${k === i ? "border-bordo font-semibold text-bordo" : "border-transparent text-cinza"}`}
            >
              {l.livro.titulo}
            </button>
          ))}
        </div>
      ) : null}
      <LeituraAtual lendo={lendo} membros={membros} turma={turma} eu={eu} clubeId={clube.id} />
      <LeituraCompleta key={lendo.id} embutida livroId={lendo.id} aoAtualizar={consulta.recarregar}/>
    </section>
  ) : (
    <section aria-label="leitura atual" className="rounded-[10px] bg-rosa-fundo px-5 py-6">
      <p className="font-revista text-[22px] text-ameixa italic">Próxima leitura</p>
      <p className="mt-1 text-[14px] text-tinta-suave">
        {sugestoes.length
          ? `${sugestoes.length} ${sugestoes.length === 1 ? "livro sugerido" : "livros sugeridos"} ${modoDe(clube) === "votacao" ? "em votação" : "na fila"}.`
          : organiza(papel)
            ? "escolham um livro para começar uma nova história juntos."
            : "compartilhe uma sugestão com o clube."}
      </p>
      <Link
        href={`/clubes/${clube.id}/${organiza(papel) ? "escolher" : sugestoes.length ? "sugestoes" : "sugerir"}`}
        className="mt-4 inline-flex min-h-11 items-center rounded-full bg-bordo px-5 text-[13px] font-semibold text-creme"
      >
        {organiza(papel) ? "definir próxima leitura" : sugestoes.length ? (modoDe(clube) === "votacao" ? "votar nos sugeridos" : "ver próximas leituras") : "sugerir livro"}
      </Link>
    </section>
  );

  const quemEsta = (
    <section aria-labelledby="t-quem">
      <div className={secao}>
        <h2 id="t-quem" className={titulo}>
          Membros do clube
        </h2>
        
        <Link href={`/clubes/${clube.id}/membros`} className={linkSecao}>
          ver todos
        </Link>
      </div>
      <ul className="flex flex-wrap gap-3">
        {membros.slice(0, 12).map((m) => (
          <li key={m.usuario_id}>
            <Link
              href={m.pessoa.usuario ? `/u/${m.pessoa.usuario}` : "#"}
              title={m.usuario_id === eu ? "você" : nomeDe(m.pessoa)}
              aria-label={m.usuario_id === eu ? "você" : nomeDe(m.pessoa)}
            >
              <Avatar pessoa={m.pessoa} tamanho={40} />
            </Link>
          </li>
        ))}
        {membros.length > 12 ? (
          <li>
            <Link href={`/clubes/${clube.id}/membros`} className="flex size-10 items-center justify-center rounded-full bg-rosa-fundo text-[12px] font-semibold text-bordo">
              +{membros.length - 12}
            </Link>
          </li>
        ) : null}
        <li>
          <Link
            href={`/clubes/${clube.id}/convidar`}
            aria-label="convidar membros"
            className="flex size-10 items-center justify-center rounded-full border border-dashed border-rosa-antigo text-[18px] text-bordo"
          >
            +
          </Link>
        </li>
      </ul>
    </section>
  );

  const amamos = (
    <section aria-labelledby="t-amou">
      <div className={secao}>
        <h2 id="t-amou" className={titulo}>
          <TituloEditavel k="favoritos" />
        </h2>
        
        <Link href={organiza(papel) ? `/clubes/${clube.id}/favoritos` : `/clubes/${clube.id}/biblioteca?filtro=favoritos`} className={linkSecao}>
          {organiza(papel) ? "Editar destaques" : "Ver favoritos"}
        </Link>
      </div>
      {amados.length ? (
        <>
          <p className="mb-2 text-[12px] text-cinza">{escolhidos.length ? "escolhidos pelo clube" : "mais bem avaliados nas fichas de leitura"}</p>
          <div className="flex items-end gap-4 overflow-x-auto px-3 pt-2 [scrollbar-width:none]">
            {amados.map(({ l }) => (
              <Link key={l.id} href={`/clubes/${clube.id}/livro/${l.id}`} className="w-[84px] flex-none transition-transform hover:-translate-y-1 lg:w-[104px]">
                <CapaAuto livro={l.livro} className="w-full [&>span:last-child]:hidden" />
              </Link>
            ))}
          </div>
          <PrateleiraMadeira className="relative -mt-[5px]" />
          <ul className="mt-2 flex gap-4 overflow-hidden px-3 text-[12px] text-tinta-suave">
            {amados.map(({ l, m, n }) => (
              <li key={l.id} className="w-[84px] flex-none text-center lg:w-[104px]" title={n ? `${n} ${n === 1 ? "ficha de leitura" : "fichas de leitura"}` : undefined}>
                {m !== null ? `${virgula(m)}★` : "—"}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-[13px] text-cinza">os favoritos aparecem aqui quando o clube concluir uma leitura e preencher as fichas.</p>
      )}
    </section>
  );

  const config = modulosDe(identidade);
  const visivel = (m: Modulo) => !config.ocultos.includes(m);
  const base="/clubes/"+clube.id;
  const ultima=[...livros].filter(l=>l.estado==="lido").sort((a,b)=>(b.encerrado_em??b.criado_em).localeCompare(a.encerrado_em??a.criado_em))[0];
  const faltaFicha=ultima&&eu&&!fichas.some(f=>f.clube_livro_id===ultima.id&&f.autor===eu);
  const encontro=visivel("encontro")?(proximo?<ProximoEncontro encontro={proximo} clubeId={clube.id}/>:organiza(papel)?<Link href={base+"/agenda"} className="block rounded-xl bg-rosa-fundo p-4"><h2 className="font-revista text-xl text-ameixa">Próximo encontro</h2><p className="mt-2 text-xs text-cinza">Ainda sem data marcada.</p><span className="mt-2 block text-sm font-semibold text-bordo">Marcar encontro ›</span></Link>:null):null;
  return <div className="flex min-w-0 flex-col gap-5 px-4 pb-8 pt-5 sm:px-5 lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(270px,1fr)] lg:gap-x-7 lg:px-0">
    <div className="contents lg:block lg:min-w-0 lg:space-y-5">
      <div className="order-1 space-y-3">{leitura}<DepoisDaPrimeiraEscolha clube={clube} membros={membros} papel={papel} livros={livros} encontros={encontros} mostrarEncontro={!visivel("encontro")}/></div>
      {faltaFicha?<Link href={base+"/ficha/"+ultima.id} className="order-2 flex items-center justify-between gap-3 rounded-xl bg-diario-suave p-4 text-diario-tinta"><ArteClube tipo="opinioes" className="h-16 w-16 shrink-0"/><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Avalie a última leitura</p><p className="mt-1 text-xs">{ultima.livro.titulo}</p></div><span aria-hidden>›</span></Link>:null}
      {lendo&&visivel("progresso")?<div className="order-3"><Turma membros={membros} turma={turma} eu={eu} clubeId={clube.id}/></div>:null}
      {visivel("proximas")?<div className="order-5"><ProximasNaHome clube={clube} livros={livros} membros={membros} eu={eu}/></div>:null}
      {visivel("atividade")?<section aria-label="Atividade recente" className="order-7"><div className={secao}><h2 className={titulo}>Últimas conversas</h2><Link href={base+"/conversa"} className={linkSecao}>Ver conversa ›</Link></div><FeedDoClube limite={2}/></section>:null}
    </div>
    <aside className="contents lg:block lg:min-w-0 lg:space-y-5">
      {encontro?<div className="order-4">{encontro}</div>:null}
      <div className="order-6"><DestaquesClube clubeId={clube.id} livros={livros} fichas={fichas} encontros={encontros}/></div>
      <AtividadesRecolhidas clube={clube} papel={papel} livros={livros} fichas={fichas}/>
      {visivel("favoritos")&&amados.length?<div className="order-9">{amamos}</div>:null}
      {visivel("membros")?<div className="order-10 rounded-xl bg-creme-quente p-4">{quemEsta}</div>:null}
    </aside>
  </div>;

}

function AtividadesRecolhidas({clube,papel,livros,fichas}:{clube:Clube;papel:Papel|null;livros:LivroDoClube[];fichas:Ficha[]}){
 const [aberto,setAberto]=useState<"cartas"|"desafios"|"conquistas"|null>(null);
 const itens=[{id:"cartas",titulo:"Cartas de discussão",arte:"cartas"},{id:"desafios",titulo:"Desafios",arte:"desafio"},{id:"conquistas",titulo:"Conquistas do clube",arte:"primeiro"}] as const;
 return <section className="order-8 rounded-xl bg-creme-quente p-4"><h2 className="font-revista text-xl text-ameixa">Atividades do clube</h2><div className="mt-3 grid grid-cols-3 gap-2">{itens.map(item=><button key={item.id} type="button" aria-expanded={aberto===item.id} aria-controls={aberto===item.id?"atividade-clube-painel":undefined} onClick={()=>setAberto(v=>v===item.id?null:item.id)} className={`flex min-w-0 flex-col items-center justify-center rounded-lg border px-1 py-2 text-center ${aberto===item.id?"border-bordo bg-rosa-fundo":"border-transparent bg-papel"}`}><ArteClube tipo={item.arte} className="h-14 w-full max-w-[64px]"/><span className="mt-1 text-[11px] font-semibold leading-tight text-ameixa">{item.titulo}</span></button>)}</div><div id="atividade-clube-painel"><div hidden={aberto!=="cartas"} className="mt-3"><ParaOEncontro key={clube.id} clube={clube} papel={papel}/></div>{aberto==="desafios"?<div className="mt-3"><DesafiosDoClube/></div>:aberto==="conquistas"?<div className="mt-3"><MarcosDoClube livros={livros} fichas={fichas}/></div>:null}</div></section>
}

/** título editorial que o clube pode trocar no club studio */
function TituloEditavel({ k }: { k: ChaveTitulo }) {
  const { identidade } = useClube();
  return <>{tituloDe(identidade, k)}</>;
}

/** Sugerir sem caçar botão: um campo direto no início do clube + a fila. */
function SugerirRapido({
  clubeId,
  votacao,
  fila,
  membros,
  eu,
}: {
  clubeId: string;
  votacao: boolean;
  fila: LivroDoClube[];
  membros: Membro[];
  eu: string | null;
}) {
  const router = useRouter();
  const [termo, setTermo] = useState("");
  const ir = () =>
    router.push(
      `/clubes/${clubeId}/sugerir${termo.trim() ? `?q=${encodeURIComponent(termo.trim())}` : ""}`,
    );
  return (
    <section>
      <div className="flex items-baseline justify-between">
        <p className="text-[10px] font-semibold tracking-[.16em] text-bordo uppercase">
          {votacao ? "livros sugeridos" : <TituloEditavel k="proximas" />}
        </p>
        {fila.length ? (
          <Link href={`/clubes/${clubeId}/sugestoes`} className={linkSecao}>
            {votacao ? "votar →" : "organizar fila →"}
          </Link>
        ) : null}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ir();
        }}
        className="mt-2.5 flex h-11 items-center gap-1.5 rounded-pill border border-linha pr-1.5 pl-4 lg:rounded-[4px] lg:border-fio"
      >
        <label className="min-w-0 flex-1">
          <span className="sr-only">que livro você quer sugerir?</span>
          <input
            type="search"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            placeholder="buscar livro para sugerir"
            className="w-full bg-transparent text-[13px] outline-none placeholder:text-cinza"
          />
        </label>
        <button
          type="submit"
          className="flex h-8 flex-none items-center rounded-pill bg-bordo px-3.5 text-[11px] font-semibold text-creme hover:bg-bordo-suave"
        >
          sugerir
        </button>
      </form>
      {fila.length ? (
        <ul className="mt-3 flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
          {fila.slice(0, 6).map((l) => (
            <li key={l.id} className="w-[64px] flex-none">
              <Link href={`/clubes/${clubeId}/livro/${l.id}`}>
                <CapaAuto
                  livro={l.livro}
                  className="w-full [&>span:last-child]:text-[8px]"
                />
                <span className="mt-1 block truncate text-[10px] text-cinza">
                  {(quemTrouxe(l, membros, eu) ?? "").replace(
                    /^sugerido por /,
                    "",
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
