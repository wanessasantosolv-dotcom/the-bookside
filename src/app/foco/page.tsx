"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaLivro } from "@/components/CapaLivro";
import { useHidratado } from "@/components/PerfilHidratacao";
import { corDoLivro } from "@/lib/cores";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { CenaFoco, CeuFoco } from "@/components/foco/CenaFoco";
import { SelosFoco, historicoFoco, resumoFoco } from "@/components/foco/ExperienciaFoco";
import { useSomFoco, SONS, type SomFoco } from "@/components/foco/useSomFoco";
import { sincronizarProgressoNosClubes } from "@/lib/clubes";
import { sincronizarProgressoNosCoreads } from "@/lib/lerjunto";

const CHAVE = "bookside-foco";
type Sessao = { livroId:string; desde:number|null; acumulado:number; meta:number; paginaInicial?:number; inicio?:number; som?:SomFoco };
const ler = ():Sessao|null => { try { const s=JSON.parse(localStorage.getItem(CHAVE)??"null"); return s&&typeof s.livroId==="string"&&Number.isFinite(s.acumulado)&&Number.isFinite(s.meta)?s:null; } catch {return null;} };
const gravar=(s:Sessao|null)=>{try{if(s)localStorage.setItem(CHAVE,JSON.stringify(s));else localStorage.removeItem(CHAVE);}catch{/* sem armazenamento */}};
const decorrido=(s:Sessao)=>Math.max(0,s.acumulado+(s.desde?Date.now()-s.desde:0));
const relogio=(ms:number)=>{const t=Math.max(0,Math.floor(ms/1000));const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return (h?h+":"+String(m).padStart(2,"0"):String(m).padStart(2,"0"))+":"+String(s).padStart(2,"0");};
const fmt=(min:number)=>min>=60?Math.floor(min/60)+"h "+(min%60?min%60+"min":""):min+" min";
const SETE=Array.from({length:14},(_,i)=>{const a=-Math.PI/2+i*Math.PI/7,r=i%2?5:11.5;return (12+r*Math.cos(a)).toFixed(2)+","+(12+r*Math.sin(a)).toFixed(2);}).join(" ");
const Estrela=({acesa,grande}:{acesa:boolean;grande?:boolean})=><svg aria-hidden viewBox="0 0 24 24" className={grande?"size-[22px]":"size-[15px]"} fill={acesa?"#ffcb45":"rgba(255,255,255,.17)"}><polygon points={SETE}/></svg>;
// dias seguidos até hoje, contando a sessão de agora
function seguidos(registros:{em:string}[]){const dias=new Set(registros.map(r=>new Date(r.em).toDateString()));const d=new Date();let n=1;for(d.setDate(d.getDate()-1);dias.has(d.toDateString());d.setDate(d.getDate()-1))n++;return n;}
const Icone=({d,grande,cheio}:{d:string;grande?:boolean;cheio?:boolean})=><svg aria-hidden viewBox="0 0 24 24" className={grande?"size-[30px]":"size-[22px]"} fill={cheio?"currentColor":"none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>;
const SOM_ICONE="M4 10v4h4l5 4V6l-5 4zM17 9a4 4 0 0 1 0 6";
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
  const [sessoes,setSessoes]=useState(false),[trocando,setTrocando]=useState(false);
  const [resultado,setResultado]=useState<{minutos:number;titulo:string;paginas?:number;id:string;selos:string[];dias:number;estrela:boolean}|null>(null);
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
    setResultado({minutos,titulo:livro.titulo,paginas,id:livro.id,dias:seguidos(registros),estrela:!resumo.hoje,selos:depois.selos.filter(s=>s.conquistado&&!resumo.selos.some(a=>a.id===s.id&&a.conquistado)).map(s=>s.nome)});
    mudar(null);setTerminando(false);setValor("");
  }
  // lendo, os botões somem depois de um tempo; um toque na tela traz de volta
  const correndo=!!sessao?.desde&&!terminando;
  useEffect(()=>{if(!correndo||!controles||!livro)return;const t=setTimeout(()=>setControles(false),6000);return()=>clearTimeout(t);},[correndo,controles,livro]);
  const visiveis=controles||!correndo;
  const fase=resultado?"fim":terminando?"terminar":sessao?(sessao.desde?"lendo":"pausa"):"preparar";
  // uma estrela por dia lido nos últimos 7; a de hoje acende já durante a sessão
  const acesas=Math.min(7,resumo.ultimos.filter(d=>d.minutos>0).length+(sessao&&!resumo.hoje?1:0));
  const paginasAgora=resultado?resultado.paginas:valor.trim()&&!invalido&&progresso.unidade==="pagina"&&sessao?.paginaInicial!==undefined?Math.max(0,p-sessao.paginaInicial):undefined;
  const cheio="flex h-14 w-full flex-none items-center justify-center gap-2.5 rounded-full bg-[#f7a1b5] text-[16px] font-bold text-[#3d1424] disabled:opacity-45";
  const texto="inline-flex min-h-11 items-center justify-center text-[14px] font-semibold";
  const redondo="grid size-[54px] flex-none place-items-center rounded-full border border-white/15 bg-white/[.09]";
  const cartao="rounded-[18px] bg-white/[.09]";
  const chip=(ativo:boolean)=>`min-h-10 rounded-full border px-[15px] text-[13px] ${ativo?"border-transparent bg-[#f7a1b5] font-bold text-[#3d1424]":"border-white/15 bg-white/[.09]"}`;
  const titulo="!font-revista !text-[30px] !leading-[1.1] !font-normal text-center";
  const suave="text-[#c4a7bd]";
  const placar=(min:number,dias:number)=><div className="mt-3 flex w-full gap-2">{[[min,min===1?"minuto":"minutos"],[paginasAgora??"–",paginasAgora===1?"página":"páginas"],[dias,dias===1?"dia seguido":"dias seguidos"]].map(([n,r])=><div key={r} className={`flex-1 py-2.5 text-center ${cartao}`}><div className="font-revista text-[28px] leading-tight">{n}</div><div className={`text-[11px] ${suave}`}>{r}</div></div>)}</div>;
  const visivel=`transition-opacity duration-700 ${visiveis?"":"pointer-events-none opacity-0 focus-within:opacity-100"}`;
  const perdido=<button type="button" onClick={()=>{if(window.confirm("descartar a sessão?"))descartar();}} className={cheio}>descartar a sessão</button>;
  return <div className="fixed inset-0 z-50 overflow-x-hidden overflow-y-auto font-sans text-[#fdf0e8]" onPointerDown={()=>{if(correndo&&!controles)setTimeout(()=>setControles(true),0);}}>
    <CeuFoco pose={fase==="lendo"?"lendo":"cafe"}/>
    <div className="relative mx-auto flex h-dvh min-h-[600px] w-full max-w-[440px] flex-col items-center px-6 pt-[max(8px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
      <h1 className="sr-only">foco</h1>
      <header className={`relative z-10 flex h-12 w-full flex-none items-center justify-between gap-3 ${visivel}`}>
        <Link href="/inicio" aria-label="Sair do foco" className="grid size-10 flex-none place-items-center rounded-full bg-white/[.09]"><Icone d="M6 6l12 12M18 6 6 18"/></Link>
        {fase==="lendo"?<span className={`min-w-0 truncate text-[13px] ${suave}`}>{livro?.titulo}</span>:null}
        {fase==="preparar"&&registros.length?<button type="button" onClick={()=>setSessoes(true)} className={texto}>{resumo.semana?fmt(resumo.semana).trim()+" esta semana":"suas sessões"}</button>:<span className="w-10 flex-none"/>}
      </header>
      {fase==="preparar"?<>
        <h2 className={`relative z-10 mt-1 flex-none ${titulo}`}>{livro?<>hora de se <i>aconchegar</i></>:"nenhum livro em andamento"}</h2>
        <CenaFoco pose="cafe"/>
        {livro?<div className="relative z-10 flex w-full flex-none flex-col items-center">
          <div className={`flex w-full items-center gap-3 px-3.5 py-2.5 ${cartao}`}>
            {trocando?<div role="radiogroup" aria-label="Livro da sessão" className="flex min-w-0 flex-1 gap-2.5 overflow-x-auto p-0.5">{lendo.map(l=><button key={l.id} type="button" role="radio" aria-checked={l.id===livro.id} aria-label={l.titulo} onClick={()=>{setLivroId(l.id);setTrocando(false);}} className={`flex-none rounded-[4px] p-0.5 ${l.id===livro.id?"ring-2 ring-[#f7a1b5]":"opacity-60"}`}><CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className="w-10"/></button>)}</div>:<>
              <CapaLivro key={livro.id} titulo={livro.titulo} capa={livro.capa} cor={corDoLivro(livro.id)} carregarLogo className="w-10 [&>span:last-child]:!text-[6px]"/>
              <div className="min-w-0 flex-1"><div className="truncate font-revista text-[17px]">{livro.titulo}</div><div className={`truncate text-[12px] ${suave}`}>{progresso.unidade==="pagina"&&progresso.atual?"você parou na página "+progresso.atual:livro.autor}</div></div>
              {lendo.length>1?<button type="button" onClick={()=>setTrocando(true)} className={`min-h-11 flex-none text-[12px] ${suave}`}>trocar</button>:null}
            </>}
          </div>
          <div role="radiogroup" aria-label="Tempo da sessão" className="mt-3 flex gap-[7px]">{[15,25,45,0].map(m=><button key={m} type="button" role="radio" aria-checked={meta===m} onClick={()=>setMeta(m)} className={chip(meta===m)}>{m?m+" min":"livre"}</button>)}</div>
          <div role="radiogroup" aria-label="Som ambiente" className="mt-2 flex flex-wrap justify-center gap-[7px]">{SONS.map(x=><button key={x.id} type="button" role="radio" aria-checked={som===x.id} onClick={()=>setSom(x.id)} className={chip(som===x.id)}>{x.id==="silencio"?"silêncio":x.nome.toLowerCase()}</button>)}</div>
          <button type="button" onClick={iniciar} className={cheio+" mt-4"}>começar a ler</button>
        </div>:<div className="relative z-10 w-full flex-none text-center"><p className={`mb-4 text-[14px] ${suave}`}>marque um livro como lendo na estante e volte aqui.</p><Link href="/estantes" className={cheio}>escolher um livro</Link></div>}
      </>:fase==="lendo"?<>
        <div className="relative z-10 flex flex-none flex-col items-center">
          <p aria-live="off" className="mt-3 font-revista text-[clamp(60px,20vw,80px)] leading-none tracking-[-.02em] tabular-nums">{alvo&&ms>alvo?"+":""}{relogio(alvo?Math.abs(alvo-ms):ms)}</p>
          <p className={`mt-1 flex items-center gap-3 text-[13px] ${suave}`} aria-live="polite">{!livro?"esse livro não está mais na estante":chegou?"tempo cumprido, pode continuar":sessao?.meta?"de "+sessao.meta+" minutos":"sem limite"}{livro&&sessao?.meta?<button type="button" onClick={maisTempo} className={`min-h-8 font-bold text-[#fdf0e8] ${visivel}`}>+5 min</button>:null}</p>
          <div aria-label={acesas+" de 7 dias com leitura nesta semana"} role="img" className="mt-2 flex items-center gap-2">{Array.from({length:7},(_,i)=><Estrela key={i} acesa={i<acesas} grande={i===acesas-1}/>)}</div>
        </div>
        <CenaFoco pose="lendo"/>
        {livro?<div className={`relative z-10 flex flex-none items-center gap-6 ${visivel}`}>
          {somBloqueado&&som!=="silencio"?<button type="button" aria-label="Ligar o som" onClick={()=>tocarSom(som)} className={redondo+" opacity-50"}><Icone d={SOM_ICONE}/></button>:<label className={`relative ${redondo} has-[:focus-visible]:outline-2`}><Icone d={som==="silencio"?"M4 10v4h4l5 4V6l-5 4zM17 10l4 4m0-4-4 4":SOM_ICONE}/><select aria-label="Som ambiente" value={som} onChange={e=>escolherSom(e.target.value as SomFoco)} className="absolute inset-0 size-full cursor-pointer text-[16px] text-[#272725] opacity-0">{SONS.map(x=><option key={x.id} value={x.id}>{x.id==="silencio"?"silêncio":x.nome.toLowerCase()}</option>)}</select></label>}
          <button type="button" aria-label="Pausar" onClick={pausar} className="grid size-[74px] place-items-center rounded-full bg-[#f7a1b5] text-[#3d1424]"><Icone grande d="M9 6v12M15 6v12"/></button>
          <button type="button" aria-label="Terminar" onClick={finalizar} className={redondo}><Icone d="M5 13l4 4L19 7"/></button>
        </div>:<div className="relative z-10 w-full">{perdido}</div>}
      </>:fase==="pausa"?<>
        <div className="relative z-10 flex-none text-center"><h2 className={`mt-2 ${titulo}`}><i>pausa</i> pro café</h2><p className={`mt-1 text-[13.5px] ${suave}`}>sem pressa, seu lugar está guardado</p></div>
        <CenaFoco pose="cafe"/>
        <p className="relative z-10 flex-none font-revista text-[46px] leading-none tabular-nums opacity-75">{alvo&&ms>alvo?"+":""}{relogio(alvo?Math.abs(alvo-ms):ms)}</p>
        <div className="relative z-10 mt-5 w-full flex-none text-center">{livro?<><button type="button" onClick={continuar} className={cheio}><Icone d="M8 5l11 7-11 7z"/>voltar a ler</button><button type="button" onClick={finalizar} className={texto+" mt-2 font-bold"}>terminar por hoje</button></>:perdido}</div>
      </>:fase==="terminar"?<section role="dialog" aria-label="Terminar a sessão" className="relative z-10 flex min-h-0 w-full flex-1 flex-col items-center">
        <CenaFoco pose="cafe"/>
        <h2 className={`flex-none ${titulo}`}>{curta?"menos de um minuto":<>que leitura <i>gostosa</i></>}</h2>
        {curta?<p className={`mt-2 flex-none text-[14px] ${suave}`}>sessões tão curtas não são guardadas.</p>:<>
          {placar(Math.floor(ms/60000),seguidos(registros))}
          <label className={`mt-2 flex w-full flex-none items-center justify-between gap-3 px-4 py-2 text-[13px] ${cartao}`}>{progresso.unidade==="pagina"?"parei na página":progresso.unidade==="capitulo"?"parei no capítulo":progresso.unidade==="tempo"?"minutos do áudio ouvidos":"por cento lido"}<input type="number" inputMode="numeric" min={progresso.atual} max={progresso.max||undefined} step={1} value={valor} onChange={e=>setValor(e.target.value)} placeholder={String(progresso.atual)} className="w-24 rounded-none border-b border-white/30 bg-transparent text-right font-revista !text-[28px] !outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none placeholder:text-white/40 focus:border-[#f7a1b5]"/></label>
          {invalido?<p role="alert" className="mt-1 flex-none text-[13px]">use um número inteiro a partir de {progresso.atual}{progresso.max?" e até "+progresso.max:""}.</p>:null}
          <button type="button" onClick={salvar} disabled={invalido||!livro} className={cheio+" mt-4"}>guardar</button>
        </>}
        <div className="flex w-full flex-none justify-between"><button type="button" onClick={()=>{setTerminando(false);continuar();}} className={texto}>continuar lendo</button><button type="button" onClick={()=>{if(curta||window.confirm("descartar esta sessão?"))descartar();}} className={texto}>descartar</button></div>
      </section>:<section className="relative z-10 flex min-h-0 w-full flex-1 flex-col items-center" aria-live="polite">
        <CenaFoco pose="cafe"/>
        <h2 className={`flex-none ${titulo}`}>sessão <i>guardada</i></h2>
        {placar(resultado!.minutos,resultado!.dias)}
        <p className={`mt-3 flex flex-none items-center gap-2 text-center text-[12.5px] ${suave}`}><Estrela acesa/>{resultado!.selos.length?"selo novo: "+resultado!.selos.join(", ").toLowerCase():resultado!.estrela?"você acendeu mais uma estrela esta semana":"sua estrela de hoje segue acesa"}</p>
        <Link href={`/livro/${encodeURIComponent(resultado!.id)}`} className={cheio+" mt-4"}>abrir o livro</Link>
        <div className="flex w-full flex-none justify-between"><button type="button" onClick={()=>setResultado(null)} className={texto}>ler mais</button><button type="button" onClick={()=>{setResultado(null);setSessoes(true);}} className={texto}>ver suas sessões</button></div>
      </section>}
    </div>
    {sessoes?<div className="fixed inset-0 z-10 overflow-y-auto bg-creme text-ameixa"><div className="mx-auto max-w-[720px] space-y-8 px-5 pt-[max(8px,env(safe-area-inset-top))] pb-16">
      <header className="flex h-14 items-center justify-between"><h2 className="text-[26px] font-medium tracking-[-.02em]">suas sessões</h2><button type="button" autoFocus onClick={()=>setSessoes(false)} className="min-h-11 text-[15px] font-semibold text-bordo">fechar</button></header>
      <section><p className="text-[44px] leading-none font-medium tracking-[-.04em] text-bordo">{fmt(resumo.semana)}</p><p className="mt-2 text-[15px]">nos últimos 7 dias, {fmt(resumo.total)} ao todo</p>
        <div className="mt-5 flex h-32 items-end gap-2">{resumo.ultimos.map(d=><div key={d.chave} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1 text-[12px]"><span>{d.minutos||""}</span><span className="w-full rounded-[2px] bg-bordo" style={{height:Math.max(2,d.minutos/Math.max(1,...resumo.ultimos.map(x=>x.minutos))*72)}}/><span className="text-cinza">{d.dia}</span></div>)}</div></section>
      <SelosFoco resumo={resumo}/>
      <section><h2 className="mb-2 text-[17px] font-semibold text-ameixa">sessões</h2>
        <ul className="divide-y divide-linha border-y border-linha">{registros.slice(0,100).map((s,i)=><li key={s.em+"-"+i}><Link href={`/livro/${encodeURIComponent(s.id)}`} className="flex items-center gap-3 py-3"><span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{s.titulo}</span><span className="text-[13px] text-cinza">{new Date(s.em).toLocaleDateString("pt-BR",{day:"numeric",month:"long"})}{s.paginas?", "+s.paginas+(s.paginas===1?" página":" páginas"):""}</span></span><span className="flex-none text-[15px] text-bordo">{fmt(s.minutos)}</span></Link></li>)}</ul>
      </section>
    </div></div>:null}
  </div>;
}
export default function FocoPage(){const hidratado=useHidratado();return <AppShell aba="foco" menuCelular={false}>{hidratado?<Suspense fallback={null}><Foco/></Suspense>:null}</AppShell>;}
