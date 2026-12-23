"use client";

import { confirmar } from "@/components/ui/Confirmacao";
import { Carregamento } from "@/components/ui/EstadoVisual";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaLivro } from "@/components/CapaLivro";
import { useHidratado } from "@/components/PerfilHidratacao";
import { corDoLivro } from "@/lib/cores";
import { useModoEscuro } from "@/components/Aparencia";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { MascoteCelebracao } from "@/components/MascoteCelebracao";
import festaCss from "@/components/Celebracao.module.css";
import { CenaFoco, CeuFoco } from "@/components/foco/CenaFoco";
import { SelosFoco, historicoFoco, resumoFoco } from "@/components/foco/ExperienciaFoco";
import { useSomFoco, SONS, type SomFoco } from "@/components/foco/useSomFoco";
import { sincronizarProgressoNosClubes } from "@/lib/clubes";
import { sincronizarProgressoNosCoreads } from "@/lib/lerjunto";
import { conferirSino, desligarSino, ligarSino, prepararSinoLeve, tocarSinoLeve } from "@/components/foco/sinoFim";
import { tituloLimpo } from "@/lib/titulo-limpo";

const CHAVE = "bookside-foco";
const CHAVE_AVISO = "bookside-foco-aviso";
const VARS_NOITE = {"--fc-texto":"#fdf0e8","--fc-acento":"#f1dfa0","--fc-suave":"#cdb3ad","--fc-vel":"rgba(255,255,255,.07)","--fc-lin":"rgba(255,255,255,.1)","--fc-lin2":"rgba(255,255,255,.3)","--fc-card":"#7a1d38","--fc-bg":"#681028","--fc-button":"#F1DFA0","--fc-on-button":"#3b0716","--fc-chip":"#8b2c48"};
const VARS_DIA = {"--fc-texto":"#38252c","--fc-acento":"#75132c","--fc-suave":"#7d6a6e","--fc-vel":"rgba(117,19,44,.08)","--fc-lin":"rgba(56,37,44,.14)","--fc-lin2":"rgba(56,37,44,.35)","--fc-card":"#fffaf2","--fc-bg":"#fbf0e3","--fc-button":"#75132C","--fc-on-button":"#F6F0E5","--fc-chip":"#F1DFA0"};
type Sessao = { livroId:string; desde:number|null; acumulado:number; meta:number; paginaInicial?:number; inicio?:number; som?:SomFoco };
const ler = (chave:string):Sessao|null => { try { const s=JSON.parse(localStorage.getItem(chave)??"null"); return s&&typeof s.livroId==="string"&&Number.isFinite(s.acumulado)&&Number.isFinite(s.meta)?{...s,desde:Number.isFinite(s.desde)&&s.desde>0?s.desde:null}:null; } catch {return null;} };
const decorrido=(s:Sessao)=>Math.max(0,s.acumulado+(s.desde?Date.now()-s.desde:0));
// Guarda o instante de início: não depende de intervalos ativos quando o iOS/Android
// suspende a página. Só a pausa manual congela o cronômetro.
const congelar=(s:Sessao):Sessao=>({...s,acumulado:decorrido(s),desde:null});
const gravar=(chave:string,s:Sessao|null)=>{try{if(s)localStorage.setItem(chave,JSON.stringify(s));else localStorage.removeItem(chave);}catch{/* sem armazenamento */}};
const relogio=(ms:number)=>{const t=Math.max(0,Math.floor(ms/1000));const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return (h?h+":"+String(m).padStart(2,"0"):String(m).padStart(2,"0"))+":"+String(s).padStart(2,"0");};
const fmt=(min:number)=>min>=60?Math.floor(min/60)+"h "+(min%60?min%60+"min":""):min+" min";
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
function Foco({conta}:{conta:string}){
  const chave = CHAVE + ":" + encodeURIComponent(conta);
  const params=useSearchParams(), livros=usePerfil(s=>s.livros), editarLivro=usePerfil(s=>s.editarLivro);
  const escuro=useModoEscuro(), dia=!escuro, atualizarPerfil=usePerfil(s=>s.atualizar);
  const lendo=livros.filter(l=>l.status==="lendo");
  const [sessao,setSessao]=useState<Sessao|null>(()=>ler(chave));
  const sessaoAtual=useRef(sessao);
  const [livroId,setLivroId]=useState(()=>sessao?.livroId??params.get("livro")??lendo[0]?.id??"");
  const [meta,setMeta]=useState(sessao?.meta??25);
  const [som,setSom]=useState<SomFoco>(sessao?.som??"silencio");
  const [terminando,setTerminando]=useState(false),[valor,setValor]=useState("");
  const [sessoes,setSessoes]=useState(false),[trocando,setTrocando]=useState(false);
  const [maisRegistros,setMaisRegistros]=useState(false);
  const [resultado,setResultado]=useState<{minutos:number;titulo:string;paginas?:number;id:string;selos:string[];dias:number;estrela:boolean}|null>(null);
  const [controles,setControles]=useState(true),[,setTique]=useState(0);
  const salvando=useRef(false),avisou=useRef(false);
  const [avisar,setAvisar]=useState(()=>{try{return localStorage.getItem(CHAVE_AVISO)!=="nao";}catch{return true;}});
  const trocarAviso=()=>{setAvisar(!avisar);try{localStorage.setItem(CHAVE_AVISO,avisar?"nao":"sim");}catch{}};
  const marcarSino=(segundos:number)=>{if(avisar)ligarSino(segundos);else{desligarSino();prepararSinoLeve();}};
  const livro=livros.find(l=>l.id===sessao?.livroId)??(!sessao?(lendo.find(l=>l.id===livroId)??lendo[0]):undefined);
  const ms=sessao?decorrido(sessao):0, alvo=(sessao?.meta??meta)*60000, chegou=!!sessao&&alvo>0&&ms>=alvo;
  const registros=historicoFoco(livros), resumo=resumoFoco(registros);
  const progresso=progressoDe(livro), p=Number(valor);
  const invalido=!!valor.trim()&&(!Number.isInteger(p)||p<progresso.atual||p<0||(!!progresso.max&&p>progresso.max));
  const curta=!!sessao&&ms<60000;
  // toca lendo e também antes de começar, para dar pra escutar na hora de escolher
  const {tocar: tocarSom,destravar,bloqueado: somBloqueado}=useSomFoco(sessao?.desde||(!sessao&&!resultado&&!sessoes)?som:"silencio");
  useEffect(()=>{
    if(!sessao?.desde)return;
    const t=setInterval(()=>setTique(x=>x+1),1000);
    return()=>clearInterval(t);
  },[sessao?.desde]);
  useEffect(()=>{
    // A volta da tela e mudanças em outra aba atualizam a sessão do mesmo dispositivo.
    const retomar=()=>{const atual=ler(chave);sessaoAtual.current=atual;setSessao(atual);setTique(x=>x+1);};
    const visibilidade=()=>{if(document.visibilityState==="visible")retomar();};
    const outraAba=(e:StorageEvent)=>{if(e.key===chave)retomar();};
    document.addEventListener("visibilitychange",visibilidade);
    window.addEventListener("focus",retomar);
    window.addEventListener("storage",outraAba);
    return()=>{document.removeEventListener("visibilitychange",visibilidade);window.removeEventListener("focus",retomar);window.removeEventListener("storage",outraAba);};
  },[chave]);
  useEffect(()=>{if(chegou&&sessao?.desde&&!avisou.current){avisou.current=true;navigator.vibrate?.([120,80,120]);if(!avisar)tocarSinoLeve();}},[chegou,sessao?.desde,avisar]);
  // o sino já vai marcado desde o "começar"; aqui só se confere se ele continua de pé
  useEffect(()=>{
    if(!sessao?.desde||alvo<=0||!avisar)return;
    const conferir=()=>{const resta=alvo-decorrido(sessao);if(document.visibilityState==="visible"&&resta>0)conferirSino(resta/1000);};
    document.addEventListener("visibilitychange",conferir);
    document.addEventListener("click",conferir);
    return()=>{document.removeEventListener("visibilitychange",conferir);document.removeEventListener("click",conferir);};
  },[sessao,alvo,avisar]);
  // enquanto o relógio corre, a tela não apaga sozinha
  useEffect(()=>{
    if(!sessao?.desde)return;
    let trava:{release():Promise<void>}|null=null,fim=false;
    const manter=()=>{
      if(document.visibilityState!=="visible")return;
      const wl=(navigator as unknown as {wakeLock?:{request(t:"screen"):Promise<{release():Promise<void>}>}}).wakeLock;
      void wl?.request("screen").then(t=>{if(fim)void t.release().catch(()=>{});else trava=t;}).catch(()=>{});
    };
    manter();
    document.addEventListener("visibilitychange",manter);
    return()=>{fim=true;document.removeEventListener("visibilitychange",manter);void trava?.release().catch(()=>{});};
  },[sessao?.desde]);
  function mudar(s:Sessao|null){sessaoAtual.current=s;gravar(chave,s);setSessao(s);}
  function iniciar(){if(!livro)return;if(meta>0)marcarSino(meta*60);else desligarSino();tocarSom(som);const agora=Date.now();salvando.current=false;avisou.current=false;setControles(true);setResultado(null);mudar({livroId:livro.id,desde:agora,inicio:agora,acumulado:0,meta,paginaInicial:livro.paginaAtual,som});}
  function pausar(){const atual=sessaoAtual.current;if(atual?.desde){desligarSino();mudar(congelar(atual));tocarSom("silencio");}}
  function continuar(){const atual=sessaoAtual.current;if(atual&&!atual.desde){const resta=atual.meta*60-atual.acumulado/1000;if(resta>0)marcarSino(resta);tocarSom(som);mudar({...atual,desde:Date.now()});}}
  function maisTempo(){if(sessao&&sessao.meta>0){avisou.current=false;const nova=Math.max(sessao.meta,Math.ceil(ms/60000))+5;if(sessao.desde)marcarSino(nova*60-ms/1000);mudar({...sessao,meta:nova});}}
  function escolherSom(v:SomFoco){if(!sessao||sessao.desde)tocarSom(v);setSom(v);if(sessao)mudar({...sessao,som:v});}
  function finalizar(){pausar();setControles(true);setTerminando(true);}
  function descartar(){desligarSino();mudar(null);setTerminando(false);setValor("");}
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
    editarLivro(livro,atualizacao,{silenciarProgresso:true});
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
  const paginasAgora=resultado?resultado.paginas:valor.trim()&&!invalido&&progresso.unidade==="pagina"&&sessao?.paginaInicial!==undefined?Math.max(0,p-sessao.paginaInicial):undefined;
  const cheio="flex h-12 w-full flex-none items-center justify-center gap-2 rounded-full bg-[var(--fc-button)] text-[14px] font-bold text-[var(--fc-on-button)] disabled:opacity-40";
  const texto="inline-flex min-h-11 items-center justify-center text-[14px] font-medium";
  const redondo="grid size-12 flex-none place-items-center rounded-full border border-[var(--fc-lin)] bg-[var(--fc-card)] text-[color:var(--fc-texto)]";
  const titulo="font-revista !text-[clamp(27px,7vw,40px)] !leading-[1.04] !font-normal !tracking-[-.04em]";
  const suave="text-[color:var(--fc-suave)]";
  const numeros="font-revista font-normal leading-none tracking-[-.045em] tabular-nums";
  const cartao="rounded-[24px] border border-[var(--fc-lin)] bg-[var(--fc-card)]";
  const placar=(min:number,dias:number)=><div className={`flex w-full divide-x divide-[var(--fc-lin)] ${cartao} py-4`}>{[[min,min===1?"minuto":"minutos"],[paginasAgora??"–",paginasAgora===1?"página":"páginas"],[dias,dias===1?"dia seguido":"dias seguidos"]].map(([n,r])=><div key={r} className="flex-1 text-center"><div className={`text-[28px] text-[color:var(--fc-acento)] ${numeros}`}>{n}</div><div className={`mt-1 text-[11px] ${suave}`}>{r}</div></div>)}</div>;
  const visivel=`transition-opacity duration-700 ${visiveis?"":"pointer-events-none opacity-0 focus-within:opacity-100"}`;
  const perdido=<button type="button" onClick={async()=>{if(await confirmar("descartar a sessão?", { sim: "descartar", perigo: true }))descartar();}} className={cheio}>descartar a sessão</button>;
  return <div style={(dia?VARS_DIA:VARS_NOITE) as React.CSSProperties} className="fixed inset-0 z-50 overflow-x-hidden overflow-y-auto font-sans text-[color:var(--fc-texto)]" onPointerDown={()=>{if(correndo&&!controles)setTimeout(()=>setControles(true),0);}}>
    <CeuFoco dia={dia}/>
    <div data-topo-proprio className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-5 pt-[max(8px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))] lg:grid lg:max-w-[1120px] lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:px-10 lg:py-8">
      <header className={`relative z-10 flex h-12 w-full flex-none items-center justify-between gap-2 lg:col-span-2 lg:mb-5 ${visivel}`}>
        <Link href="/inicio" onClick={pausar} aria-label="Sair do foco" className="grid size-10 flex-none place-items-center rounded-full border border-[var(--fc-lin)] bg-[var(--fc-card)]"><Icone d="M15 18l-6-6 6-6"/></Link>
        <h1 className="flex flex-1 items-center gap-2 font-revista text-[23px] italic tracking-tight text-[var(--fc-acento)]">modo foco <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="currentColor"><polygon points="12,.5 14.73,6.32 20.99,4.83 18.14,10.6 23.21,14.56 16.93,15.93 16.99,22.36 12,18.3 7.01,22.36 7.07,15.93 .79,14.56 5.86,10.6 3.01,4.83 9.27,6.32"/></svg></h1>
        <button type="button" aria-label={dia?"Cena de noite":"Cena de dia"} onClick={()=>atualizarPerfil({aparencia:dia?"escuro":"claro"})} className="grid size-10 flex-none place-items-center rounded-full border border-[var(--fc-lin)] bg-[var(--fc-card)]"><Icone d={dia?"M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z":"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"}/></button>
        {fase==="preparar"?<button type="button" onClick={()=>setSessoes(true)} aria-label="Ver histórico e selos de foco" title="Histórico e selos" className="grid size-10 flex-none place-items-center rounded-full border border-[var(--fc-lin)] bg-[var(--fc-card)]"><Icone d="M4 19h16M7 15v-4M12 15V5M17 15V8"/></button>:null}
      </header>
      <div className="relative flex min-w-0 flex-none flex-col lg:justify-center">
        <div className="relative z-10 pt-3 lg:pt-0">
          {fase==="preparar"?<h2 className={titulo}>{livro?<>um tempo <em className="font-normal text-[var(--fc-acento)]">pra ler.</em></>:"escolha sua leitura"}</h2>
          :fase==="lendo"?<p className={`truncate font-revista text-[20px] ${suave}`}>{tituloLimpo(livro?.titulo ?? "")}</p>
          :fase==="pausa"?<h2 className={titulo}>uma pequena <em className="text-[var(--fc-acento)]">pausa.</em></h2>
          :fase==="terminar"?<h2 className={titulo}>{curta?"menos de um minuto":<>mais um capítulo <em className="text-[var(--fc-acento)]">do dia.</em></>}</h2>
          :<h2 className={titulo}>tempo bem <em className="text-[var(--fc-acento)]">guardado.</em></h2>}
        </div>
        <div className={`relative -mx-2 flex flex-1 items-center justify-center overflow-hidden lg:mx-0 lg:[&>div]:!h-[min(66dvh,620px)] ${fase==="lendo"||fase==="pausa"?"[&>div]:!h-[clamp(280px,calc(100dvh-340px),540px)]":"[&>div]:!h-[clamp(200px,calc(100dvh-562px),380px)]"}`}>
          <CenaFoco dia={dia} pose={fase==="fim"?"apagado":fase==="pausa"?"cafe":fase==="lendo"||fase==="terminar"?"lendo":"inicio"}/>
        </div>
      </div>
      <div role={fase==="terminar"?"dialog":undefined} aria-label={fase==="terminar"?"Terminar a sessão":undefined} aria-live={fase==="fim"?"polite":undefined} className="relative z-10 flex min-w-0 flex-1 flex-col items-center justify-end lg:w-full lg:max-w-[460px] lg:justify-center lg:self-center">
        {fase==="preparar"?<>
        {livro?<div className={`relative z-10 flex w-full flex-none flex-col items-center p-3.5 sm:p-5 ${cartao}`}>
          <div className="flex w-full items-center gap-3">
            {trocando?<div role="radiogroup" aria-label="Livro da sessão" className="flex min-w-0 flex-1 gap-2.5 overflow-x-auto p-0.5">{lendo.map(l=><button key={l.id} type="button" role="radio" aria-checked={l.id===livro.id} aria-label={tituloLimpo(l.titulo)} onClick={()=>{setLivroId(l.id);setTrocando(false);}} className={`flex-none rounded-[4px] p-0.5 ${l.id===livro.id?"ring-2 ring-[#f1dfa0]":"opacity-60"}`}><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-10"/></button>)}</div>:<>
              <CapaLivro key={livro.id} titulo={tituloLimpo(livro.titulo)} capa={livro.capa} cor={corDoLivro(livro.id)} carregarLogo className="w-11 [&>span:last-child]:!text-[6px]"/>
              <div className="min-w-0 flex-1"><div className="mb-0.5 text-[10px] font-bold lowercase tracking-wide text-[var(--fc-acento)]">lendo agora</div><div className="truncate font-revista text-[18px] leading-tight">{tituloLimpo(livro.titulo)}</div><div className={`truncate text-[12px] ${suave}`}>{progresso.unidade==="pagina"&&progresso.atual?"você parou na página "+progresso.atual:livro.autor}</div></div>
              {lendo.length>1?<button type="button" onClick={()=>setTrocando(true)} className="min-h-10 flex-none rounded-full bg-[var(--fc-vel)] px-3 text-[12px] font-semibold text-[var(--fc-acento)]">trocar</button>:null}
            </>}
          </div>
          <div className="mt-3 w-full border-t border-[var(--fc-lin)] pt-3">
            <p className="mb-2 text-[12px] font-semibold">quanto tempo vamos ler?</p>
            <div role="radiogroup" aria-label="Tempo da sessão" className="grid grid-cols-4 gap-1.5">{[15,25,45,0].map(m=><button key={m} type="button" role="radio" aria-checked={meta===m} aria-label={m?m+" minutos":"sem limite"} onClick={()=>setMeta(m)} className={`flex h-[57px] min-w-0 flex-col items-center justify-center rounded-[13px] border transition-colors ${meta===m?"border-transparent bg-[var(--fc-chip)] text-[var(--fc-texto)]":"border-[var(--fc-lin)] text-[var(--fc-suave)]"}`}><span className={`text-[26px] ${numeros}`}>{m||"∞"}</span><span className="mt-0.5 text-[10px] font-semibold">{m?"min":"livre"}</span></button>)}</div>
          </div>
          <label className="relative mt-3 flex min-h-11 w-full items-center gap-2.5 rounded-[13px] bg-[var(--fc-vel)] px-3 text-[12px] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--fc-acento)]"><Icone d={SOM_ICONE}/><span className="flex-1 font-semibold">som ambiente</span><span className={suave}>{som==="silencio"?"silêncio":SONS.find(x=>x.id===som)?.nome.toLowerCase()}</span><span aria-hidden>⌄</span><select aria-label="Som ambiente" value={som} onClick={destravar} onChange={e=>escolherSom(e.target.value as SomFoco)} className="absolute inset-0 size-full cursor-pointer text-[16px] text-[#272725] opacity-0">{SONS.map(x=><option key={x.id} value={x.id}>{x.id==="silencio"?"silêncio":x.nome.toLowerCase()}</option>)}</select></label>
          {meta>0?<button type="button" role="switch" aria-checked={avisar} onClick={trocarAviso} className="mt-2 flex min-h-11 w-full items-center gap-2.5 rounded-[13px] bg-[var(--fc-vel)] px-3 text-left text-[12px]">
            <span className="flex-1 py-1"><span className="block font-semibold">avisar com som no fim</span><span className={`block text-[11px] leading-tight ${suave}`}>{avisar?"pausa a música de outros apps":"só é certo com o foco aberto"}</span></span>
            <span aria-hidden className={`flex h-6 w-10 flex-none items-center rounded-full p-0.5 transition-colors ${avisar?"justify-end bg-[var(--fc-button)]":"justify-start bg-[var(--fc-lin2)]"}`}><span className="size-5 rounded-full bg-[var(--fc-card)]"/></span>
          </button>:null}
          <button type="button" onClick={iniciar} className={cheio+" mt-3"}>começar a ler</button>
        </div>:<div className={`relative z-10 w-full flex-none p-5 text-center ${cartao}`}><p className={`mb-4 text-[14px] ${suave}`}>marque um livro como lendo na estante e volte aqui.</p><Link href="/estantes" className={cheio}>escolher um livro</Link></div>}

        </>:fase==="lendo"?<>
        <div className="relative z-10 mb-5 flex flex-none flex-col items-center">
          <p aria-live="off" className={`text-[clamp(64px,21vw,104px)] text-[var(--fc-acento)] ${numeros}`}>{alvo&&ms>alvo?"+":""}{relogio(alvo?Math.abs(alvo-ms):ms)}</p>
          <p className={`mt-1 flex items-center gap-3 text-[13px] ${suave}`} aria-live="polite">{!livro?"esse livro não está mais na estante":chegou?"tempo cumprido, pode continuar":sessao?.meta?"de "+sessao.meta+" minutos":"sem limite"}{livro&&sessao?.meta?<button type="button" onClick={maisTempo} className={`min-h-8 font-semibold text-[color:var(--fc-acento)] ${visivel}`}>+5 min</button>:null}</p>
          {alvo>0?<div role="progressbar" aria-label="Tempo da sessão" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100,Math.round(ms/alvo*100))} className="mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-[var(--fc-vel)]"><div className="h-full rounded-full bg-[var(--fc-acento)]" style={{width:Math.min(100,ms/alvo*100)+"%"}}/></div>:null}
        </div>
        {livro?<div className={`relative z-10 flex flex-none items-center gap-6 ${visivel}`}>
          {somBloqueado&&som!=="silencio"?<button type="button" aria-label="Ligar o som" onClick={()=>tocarSom(som)} className={redondo+" opacity-50"}><Icone d={SOM_ICONE}/></button>:<label className={`relative ${redondo} has-[:focus-visible]:bg-[var(--fc-vel)]`}><Icone d={som==="silencio"?"M4 10v4h4l5 4V6l-5 4zM17 10l4 4m0-4-4 4":SOM_ICONE}/><select aria-label="Som ambiente" value={som} onClick={destravar} onChange={e=>escolherSom(e.target.value as SomFoco)} className="absolute inset-0 size-full cursor-pointer text-[16px] text-[#272725] opacity-0">{SONS.map(x=><option key={x.id} value={x.id}>{x.id==="silencio"?"silêncio":x.nome.toLowerCase()}</option>)}</select></label>}
          <button type="button" aria-label="Pausar" onClick={pausar} className="grid size-[68px] place-items-center rounded-full bg-[var(--fc-button)] text-[var(--fc-on-button)]"><Icone grande d="M9 6v12M15 6v12"/></button>
          <button type="button" aria-label="Terminar" onClick={finalizar} className={redondo}><Icone d="M5 13l4 4L19 7"/></button>
        </div>:<div className="relative z-10 w-full">{perdido}</div>}
        </>:fase==="pausa"?<>
        <p className={`relative z-10 flex-none text-[72px] text-[var(--fc-acento)] ${numeros}`}>{alvo&&ms>alvo?"+":""}{relogio(alvo?Math.abs(alvo-ms):ms)}</p>
        <div className="relative z-10 mt-5 w-full flex-none text-center">{livro?<><button type="button" onClick={continuar} className={cheio}>voltar a ler</button><button type="button" onClick={finalizar} className={texto+" mt-2 font-bold"}>terminar por hoje</button></>:perdido}</div>
        </>:fase==="terminar"?<>

        {curta?<p className={`mt-2 flex-none text-[14px] ${suave}`}>sessões tão curtas não são guardadas.</p>:<>
          {placar(Math.floor(ms/60000),seguidos(registros))}
          <label className={`mt-3 flex w-full flex-none items-center justify-between gap-3 px-4 py-2 text-[13px] ${cartao}`}>{progresso.unidade==="pagina"?"parei na página":progresso.unidade==="capitulo"?"parei no capítulo":progresso.unidade==="tempo"?"minutos do áudio ouvidos":"por cento lido"}<input type="number" inputMode="numeric" min={progresso.atual} max={progresso.max||undefined} step={1} value={valor} onChange={e=>setValor(e.target.value)} placeholder={String(progresso.atual)} className="w-24 rounded-lg border border-[color:var(--fc-lin2)] bg-[var(--fc-vel)] px-2 py-1 text-right font-revista !text-[24px] !font-normal text-[color:var(--fc-acento)] !outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none placeholder:text-[color:var(--fc-suave)] focus:border-[color:var(--fc-acento)]"/></label>
          {invalido?<p role="alert" className="mt-1 flex-none text-[13px]">use um número inteiro a partir de {progresso.atual}{progresso.max?" e até "+progresso.max:""}.</p>:null}
          <button type="button" onClick={salvar} disabled={invalido||!livro} className={cheio+" mt-3"}>guardar</button>
        </>}
        <div className="flex w-full flex-none justify-between"><button type="button" onClick={()=>{setTerminando(false);continuar();}} className={texto}>continuar lendo</button><button type="button" onClick={async()=>{if(curta||await confirmar("descartar esta sessão?", { sim: "descartar", perigo: true }))descartar();}} className={texto}>descartar</button></div>
        </>:<>

        <section className={`${festaCss.focoResultado} celebra-cartao`}>
          <div className="flex items-center gap-2"><MascoteCelebracao momento="focoFim" compacto /><div className="min-w-0 flex-1"><h3 className={`${festaCss.titulo} !text-xl`}>sessão concluída!</h3><p className={`${festaCss.detalhe} truncate`}>{resultado!.titulo}</p></div></div>
          <div className={festaCss.focoStats}>
            <div><strong>{resultado!.minutos}</strong><small>{resultado!.minutos === 1 ? "minuto" : "minutos"}</small></div>
            <div><strong>{resultado!.paginas ?? "–"}</strong><small>{resultado!.paginas === 1 ? "página" : "páginas"}</small></div>
            <div><strong>{resultado!.dias}</strong><small>{resultado!.dias === 1 ? "dia seguido" : "dias seguidos"}</small></div>
          </div>
          <p className={festaCss.detalhe}>{resultado!.selos.length ? "selo novo: "+resultado!.selos.join(", ").toLowerCase() : resultado!.estrela ? "você acendeu mais uma estrela esta semana" : "sua estrela de hoje segue acesa"}</p>
          <div className={festaCss.acoes}>
            <Link href={`/livro/${encodeURIComponent(resultado!.id)}`} className={festaCss.primario}>voltar ao livro</Link>
            <button type="button" onClick={()=>{setResultado(null);setSessoes(true);}} className={festaCss.secundario}>ver minhas sessões</button>
            <button type="button" onClick={()=>setResultado(null)} className={festaCss.terciario}>ler mais</button>
          </div>
        </section>
        </>}
      </div>
    </div>
    {sessoes?<div role="dialog" aria-label="Suas sessões" className="fixed inset-0 z-20 overflow-y-auto bg-[var(--fc-bg)] text-[var(--fc-texto)]">
      <div data-topo-proprio className="mx-auto max-w-[940px] px-5 pt-[max(8px,env(safe-area-inset-top))] pb-[max(32px,env(safe-area-inset-bottom))] lg:px-10 lg:pt-8">
        <header className="mb-4 flex min-h-12 items-center justify-between gap-3">
          <button type="button" autoFocus aria-label="Voltar ao foco" onClick={()=>setSessoes(false)} className="grid size-10 flex-none place-items-center rounded-full border border-[var(--fc-lin)] bg-[var(--fc-card)]"><Icone d="M15 18l-6-6 6-6"/></button>
          <h2 className="flex-1 font-revista text-[26px] italic text-[var(--fc-acento)]">meu tempo de leitura</h2>
        </header>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-5">
          <div className="space-y-3">
            <section className={`${cartao} p-5`}>
              <div className="flex items-start justify-between gap-3">
                <div><h3 className="font-revista text-[22px] leading-tight">últimos 7 dias</h3><p className={`mt-2 text-[42px] text-[var(--fc-acento)] ${numeros}`}>{fmt(resumo.semana).trim()}</p></div>
                <svg aria-hidden viewBox="0 0 24 24" className="size-10 shrink-0 text-[var(--fc-acento)]" fill="currentColor"><polygon points="12,.5 14.73,6.32 20.99,4.83 18.14,10.6 23.21,14.56 16.93,15.93 16.99,22.36 12,18.3 7.01,22.36 7.07,15.93 .79,14.56 5.86,10.6 3.01,4.83 9.27,6.32"/></svg>
              </div>
              <div className="mt-5 grid grid-cols-7 gap-1.5 sm:gap-3">{resumo.ultimos.map((d,i)=><div key={d.chave} title={d.dia+": "+d.minutos+" min"} className="flex min-w-0 flex-col items-center gap-1.5 text-[11px]">
                <div className="flex h-[104px] w-full flex-col items-center justify-end gap-1"><span className="font-semibold tabular-nums">{d.minutos||"–"}</span><div className="flex h-[78px] w-full max-w-10 items-end overflow-hidden rounded-[10px] bg-[var(--fc-vel)]"><div className={`w-full rounded-[10px] ${i===6?"bg-[var(--fc-acento)]":dia?"bg-[#ECAABB]":"bg-[#946479]"}`} style={{height:d.minutos?Math.max(5,d.minutos/Math.max(1,...resumo.ultimos.map(x=>x.minutos))*100)+"%":"0%"}}/></div></div>
                <span className={i===6?"font-bold text-[var(--fc-acento)]":suave}>{i===6?"hoje":d.dia}</span>
              </div>)}</div>
            </section>
            <div className="grid grid-cols-2 gap-3">
              <div className={`rounded-[20px] p-4 ${dia?"bg-[#F1DFA0] text-[#75132C]":"bg-[#453729] text-[#F1DFA0]"}`}><p className={`text-[30px] ${numeros}`}>{fmt(resumo.total).trim()}</p><p className="mt-2 text-[12px] font-medium">tempo total</p></div>
              <div className={`rounded-[20px] p-4 ${dia?"bg-[#D5DD76] text-[#383C20]":"bg-[#3B422C] text-[#D5DD76]"}`}><p className={`text-[30px] ${numeros}`}>{resumo.dias}</p><p className="mt-2 text-[12px] font-medium">{resumo.dias===1?"dia de leitura":"dias de leitura"}</p></div>
            </div>
          </div>
          <section className={`min-w-0 p-4 sm:p-5 lg:col-start-2 lg:row-start-1 lg:row-span-2 ${cartao}`}><SelosFoco resumo={resumo}/></section>
          <section className={`${cartao} p-4 sm:p-5 lg:col-start-1`}><h3 className="mb-3 font-revista text-[23px]">sessões de leitura</h3>
            {registros.length?<ul className="divide-y divide-[var(--fc-lin)]">{registros.slice(0,maisRegistros?100:6).map((s,i)=>{const l=livros.find(l=>l.id===s.id);return <li key={s.em+"-"+i}><Link href={`/livro/${encodeURIComponent(s.id)}`} className="flex min-h-[66px] items-center gap-3 py-2.5"><CapaLivro titulo={s.titulo} capa={l?.capa} cor={corDoLivro(s.id)} className="w-8 shrink-0"/><span className="min-w-0 flex-1"><span className="block truncate font-revista text-[16px] leading-tight">{s.titulo}</span><span className={`mt-1 block text-[11px] ${suave}`}>{new Date(s.em).toLocaleDateString("pt-BR",{day:"numeric",month:"short"})}{s.paginas?", "+s.paginas+(s.paginas===1?" página":" páginas"):""}</span></span><span className="flex-none rounded-full bg-[var(--fc-vel)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--fc-acento)]">{fmt(s.minutos).trim()}</span></Link></li>})}</ul>:<p className={`py-5 text-[13px] ${suave}`}>suas sessões vão aparecer aqui depois da primeira leitura.</p>}
            {registros.length>6?<button type="button" className="mt-2 min-h-11 w-full rounded-full border border-[var(--fc-lin)] text-[13px] font-semibold text-[var(--fc-acento)]" onClick={()=>setMaisRegistros(v=>!v)}>{maisRegistros?"mostrar menos":"ver mais sessões"}</button>:null}
          </section>
        </div>
      </div>
    </div>:null}
  </div>;
}
export default function FocoPage(){const hidratado=useHidratado(), conta=usePerfil(s=>s.email)||"visitante";return <AppShell aba="foco" menuCelular={false}>{hidratado?<Suspense fallback={<Carregamento className="min-h-[60vh]" texto="abrindo o foco…"/>}><Foco key={conta} conta={conta}/></Suspense>:<Carregamento className="min-h-[60vh]" texto="abrindo o foco…"/>}</AppShell>;}
