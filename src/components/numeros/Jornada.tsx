"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useModoEscuro } from "@/components/Aparencia";
import { estiloDoPerfil } from "@/lib/tema";
import { CapaLivro } from "@/components/CapaLivro";
import { useHidratado } from "@/components/PerfilHidratacao";
import { MapaPaises } from "@/components/numeros/MapaPaises";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { leiturasConcluidas } from "@/lib/leituras";
import { calcularNumeros, numero, paginasDoLivro, textoDias, mesDoReview, anoDaRetrospectiva, type Numeros } from "@/lib/numeros";
import { bandeira, paisesDasAutoras, type Pais } from "@/lib/nacionalidade";
import { linkDaAutoria } from "@/lib/autores";
import { corDoLivro } from "@/lib/cores";
import { treemap, diasDeLeituraNoAno } from "@/lib/jornada";

const MESES=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const CORES=["var(--color-bordo)","var(--tema-acento,var(--color-rosa-antigo))","var(--color-oliva)","var(--color-ouro)","color-mix(in srgb,var(--color-bordo) 60%,var(--color-creme))","color-mix(in srgb,var(--color-oliva) 55%,var(--color-bordo))"];
const seco="font-revista text-[23px] leading-tight text-ameixa";
const tons=["bg-descoberta-suave","bg-citacao-suave","bg-diario-suave","bg-rosa-fundo","bg-creme-quente"];
const painel="min-w-0 rounded-2xl border border-linha/60 bg-creme-quente p-4 sm:p-5";
const num="font-revista tabular-nums font-medium tracking-tight";
const contar=(n:number)=>`${numero(n)} ${n===1?"livro":"livros"}`;
const nota=(n:number|null|undefined)=>n==null?"—":n.toLocaleString("pt-BR",{maximumFractionDigits:1});
type Aba="ano"|"destaques";
type Destaque={rotulo:string;livro:LivroSalvo;valor:string};
const mesDe=(l:LivroSalvo)=>!l.lidoSoAno&&l.lidoEm?Number(l.lidoEm.slice(5,7))-1:-1;
const anoDe=(l:LivroSalvo)=>Number(l.lidoEm?.slice(0,4));
function Capa({livro,classe}:{livro:LivroSalvo;classe:string}){
  return <CapaLivro titulo={livro.titulo} capa={livro.capa} cor={corDoLivro(livro.id)} className={`${classe} [&>span:last-child]:hidden`}/>;
}
function Meta({n,atual}:{n:Numeros;atual:boolean}){
  const pct=n.meta?Math.round(n.total/n.meta*100):0;
  return <section className="rounded-xl bg-[var(--inverso-bordo,var(--color-bordo))] p-4 text-[var(--inverso-texto,var(--color-creme))] sm:p-5">
    <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-semibold text-[var(--inverso-texto,var(--color-creme))]/85">{atual?"Meta de leitura":"Leituras do ano"}</h2>{atual?<Link href="/perfil/editar" className="text-xs font-medium text-[var(--inverso-texto,var(--color-creme))]/85 underline-offset-2 hover:underline">{n.meta?"Editar":"Definir meta"}</Link>:null}</div>
    <div className="mt-3 flex items-baseline gap-2"><span className={`${num} text-[46px] leading-none`}>{numero(n.total)}</span><span className="text-sm text-[var(--inverso-texto,var(--color-creme))]/85">{n.meta?`/ ${numero(n.meta)} livros`:n.total===1?"livro":"livros"}</span>{n.meta?<span className={`${num} ml-auto text-2xl`}>{pct}%</span>:null}</div>
    {n.meta?<><div role="progressbar" aria-label="Meta anual de leitura" aria-valuenow={Math.min(pct,100)} aria-valuemin={0} aria-valuemax={100} className="mt-4 h-1.5 overflow-hidden rounded-full bg-[var(--inverso-texto,var(--color-creme))]/25"><div className="h-full rounded-full bg-[var(--inverso-rosa-claro,var(--color-rosa-claro))]" style={{width:`${Math.min(100,pct)}%`}}/></div>
      <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-[var(--inverso-texto,var(--color-creme))]/85">{n.faltam?<><span>Faltam {contar(n.faltam)}</span><span>Cerca de {n.porSemana.toLocaleString("pt-BR")} por semana</span></>:<span>Meta batida!</span>}</div></>:<p className="mt-3 text-xs text-[var(--inverso-texto,var(--color-creme))]/85">{atual?"Sem meta definida":`Total de leituras registradas em ${n.ano}`}</p>}
  </section>;
}
function Indicadores({n,dias}:{n:Numeros;dias:number}){
  const incompleto=n.paginasConhecidas<n.total;
  return <section aria-label="Estatísticas de leitura" className="flex flex-col justify-center py-3">
    <dl className="grid grid-cols-2 gap-y-4 text-center sm:grid-cols-4 sm:divide-x sm:divide-linha">
      {[{v:n.paginasConhecidas?`${incompleto?"≥ ":""}${numero(n.paginas)}`:"—",r:"Páginas"},{v:nota(n.media),r:"Nota média"},{v:n.paginasPorLivro!=null?numero(n.paginasPorLivro):"—",r:"Páginas por livro"},{v:numero(dias),r:"Dias de leitura"}].map(c=><div key={c.r} className="min-w-0 px-2"><dd className={`${num} text-[clamp(20px,3vw,35px)] leading-tight text-bordo`}>{c.v}</dd><dt className="mt-1 text-[11px] leading-snug text-cinza sm:text-xs">{c.r}</dt></div>)}
    </dl>
    {incompleto&&n.paginasConhecidas>0?<p className="mt-3 text-center text-[11px] text-cinza">Páginas conhecidas de {n.paginasConhecidas} de {n.total} leituras.</p>:null}
    <p className="mt-2 text-center text-[11px] text-cinza">Dias estimados pelo intervalo entre início e conclusão das leituras.</p>
  </section>;
}
const CORES_LIVRINHOS=["#692536","#8297D1","#59634F","#ECAABB","#D5DD76","#F1DFA0","#B65C3B"];
function Ritmo({n}:{n:Numeros}){
  const meses=MESES.map((mes,i)=>({mes,total:n.lidos.filter(l=>mesDe(l)===i).length, futuro:n.ano===new Date().getFullYear()&&i>new Date().getMonth()}));
  const max=Math.max(1,...meses.map(m=>m.total)), pico=meses.filter(m=>m.total===max&&m.total>0);
  const semMes=n.lidos.filter(l=>mesDe(l)<0).length;
  const limite=24;
  const altura=Math.max(60,Math.min(limite,max)*12+12);
  return <section className={painel}>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2"><h2 className={seco}>Ritmo de leitura</h2><Link href={`/numeros/calendario?ano=${n.ano}`} className="text-xs font-semibold text-bordo">Calendário ↗</Link></div>
    <figure aria-label="Leituras concluídas por mês">
      <div className="grid grid-cols-6 gap-x-2 gap-y-5 md:grid-cols-12 md:gap-x-1.5">
        {meses.map((m,mes)=>{
          const forte=m.total>0&&m.total===max;
          const excesso=Math.max(0,m.total-limite);
          return <div key={m.mes} className="flex min-w-0 flex-col items-center justify-end" title={`${m.mes}: ${m.futuro&&!m.total?"mês futuro":contar(m.total)}`}>
            <span className="sr-only">{m.mes}: {m.futuro&&!m.total?"mês futuro":contar(m.total)}{forte?", mês mais ativo":""}</span>
            <div aria-hidden="true" className="flex w-full flex-col items-center justify-end border-b border-linha pb-1" style={{minHeight:altura}}>
              {excesso>0?<span className="mb-1 text-[10px] font-semibold tabular-nums text-bordo">+{excesso}</span>:null}
              {m.total?<div className="flex w-full max-w-[45px] flex-col-reverse items-center gap-[2px]">
                {Array.from({length:Math.min(m.total,limite)},(_,i)=><span key={i} className="relative block h-[10px] shrink-0 rounded-[2px] border border-black/15 shadow-[0_1px_1px_#00000020]" style={{width:`${[96,82,91,76,88][i%5]}%`,background:CORES_LIVRINHOS[(mes+i)%CORES_LIVRINHOS.length],transform:`translateX(${[0,1,-1,0,1][i%5]}px)`}}>
                  <span className="absolute inset-y-[1px] right-[1px] w-[42%] rounded-r-[1px] bg-[#F6F0E5] opacity-90"/>
                  <span className="absolute right-[2px] top-[3px] h-px w-[33%] bg-[#B6A28F]/70"/>
                  <span className="absolute inset-y-[1px] left-[3px] w-px bg-white/45"/>
                </span>)}
              </div>:<span className={`mb-0.5 block h-px w-4 rounded-full ${m.futuro?"bg-linha/40":"bg-linha"}`}/>}
            </div>
            <span aria-hidden="true" className={`mt-2 text-[11px] ${forte?"font-semibold text-bordo":"text-cinza"}`}>{m.mes.slice(0,3)}{forte?<span className="ml-0.5 text-[9px]">✦</span>:null}</span>
          </div>;
        })}
      </div>
      <figcaption className="mt-4 text-xs leading-relaxed text-cinza"><span className="mb-1 block">Cada livrinho representa uma leitura concluída.</span>{pico.length===1?`${pico[0].mes} foi seu mês mais ativo, com ${contar(max)}.`:pico.length>1?`${pico.map(m=>m.mes).join(", ")}: ${contar(max)} em cada mês.`:"Ainda não há leituras registradas por mês."}{semMes?` ${contar(semMes)} sem mês definido.`:""}</figcaption>
    </figure>
  </section>;
}
function Revista({livros}:{livros:LivroSalvo[]}){
  const aberto=mesDoReview();
  if(!aberto)return <Link href="/journal" className="flex min-h-[146px] flex-col justify-between rounded-2xl bg-diario-suave p-5 text-ameixa"><span className="text-xs font-medium text-cinza">Edições mensais</span><span className="font-revista text-2xl">Seu mês em revista</span><span className="text-xs font-semibold text-bordo">Ver edições anteriores →</span></Link>;
  const chave=`${aberto.ano}-${String(aberto.mes+1).padStart(2,"0")}`;
  const doMes=livros.filter(l=>!l.lidoSoAno&&l.lidoEm?.startsWith(chave));
  const paginas=doMes.map(paginasDoLivro).filter((p):p is number=>!!p), soma=paginas.reduce((a,b)=>a+b,0);
  return <Link href={`/story?tipo=mes&mes=${chave}`} className="block h-full rounded-2xl bg-diario-suave p-5 text-ameixa transition-opacity hover:opacity-90">
    <div className="flex items-center justify-between gap-2"><h2 className="font-revista text-[24px] leading-tight">Seu mês em revista</h2><span className="text-xs font-medium">{MESES[aberto.mes]}</span></div>
    <div className="mt-4 flex min-w-0 items-center gap-3">
      {doMes.length?<div className="flex shrink-0 gap-1.5">{doMes.slice(0,3).map((l,i)=><Capa key={`${l.id}-${i}`} livro={l} classe="w-10 sm:w-12"/>)}</div>:null}
      <div className="min-w-0"><p className="text-sm font-semibold">{contar(doMes.length)} concluídos</p>{paginas.length?<p className="mt-1 text-xs">{paginas.length<doMes.length?"≥ ":""}{numero(soma)} páginas</p>:null}</div>
    </div><span className="mt-4 block text-xs font-semibold">Criar retrospectiva ↗</span>
  </Link>;
}
function GenerosVisuais({n}:{n:Numeros}){
  const lista=n.generos.filter(g=>g.nome!=="sem gênero");
  const total=lista.reduce((v,g)=>v+g.qtd,0);
  const sem=n.generos.find(g=>g.nome==="sem gênero")?.qtd??0;
  const principais=lista.slice(0,4);
  const restantes=lista.slice(4);
  const grupos=[...principais,...(restantes.length?[{nome:"Outros",qtd:restantes.reduce((v,g)=>v+g.qtd,0)}]:[])];
  const blocos=treemap(grupos.map((g,i)=>({item:{...g,i},valor:g.qtd})));
  return <section className="min-w-0">
    <h2 className={seco}>Seus gêneros</h2>
    {total?<><div className="relative mt-4 h-[176px] sm:h-[200px]" aria-hidden="true">{blocos.map(b=><div key={b.item.i} className="absolute p-[2px]" style={{left:b.x+"%",top:b.y+"%",width:b.w+"%",height:b.h+"%"}}><div className={`flex size-full min-w-0 flex-col justify-between overflow-hidden rounded-md p-2 sm:p-3 ${tons[b.item.i%tons.length]}`}>{b.w>=20&&b.h>=22?<><span className="line-clamp-2 break-words text-xs font-medium text-ameixa">{b.item.nome}</span><span className="font-revista text-[clamp(16px,2.5vw,28px)] leading-none text-bordo">{Math.round(b.item.qtd/total*100)}%</span></>:null}</div></div>)}</div>
    <ul className="mt-3 grid gap-x-4 gap-y-2 sm:grid-cols-2">{grupos.map((g,i)=><li key={i} className="flex min-w-0 items-center gap-2 text-xs"><span aria-hidden className={`size-3 shrink-0 rounded-sm border border-linha ${tons[i%tons.length]}`}/><span className="min-w-0 flex-1 break-words">{g.nome}</span><span className="shrink-0 tabular-nums text-cinza">{Math.round(g.qtd/total*100)}% · {g.qtd}</span></li>)}</ul>
    {restantes.length?<details className="mt-3 text-xs"><summary className="cursor-pointer font-semibold text-bordo">Ver todos os gêneros</summary><ul className="mt-2 space-y-1">{restantes.map(g=><li key={g.nome} className="flex justify-between gap-2"><span>{g.nome}</span><span>{contar(g.qtd)}</span></li>)}</ul></details>:null}
    <p className="mt-3 text-[11px] text-cinza">Percentuais entre leituras com gênero registrado.</p></>:<p className="mt-3 text-sm text-cinza">Nenhum gênero registrado.</p>}{sem?<p className="mt-1 text-xs text-cinza">{contar(sem)} sem gênero registrado.</p>:null}
  </section>;
}
function Destaques({n,extras}:{n:Numeros;extras?:ReactNode}){
  const recente=[...n.lidos].filter(l=>!l.lidoSoAno&&!l.lidoSoMes&&l.lidoEm).sort((a,b)=>b.lidoEm!.localeCompare(a.lidoEm!))[0];
  const livros:Destaque[]=[
    n.livroDoAno?{rotulo:"Mais bem avaliado",livro:n.livroDoAno,valor:`${nota(n.livroDoAno.nota)} ★`}:null,
    n.maisLongo?{rotulo:"Mais longo",livro:n.maisLongo,valor:`${numero(n.maisLongoPaginas??0)} páginas`}:null,
    n.maisRapido?{rotulo:"Leitura mais rápida",livro:n.maisRapido.l,valor:textoDias(n.maisRapido.dias)}:null,
    n.maisDemorado?{rotulo:"Leitura mais demorada",livro:n.maisDemorado.l,valor:textoDias(n.maisDemorado.dias)}:null,
    n.menosAmados[0]?{rotulo:"Menor avaliação",livro:n.menosAmados[0],valor:`${nota(n.menosAmados[0].nota)} ★`}:null,
    recente?{rotulo:"Mais recente",livro:recente,valor:recente.lidoEm!.slice(0,10).split("-").reverse().join("/")}:null,
  ].filter((d):d is Destaque=>!!d);
  const formatos=n.porFormato.filter(f=>f.qtd);
  const totalFormatos=formatos.reduce((v,f)=>v+f.qtd,0);
  const melhores=MESES.map((mes,i)=>{const lista=n.lidos.filter(l=>mesDe(l)===i&&l.nota!=null&&l.nota>0).sort((a,b)=>(b.nota??0)-(a.nota??0));return {mes,melhor:lista[0],pior:lista.length>1&&(lista[lista.length-1].nota??0)<(lista[0].nota??0)?lista[lista.length-1]:undefined,total:n.lidos.filter(l=>mesDe(l)===i).length}}).filter(m=>m.melhor);
  return <div className="space-y-7">
    {livros.length?<section><h2 className={seco}>Livros que marcaram o ano</h2><div className={`mt-4 grid gap-3 ${n.livroDoAno?"lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]":""}`}>
      {n.livroDoAno?<article className="flex min-w-0 flex-col justify-center rounded-2xl bg-citacao-suave p-4 sm:p-6"><Link href={`/livro/${n.livroDoAno.id}`} className="group flex min-w-0 items-center gap-4"><Capa livro={n.livroDoAno} classe="w-[76px] sm:w-[94px]"/><div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wider text-bordo">Mais bem avaliado</p><h3 className="mt-2 break-words font-revista text-[clamp(20px,2.5vw,29px)] leading-tight group-hover:underline">{n.livroDoAno.titulo}</h3><p className="mt-1 break-words text-sm text-cinza">{n.livroDoAno.autor}</p><p className="mt-2 font-revista text-xl text-bordo">{nota(n.livroDoAno.nota)} ★</p></div></Link>{n.maisAmados.length>1?<details className="mt-4 border-t border-linha/70 pt-3 text-xs"><summary className="cursor-pointer font-semibold text-bordo">Outras leituras bem avaliadas</summary><div className="mt-2 space-y-2">{n.maisAmados.filter(l=>l.id!==n.livroDoAno.id).map((l,i)=><Link key={l.id+"-"+i} href={`/livro/${l.id}`} className="flex justify-between gap-2"><span>{l.titulo}</span><span className="shrink-0">{nota(l.nota)} ★</span></Link>)}</div></details>:null}</article>:null}
      <div className="grid grid-cols-2 gap-2 sm:gap-3">{livros.filter(d=>d.rotulo!=="Mais bem avaliado").map((d,i)=><Link key={d.rotulo} href={`/livro/${d.livro.id}`} className={`group flex min-w-0 flex-col justify-between gap-2 rounded-xl p-3 ${tons[(i+2)%tons.length]}`}><span className="text-xs font-medium text-ameixa">{d.rotulo}</span><span className="font-revista text-[20px] leading-tight text-bordo sm:text-[23px]">{d.valor}</span><span className="flex min-w-0 items-center gap-2"><Capa livro={d.livro} classe="w-7"/><span className="line-clamp-2 min-w-0 break-words text-xs text-ameixa group-hover:underline">{d.livro.titulo}</span></span></Link>)}</div>
    </div></section>:null}
    <div className="grid items-start gap-6 border-t border-linha pt-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-8">
      <GenerosVisuais n={n}/>
      <section className={painel}><h2 className={seco}>Autores mais lidos</h2>{!n.autores.some(a=>a.nome)?<p className="mt-3 text-sm text-cinza">Nenhuma autoria registrada.</p>:null}<ol className="mt-3 divide-y divide-linha">{n.autores.filter(a=>a.nome).map((a,i)=><li key={a.nome} className="flex items-center gap-3 py-3"><span className={`${num} text-xl text-bordo`}>{String(i+1).padStart(2,"0")}</span><Link href={linkDaAutoria(a.nome)} className="min-w-0 flex-1 text-sm font-medium text-ameixa hover:text-bordo">{a.nome}</Link><span className="shrink-0 text-xs text-cinza">{contar(a.qtd)}{a.media!=null?` · ${nota(a.media)} ★`:""}</span></li>)}</ol></section>
    </div>
    <div className="grid gap-6 border-t border-linha pt-6 lg:grid-cols-2 lg:gap-10">
      <section><h2 className={seco}>Formatos de leitura</h2>{totalFormatos?<><div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-linha">{formatos.map(f=><span key={f.id} style={{width:`${f.qtd/totalFormatos*100}%`,background:CORES[["fisico","ebook","audio"].indexOf(f.id)]}}/>)}</div><div className="mt-3 flex flex-wrap gap-x-3 gap-y-2">{formatos.map(f=><div key={f.id} className="flex items-center gap-1.5 text-xs text-cinza"><span className="size-2 rounded-full" style={{background:CORES[["fisico","ebook","audio"].indexOf(f.id)]}}/>{f.curto} {Math.round(f.qtd/totalFormatos*100)}% · {contar(f.qtd)}</div>)}</div>{n.semFormato?<p className="mt-3 text-xs text-cinza">{contar(n.semFormato)} sem formato registrado.</p>:null}</>:<p className="mt-3 text-xs text-cinza">Nenhum formato registrado.</p>}</section>
      <Paises livros={n.lidos}/>
    </div>
    {extras}
    {melhores.length?<section className="border-t border-linha pt-6"><h2 className={seco}>Favoritos de cada mês</h2><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">{melhores.map(m=><article key={m.mes} className="min-w-0 border-b border-linha pb-3"><p className="text-xs font-semibold text-bordo">{m.mes}</p><p className="mt-1 text-[11px] text-cinza">{contar(m.total)}</p><Link href={`/livro/${m.melhor.id}`} className="group mt-2 block"><Capa livro={m.melhor} classe="w-[58px] sm:w-[68px]"/><p className="mt-2 line-clamp-2 break-words text-xs font-medium text-ameixa group-hover:underline">{m.melhor.titulo}</p><p className="mt-1 text-xs text-bordo">{nota(m.melhor.nota)} ★</p></Link>{m.pior?<Link href={`/livro/${m.pior.id}`} className="mt-2 block break-words text-[11px] text-cinza hover:underline">Menor nota: {m.pior.titulo}</Link>:null}</article>)}</div></section>:null}
    {n.maisAmados.length>1||n.menosAmados.length>1?<details className="border-t border-linha pt-4"><summary className="cursor-pointer text-sm font-semibold text-bordo">Mais avaliações do ano</summary><div className="mt-3 grid gap-5 sm:grid-cols-2">{([{titulo:"Notas mais altas",lista:n.maisAmados},{titulo:"Notas mais baixas",lista:n.menosAmados}]).filter(x=>x.lista.length).map(x=><section key={x.titulo}><h3 className="mb-2 text-sm font-medium text-ameixa">{x.titulo}</h3>{x.lista.map((l,i)=><Link key={`${l.id}-${i}`} href={`/livro/${l.id}`} className="flex justify-between gap-2 border-b border-linha py-2 text-xs"><span>{l.titulo}</span><span className="shrink-0 text-bordo">{nota(l.nota)} ★</span></Link>)}</section>)}</div></details>:null}
  </div>;
}
function Paises({livros}:{livros:LivroSalvo[]}){
  const chave=[...new Set(livros.map(l=>l.autor).filter(Boolean))].sort().join("|");
  const [resultado,setResultado]=useState<{chave:string;dados:Record<string,Pais|null>}|null>(null);
  useEffect(()=>{let ativo=true; if(chave)paisesDasAutoras(chave.split("|")).then(d=>{if(ativo)setResultado({chave,dados:d})}).catch(()=>{if(ativo)setResultado({chave,dados:{}})});return()=>{ativo=false}},[chave]);
  const dados=resultado?.chave===chave?resultado.dados:null;
  const contagem=new Map<string,{pais:Pais;qtd:number}>();
  for(const l of livros){const p=dados?.[l.autor?.toLowerCase()];if(p){const anterior=contagem.get(p.nome);contagem.set(p.nome,{pais:p,qtd:(anterior?.qtd??0)+1})}}
  const lista=[...contagem.values()].sort((a,b)=>b.qtd-a.qtd);
  return <section className="min-w-0"><h2 className={seco}>Nacionalidades</h2>{!chave?<p className="mt-3 text-xs text-cinza">Sem autoria registrada.</p>:!dados?<p role="status" className="mt-3 text-xs text-cinza">Consultando nacionalidades…</p>:lista.length?<><div className="mt-3"><MapaPaises lista={lista} semMoldura/></div><div className="mt-2 flex flex-wrap gap-x-3 gap-y-2">{lista.slice(0,10).map(p=><span key={p.pais.nome} className="text-xs text-cinza">{bandeira(p.pais.codigo)} {p.pais.nome} · {p.qtd}</span>)}</div><p className="mt-3 text-[10px] text-cinza">Nacionalidades identificadas via Wikidata.</p></>:<p className="mt-3 text-xs text-cinza">Nenhuma nacionalidade identificada.</p>}</section>;
}
export function JornadaConteudo({embutida=false,extras}:{embutida?:boolean;extras?:(n:Numeros)=>ReactNode}){
  const hidratado=useHidratado();
  const modoEscuro=useModoEscuro();
  const livros=usePerfil(s=>s.livros),meta=usePerfil(s=>s.meta),tema=usePerfil(s=>s.tema);
  const atual=new Date().getFullYear();
  const [ano,setAno]=useState(atual),[aba,setAba]=useState<Aba>("ano");
  const concluidas=useMemo(()=>leiturasConcluidas(livros),[livros]);
  const anos=useMemo(()=>[...new Set([atual,...concluidas.map(anoDe).filter(a=>Number.isInteger(a)&&a>=1900&&a<=atual)])].sort((a,b)=>b-a),[concluidas,atual]);
  const visivel=anos.includes(ano)?ano:atual;
  const n=useMemo(()=>calcularNumeros(livros,visivel===atual?meta:null,visivel),[livros,meta,visivel,atual]);
  useEffect(()=>{const ler=()=>{const q=new URLSearchParams(window.location.search);const secao=q.get(embutida?"secao":"aba");setAba(secao==="destaques"||secao==="leituras"||secao==="perfil"?"destaques":"ano");const y=Number(q.get("ano"));setAno(y>=1900&&y<=atual?y:atual)};ler();window.addEventListener("popstate",ler);return()=>window.removeEventListener("popstate",ler)},[atual,embutida]);
  function trocar(a:Aba,y:number){setAba(a);setAno(y);const u=new URL(window.location.href);const chave=embutida?"secao":"aba";if(a==="ano")u.searchParams.delete(chave);else u.searchParams.set(chave,a);if(y===atual)u.searchParams.delete("ano");else u.searchParams.set("ano",String(y));window.history.replaceState(null,"",u)}
  return hidratado?<div style={estiloDoPerfil(embutida?tema:"the-original",modoEscuro)} className={`min-w-0 bg-creme text-ameixa ${embutida?"pb-6":"flex flex-1 flex-col px-4 pb-10 pt-5 sm:px-6 lg:px-10 lg:pt-8"}`}><div className="mx-auto w-full max-w-[1120px]">
    <header className="flex items-center justify-between gap-3"><h1 className="font-revista text-[30px] leading-tight text-bordo">Sua jornada</h1><select aria-label="Ano da jornada" className="h-10 rounded-full border border-linha bg-creme px-4 text-sm font-semibold text-bordo" value={visivel} onChange={e=>trocar(aba,Number(e.target.value))}>{anos.map(y=><option key={y} value={y}>{y}</option>)}</select></header>
    <nav aria-label="Seções da jornada" className="my-4 flex gap-5 border-b border-linha">{([{id:"ano",nome:"O ano"},{id:"destaques",nome:"Destaques"}] as const).map(a=><button key={a.id} type="button" aria-pressed={aba===a.id} onClick={()=>trocar(a.id,visivel)} className={`min-h-11 flex-1 border-b-2 px-4 text-sm sm:flex-none sm:px-8 ${aba===a.id?"border-bordo font-semibold text-bordo":"border-transparent text-cinza hover:text-bordo"}`}>{a.nome}</button>)}</nav>
    <div className="mt-5">
    {aba==="ano"?<div className="space-y-5 sm:space-y-6">
      <div className="grid items-center gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-6"><Meta n={n} atual={visivel===atual}/><Indicadores n={n} dias={diasDeLeituraNoAno(livros,visivel)}/></div>
      <Ritmo n={n}/>{visivel===atual?<Revista livros={concluidas}/>:null}
      {!n.total?<p className="text-sm text-cinza">Nenhuma leitura concluída neste ano. <Link href="/estantes" className="font-semibold text-bordo">Ir para as estantes</Link></p>:null}
      <Link href="/foco" className="group flex items-center gap-3 rounded-2xl bg-descoberta-suave p-4 sm:p-5"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-creme-quente text-bordo"><svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6M12 2v3"/></svg></span><span className="min-w-0 flex-1"><span className="block font-revista text-xl text-ameixa">Sessão de foco</span><span className="mt-1 block text-xs text-cinza">Reserve um tempo para a próxima leitura</span></span><span className="shrink-0 text-xs font-semibold text-bordo group-hover:underline">Abrir →</span></Link>
      <section><h2 className={seco}>Seus registros</h2><div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">{[
        {href:`/caderno?ano=${visivel}`,rotulo:"Caderno de leitura",icone:"M5 3h13a2 2 0 0 1 2 2v16H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3 0v18m3-12h6m-6 4h4",tom:"bg-rosa-fundo"},
        {href:`/numeros/calendario?ano=${n.ano}`,rotulo:"Calendário",icone:"M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 4h1m3 0h1m3 0h1",tom:"bg-descoberta-suave"},
        {href:"/desafios",rotulo:"Desafios",icone:"M7 3h10v6a5 5 0 0 1-10 0V3ZM7 5H3v3a4 4 0 0 0 5 4m9-7h4v3a4 4 0 0 1-5 4m-4 2v6m-4 1h8",tom:"bg-citacao-suave"},
        {href:"/journal",rotulo:"Revistas",icone:"M12 5C9 3 6 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15M6 8h3m6 0h3",tom:"bg-diario-suave"},
      ].map(a=><Link key={a.href} href={a.href} className={`group flex min-h-[90px] min-w-0 flex-col justify-between gap-3 rounded-xl p-3 sm:p-4 ${a.tom}`}><svg aria-hidden viewBox="0 0 24 24" className="size-6 text-bordo" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={a.icone}/></svg><span className="flex items-center justify-between gap-1 text-xs font-semibold text-ameixa sm:text-sm"><span>{a.rotulo}</span><span aria-hidden className="text-bordo group-hover:translate-x-0.5">↗</span></span></Link>)}</div>{anoDaRetrospectiva()===visivel?<Link href="/numeros/retrospectiva" className="mt-3 flex items-center justify-between rounded-xl border border-linha p-4 text-sm font-semibold text-bordo">Retrospectiva de {visivel}<span>→</span></Link>:null}</section>
      <details className="border-t border-linha pt-3"><summary className="cursor-pointer text-sm font-semibold text-bordo">Conferir leituras de {visivel} · {n.total}</summary><div className="mt-3 grid max-h-[340px] gap-3 overflow-auto sm:grid-cols-2">{[...n.lidos].sort((a,b)=>(b.lidoEm??"").localeCompare(a.lidoEm??"")).map((l,i)=><Link key={`${l.id}-${i}`} href={`/livro/${l.id}`} className="flex min-w-0 items-center gap-2 text-xs"><Capa livro={l} classe="w-8 shrink-0"/><span className="min-w-0"><span className="block truncate font-medium">{l.titulo}</span><span className="block text-cinza">{l.lidoSoAno?l.lidoEm?.slice(0,4):l.lidoSoMes?l.lidoEm?.slice(0,7):l.lidoEm?.slice(0,10).split("-").reverse().join("/")}</span></span></Link>)}</div></details>
      {concluidas.some(l=>!l.lidoEm)?<p className="text-xs text-cinza">{contar(concluidas.filter(l=>!l.lidoEm).length)} sem data. <Link href="/estantes/lidos" className="font-semibold text-bordo">Preencher datas</Link></p>:null}
    </div>:n.total?<Destaques n={n} extras={extras?.(n)}/>:<p className="py-6 text-sm text-cinza">Os destaques aparecem quando houver leituras concluídas neste ano.</p>}
    </div>
  </div></div>:null;
}
