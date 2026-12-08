"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaLivro } from "@/components/CapaLivro";
import { useHidratado } from "@/components/PerfilHidratacao";
import { corDoLivro } from "@/lib/cores";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import css from "@/components/foco/ambiente.module.css";
import { Ambiente } from "@/components/foco/Ambiente";
import { Cena, CENAS, type IdCena } from "@/components/foco/Cena";
import cssCena from "@/components/foco/cena.module.css";
import { SelosFoco, historicoFoco, resumoFoco } from "@/components/foco/ExperienciaFoco";
import { useSomFoco, SONS, type SomFoco } from "@/components/foco/useSomFoco";
import { sincronizarProgressoNosClubes } from "@/lib/clubes";
import { sincronizarProgressoNosCoreads } from "@/lib/lerjunto";

const CHAVE = "bookside-foco";
const CHAVE_CENA = "bookside-foco-cena";
const lerCena = ():IdCena => { try { return CENAS.find(c=>c.id===localStorage.getItem(CHAVE_CENA))?.id ?? "capa"; } catch { return "capa"; } };
type Sessao = { livroId:string; desde:number|null; acumulado:number; meta:number; paginaInicial?:number; inicio?:number; som?:SomFoco };
const ler = ():Sessao|null => { try { const s=JSON.parse(localStorage.getItem(CHAVE)??"null"); return s&&typeof s.livroId==="string"&&Number.isFinite(s.acumulado)&&Number.isFinite(s.meta)?s:null; } catch {return null;} };
const gravar=(s:Sessao|null)=>{try{if(s)localStorage.setItem(CHAVE,JSON.stringify(s));else localStorage.removeItem(CHAVE);}catch{/* sem armazenamento */}};
const decorrido=(s:Sessao)=>Math.max(0,s.acumulado+(s.desde?Date.now()-s.desde:0));
const relogio=(ms:number)=>{const t=Math.max(0,Math.floor(ms/1000));const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return (h?h+":"+String(m).padStart(2,"0"):String(m).padStart(2,"0"))+":"+String(s).padStart(2,"0");};
const fmt=(min:number)=>min>=60?Math.floor(min/60)+"h "+(min%60?min%60+"min":""):min+" min";
type Progresso = {nome:string; atual:number; max?:number; unidade:"pagina"|"capitulo"|"tempo"|"percentual"};
function progressoDe(l?:LivroSalvo):Progresso{
  if(l?.unidadeProgresso==="capitulo")return {nome:"Capítulo atual",atual:l.capituloAtual??0,max:l.totalCapitulos,unidade:"capitulo"};
  if(l?.unidadeProgresso==="tempo"||l?.formato==="audio")return {nome:"Tempo ouvido (minutos totais)",atual:l.minutosOuvidos??0,max:l.duracaoAudio,unidade:"tempo"};
  if(l?.unidadeProgresso==="percentual")return {nome:"Percentual lido",atual:l.percentualAtual??0,max:100,unidade:"percentual"};
  return {nome:"Página atual",atual:l?.paginaAtual??0,max:l?.paginas,unidade:"pagina"};
}
function Foco(){
  const params=useSearchParams(), livros=usePerfil(s=>s.livros), editarLivro=usePerfil(s=>s.editarLivro);
  const lendo=livros.filter(l=>l.status==="lendo");
  const [sessao,setSessao]=useState<Sessao|null>(ler);
  const [livroId,setLivroId]=useState(()=>sessao?.livroId??params.get("livro")??lendo[0]?.id??"");
  const [meta,setMeta]=useState(sessao?.meta??25);
  const [som,setSom]=useState<SomFoco>(sessao?.som??"silencio");
  const [terminando,setTerminando]=useState(false),[valor,setValor]=useState("");
  const [sessoes,setSessoes]=useState(false);
  const [cena,setCena]=useState<IdCena>(lerCena);
  const [resultado,setResultado]=useState<{minutos:number;titulo:string;paginas?:number;id:string;selos:string[]}|null>(null);
  const [controles,setControles]=useState(true),[,setTique]=useState(0);
  const salvando=useRef(false),avisou=useRef(false);
  const livro=livros.find(l=>l.id===sessao?.livroId)??(!sessao?(lendo.find(l=>l.id===livroId)??lendo[0]):undefined);
  const ms=sessao?decorrido(sessao):0, alvo=(sessao?.meta??meta)*60000, chegou=!!sessao&&alvo>0&&ms>=alvo;
  const registros=historicoFoco(livros), resumo=resumoFoco(registros);
  const progresso=progressoDe(livro), p=Number(valor);
  const invalido=!!valor.trim()&&(!Number.isInteger(p)||p<progresso.atual||p<0||(!!progresso.max&&p>progresso.max));
  const curta=!!sessao&&ms<60000;
  const {tocar: tocarSom,bloqueado: somBloqueado}=useSomFoco(sessao?.desde?som:"silencio");
  useEffect(()=>{if(!sessao?.desde)return;const t=setInterval(()=>setTique(x=>x+1),1000);return()=>clearInterval(t);},[sessao?.desde]);
  useEffect(()=>{if(!sessao?.desde||!("wakeLock" in navigator))return;let trava:WakeLockSentinel|null=null,ativo=true;const pedir=()=>{if(document.visibilityState==="visible")navigator.wakeLock.request("screen").then(w=>{if(ativo)trava=w;else void w.release();}).catch(()=>{});};pedir();document.addEventListener("visibilitychange",pedir);return()=>{ativo=false;document.removeEventListener("visibilitychange",pedir);void trava?.release();};},[sessao?.desde]);
  useEffect(()=>{if(chegou&&!avisou.current){avisou.current=true;navigator.vibrate?.([120,80,120]);}},[chegou]);
  function mudar(s:Sessao|null){gravar(s);setSessao(s);}
  function iniciar(){if(!livro)return;tocarSom(som);const agora=Date.now();salvando.current=false;avisou.current=false;setControles(true);setResultado(null);mudar({livroId:livro.id,desde:agora,inicio:agora,acumulado:0,meta,paginaInicial:livro.paginaAtual,som});}
  function pausar(){if(sessao?.desde)mudar({...sessao,acumulado:decorrido(sessao),desde:null});}
  function continuar(){if(sessao&&!sessao.desde){tocarSom(som);mudar({...sessao,desde:Date.now()});}}
  function maisTempo(){if(sessao&&sessao.meta>0){avisou.current=false;mudar({...sessao,meta:Math.max(sessao.meta,Math.ceil(ms/60000))+5});}}
  function escolherSom(v:SomFoco){if(sessao?.desde)tocarSom(v);setSom(v);if(sessao)mudar({...sessao,som:v});}
  function finalizar(){pausar();setControles(true);setTerminando(true);}
  function descartar(){mudar(null);setTerminando(false);setValor("");}
  function salvar(){
    if(!sessao||!livro||curta||invalido||salvando.current)return;
    salvando.current=true;
    const minutos=Math.floor(decorrido(sessao)/60000);
    const paginas=valor.trim()&&progresso.unidade==="pagina"&&sessao.paginaInicial!==undefined?Math.max(0,p-sessao.paginaInicial):undefined;
    const registro={em:new Date(sessao.inicio??Date.now()-decorrido(sessao)).toISOString(),minutos,paginas};
    const atualizacao:Partial<LivroSalvo>={sessoes:[...(livro.sessoes??[]),registro]};
    if(valor.trim()){
      atualizacao.unidadeProgresso=progresso.unidade;
      if(progresso.unidade==="pagina")atualizacao.paginaAtual=p;
      else if(progresso.unidade==="capitulo")atualizacao.capituloAtual=p;
      else if(progresso.unidade==="tempo")atualizacao.minutosOuvidos=p;
      else atualizacao.percentualAtual=p;
    }
    const depois=resumoFoco([...registros,{...registro,titulo:livro.titulo,id:livro.id}]);
    editarLivro(livro,atualizacao);
    if(valor.trim()){
      // a página registrada no foco também vale para o clube e para as leituras compartilhadas
      if(progresso.unidade==="pagina"){void sincronizarProgressoNosClubes(livro,p,false);void sincronizarProgressoNosCoreads(livro,p,false);}
      else if(progresso.unidade==="capitulo"||progresso.unidade==="tempo")void sincronizarProgressoNosClubes(livro,p,false,progresso.unidade);
    }
    setResultado({minutos,titulo:livro.titulo,paginas,id:livro.id,selos:depois.selos.filter(s=>s.conquistado&&!resumo.selos.some(a=>a.id===s.id&&a.conquistado)).map(s=>s.nome)});
    mudar(null);setTerminando(false);setValor("");
  }
  // lendo, os botões somem depois de um tempo; um toque na tela traz de volta
  const correndo=!!sessao?.desde&&!terminando;
  useEffect(()=>{if(!correndo||!controles||!livro)return;const t=setTimeout(()=>setControles(false),6000);return()=>clearTimeout(t);},[correndo,controles,livro]);
  const visiveis=controles||!correndo;
  const nomeSom=(SONS.find(x=>x.id===som)?.nome??"Sem som").toLowerCase();
  const daTela=resultado?livros.find(l=>l.id===resultado.id):livro;
  const texto="inline-flex min-h-11 items-center justify-center text-[15px] font-semibold";
  const cheio="flex h-14 w-full items-center justify-center rounded-full bg-[#F6F0E5] text-[17px] font-semibold text-[#3C1624] disabled:opacity-45";
  const redondo="grid size-[52px] flex-none place-items-center rounded-full border border-[#F6F0E5]/60 text-2xl disabled:opacity-35";
  const escolhaSom=<span className={`${texto} relative has-[:focus-visible]:outline-2`}><span aria-hidden>{som==="silencio"?nomeSom:"som: "+nomeSom}</span><select aria-label="Som ambiente" value={som} onChange={e=>escolherSom(e.target.value as SomFoco)} className="absolute inset-0 size-full cursor-pointer text-[16px] text-[#272725] opacity-0">{SONS.map(x=><option key={x.id} value={x.id}>{x.nome.toLowerCase()}</option>)}</select></span>;
  const escolhaCena=<span className={`${texto} relative has-[:focus-visible]:outline-2`}><span aria-hidden>cena: {CENAS.find(c=>c.id===cena)?.nome}</span><select aria-label="Cena do foco" value={cena} onChange={e=>{const v=e.target.value as IdCena;setCena(v);try{localStorage.setItem(CHAVE_CENA,v);}catch{/* sem armazenamento */}}} className="absolute inset-0 size-full cursor-pointer text-[16px] text-[#272725] opacity-0">{CENAS.map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}</select></span>;
  const ilustrada=cena!=="capa";
  // sem limite, a cena leva uma hora para mudar inteira
  const avanco=resultado?1:sessao?Math.min(1,ms/(alvo||3600000)):0;
  const fase=resultado?"fim":terminando?"terminar":sessao?"lendo":"preparar";
  return <div className="fixed inset-0 z-50 overflow-y-auto bg-[#1d1416] font-sans text-[#F6F0E5]" onPointerDown={()=>{if(correndo&&!controles)setTimeout(()=>setControles(true),0);}}>
    {cena==="capa"?<Ambiente livro={daTela} andando={!!sessao?.desde}/>:<Cena id={cena} t={avanco} andando={!!sessao?.desde} curta={fase==="terminar"}/>}
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-6 pt-[max(8px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
      <h1 className="sr-only">foco</h1>
      <header className={`flex h-12 flex-none items-center justify-between transition-opacity duration-700 ${visiveis?"":"pointer-events-none opacity-0 focus-within:opacity-100"}`}>
        <Link href="/inicio" aria-label="Sair do foco" className="-ml-2.5 grid size-11 place-items-center"><svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></Link>
        {fase==="preparar"&&registros.length?<button type="button" onClick={()=>setSessoes(true)} className={texto}>{resumo.semana?fmt(resumo.semana).trim()+" esta semana":"suas sessões"}</button>:null}
      </header>
      <div className="flex flex-1 items-center justify-center py-5">{daTela&&!ilustrada?<div className={sessao?.desde?css.respira:""}><CapaLivro key={daTela.id} titulo={daTela.titulo} capa={daTela.capa} cor={corDoLivro(daTela.id)} carregarLogo className="!h-[min(38dvh,340px)] !shadow-[0_30px_60px_-20px_rgba(0,0,0,.75)] [&>span:last-child]:!text-[20px]"/></div>:null}</div>
      <div className={ilustrada?`-mx-6 -mb-[max(24px,env(safe-area-inset-bottom))] px-6 pt-4 pb-[max(24px,env(safe-area-inset-bottom))] ${cssCena.painel}`:""} style={{"--base":CENAS.find(c=>c.id===cena)?.base} as React.CSSProperties}>
      {fase==="preparar"?<section key="preparar" className="flex flex-none flex-col gap-5">
        {livro?<>
          <div className="text-center"><h2 className="line-clamp-2 font-revista text-[24px] leading-tight">{livro.titulo}</h2>
            {lendo.length>1?<span className={`${texto} relative has-[:focus-visible]:outline-2`}><span aria-hidden>trocar livro</span><select aria-label="Livro da sessão" value={livro.id} onChange={e=>setLivroId(e.target.value)} className="absolute inset-0 size-full cursor-pointer text-[16px] text-[#272725] opacity-0">{lendo.map(l=><option key={l.id} value={l.id}>{l.titulo}</option>)}</select></span>:<p className="mt-1.5 text-[14px]">{livro.autor}</p>}
          </div>
          <div className="flex items-center justify-between"><button type="button" aria-label="Menos 5 minutos" disabled={!meta||meta<=5} onClick={()=>setMeta(Math.max(5,Math.ceil(meta/5)*5-5))} className={redondo}>−</button><button type="button" aria-label={meta?meta+" minutos. Tirar o limite":"Sem limite. Voltar para 25 minutos"} onClick={()=>setMeta(meta?0:25)} className="min-h-12 px-3 text-center"><span className="block text-[22px] leading-tight font-medium">{meta?meta+" minutos":"sem limite"}</span><span className="text-[13px]">{meta?"tirar o limite":"pôr um tempo"}</span></button><button type="button" aria-label="Mais 5 minutos" disabled={!meta||meta>=240} onClick={()=>setMeta(Math.min(240,Math.floor(meta/5)*5+5))} className={redondo}>+</button></div>
          <button type="button" onClick={iniciar} className={cheio}>começar a ler</button>
          <div className="flex justify-between gap-4">{escolhaCena}{escolhaSom}</div>
        </>:<><h2 className="text-[32px] leading-tight font-medium tracking-[-.03em]">nenhum livro em andamento</h2><Link href="/estantes" className={cheio}>escolher um livro</Link></>}
      </section>:fase==="lendo"?<section key="lendo" className="flex flex-none flex-col items-center">
        <p className="h-6 text-[15px]" aria-live="polite">{!livro?"esse livro não está mais na estante":!sessao?.desde?"em pausa":chegou?"tempo cumprido, pode continuar":""}</p>
        <p aria-live="off" className="text-[clamp(72px,23vw,96px)] leading-none font-light tracking-[-.05em] tabular-nums">{alvo&&ms>alvo?"+":""}{relogio(alvo?Math.abs(alvo-ms):ms)}</p>
        <div className={`mt-[6dvh] flex w-full flex-wrap items-center justify-between gap-x-4 transition-opacity duration-700 ${visiveis?"":"pointer-events-none opacity-0 focus-within:opacity-100"}`}>
          {livro?<><button type="button" onClick={sessao?.desde?pausar:continuar} className={texto}>{sessao?.desde?"pausar":"continuar"}</button>{sessao?.meta?<button type="button" onClick={maisTempo} className={texto}>+5 min</button>:null}{somBloqueado&&sessao?.desde&&som!=="silencio"?<button type="button" onClick={()=>tocarSom(som)} className={texto}>ligar o som</button>:escolhaSom}<button type="button" onClick={finalizar} className={texto}>terminar</button></>:<button type="button" onClick={()=>{if(window.confirm("descartar a sessão?"))descartar();}} className={texto}>descartar a sessão</button>}
        </div>
      </section>:fase==="terminar"?<section key="terminar" role="dialog" aria-label="Terminar a sessão" className="flex flex-none flex-col gap-5">
        <h2 className="text-[42px] leading-none font-medium tracking-[-.04em]">{curta?"menos de um minuto":Math.floor(ms/60000)+(ms<120000?" minuto":" minutos")+" de leitura"}</h2>
        {curta?<p className="text-[15px]">sessões tão curtas não são guardadas.</p>:<><label className="text-[15px]">{progresso.unidade==="pagina"?"em que página você parou?":progresso.unidade==="capitulo"?"em que capítulo você parou?":progresso.unidade==="tempo"?"quantos minutos do áudio você já ouviu?":"quantos por cento você já leu?"}<input type="number" inputMode="numeric" min={progresso.atual} max={progresso.max||undefined} step={1} value={valor} onChange={e=>setValor(e.target.value)} placeholder={String(progresso.atual)} className="mt-1 block h-14 w-full rounded-none border-b border-[#F6F0E5] bg-transparent !text-[32px] font-medium !outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none placeholder:text-[#F6F0E5]/50"/></label>{invalido?<p role="alert" className="-mt-2 text-[14px]">use um número inteiro a partir de {progresso.atual}{progresso.max?" e até "+progresso.max:""}.</p>:null}<button type="button" onClick={salvar} disabled={invalido||!livro} className={cheio}>guardar</button></>}
        <div className="flex justify-between"><button type="button" onClick={()=>{setTerminando(false);continuar();}} className={texto}>continuar lendo</button><button type="button" onClick={()=>{if(curta||window.confirm("descartar esta sessão?"))descartar();}} className={texto}>descartar</button></div>
      </section>:<section key="fim" className="flex flex-none flex-col gap-5" aria-live="polite">
        <div><h2 className="text-[42px] leading-none font-medium tracking-[-.04em]">{resultado!.minutos} {resultado!.minutos===1?"minuto":"minutos"}{resultado!.paginas?" e "+resultado!.paginas+(resultado!.paginas===1?" página":" páginas"):""}</h2><p className="mt-3 text-[15px]">sessão guardada{resultado!.selos.length?". selo novo: "+resultado!.selos.join(", ").toLowerCase():""}</p></div>
        <Link href={`/livro/${encodeURIComponent(resultado!.id)}`} className={cheio}>abrir o livro</Link>
        <div className="flex justify-between"><button type="button" onClick={()=>setResultado(null)} className={texto}>ler mais</button><button type="button" onClick={()=>{setResultado(null);setSessoes(true);}} className={texto}>ver suas sessões</button></div>
      </section>}
      </div>
    </div>
    {sessoes?<div className="fixed inset-0 z-10 overflow-y-auto bg-creme text-ameixa"><div className="mx-auto max-w-[720px] space-y-8 px-5 pt-[max(8px,env(safe-area-inset-top))] pb-16">
      <header className="flex h-14 items-center justify-between"><h2 className="text-[26px] font-medium tracking-[-.02em]">suas sessões</h2><button type="button" autoFocus onClick={()=>setSessoes(false)} className="min-h-11 text-[15px] font-semibold text-bordo">fechar</button></header>
      <section><p className="text-[44px] leading-none font-medium tracking-[-.04em] text-bordo">{fmt(resumo.semana)}</p><p className="mt-2 text-[15px]">nos últimos 7 dias, {fmt(resumo.total)} ao todo</p>
        <div className="mt-5 flex h-32 items-end gap-2">{resumo.ultimos.map(d=><div key={d.chave} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1 text-[12px]"><span>{d.minutos||""}</span><span className="w-full rounded-[2px] bg-bordo" style={{height:Math.max(2,d.minutos/Math.max(1,...resumo.ultimos.map(x=>x.minutos))*72)}}/><span className="text-cinza">{d.dia}</span></div>)}</div></section>
      <ul className="divide-y divide-linha border-y border-linha">{registros.slice(0,100).map((s,i)=><li key={s.em+"-"+i}><Link href={`/livro/${encodeURIComponent(s.id)}`} className="flex items-center gap-3 py-3"><span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{s.titulo}</span><span className="text-[13px] text-cinza">{new Date(s.em).toLocaleDateString("pt-BR",{day:"numeric",month:"long"})}{s.paginas?", "+s.paginas+(s.paginas===1?" página":" páginas"):""}</span></span><span className="flex-none text-[15px] text-bordo">{fmt(s.minutos)}</span></Link></li>)}</ul>
      <SelosFoco resumo={resumo}/>
    </div></div>:null}
  </div>;
}
export default function FocoPage(){const hidratado=useHidratado();return <AppShell aba="foco" menuCelular={false}>{hidratado?<Suspense fallback={null}><Foco/></Suspense>:null}</AppShell>;}
