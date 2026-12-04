"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaLivro } from "@/components/CapaLivro";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Voltar } from "@/components/Voltar";
import { corDoLivro } from "@/lib/cores";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { CenaFoco, SelosFoco, historicoFoco, resumoFoco } from "@/components/foco/ExperienciaFoco";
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
const botao="inline-flex min-h-11 items-center justify-center rounded-full bg-bordo px-5 text-sm font-semibold text-creme disabled:opacity-40";
const contorno="inline-flex min-h-11 items-center justify-center rounded-full border border-linha px-4 text-sm font-semibold text-ameixa hover:border-bordo";
const ativoBotao="min-h-11 rounded-full border border-[#F6F0E5]/45 px-4 text-sm font-semibold text-[#F6F0E5] hover:bg-white/10";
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
  const [meta,setMeta]=useState(sessao?.meta??25),[personalizado,setPersonalizado]=useState(false),[duracao,setDuracao]=useState("30");
  const [som,setSom]=useState<SomFoco>(sessao?.som??"silencio");
  const [somAberto,setSomAberto]=useState(false);
  const [terminando,setTerminando]=useState(false),[valor,setValor]=useState("");
  const [tela,setTela]=useState<"preparar"|"historico"|"selos">("preparar");
  const [resultado,setResultado]=useState<{minutos:number;titulo:string;paginas?:number;id:string;selos:string[]}|null>(null);
  const [controles,setControles]=useState(true),[,setTique]=useState(0);
  const salvando=useRef(false),avisou=useRef(false);
  const livro=livros.find(l=>l.id===sessao?.livroId)??(!sessao?(lendo.find(l=>l.id===livroId)??lendo[0]):undefined);
  const ms=sessao?decorrido(sessao):0, alvo=(sessao?.meta??meta)*60000, chegou=!!sessao&&alvo>0&&ms>=alvo;
  const registros=historicoFoco(livros), resumo=resumoFoco(registros);
  const progresso=progressoDe(livro), p=Number(valor);
  const invalido=!!valor.trim()&&(!Number.isInteger(p)||p<progresso.atual||p<0||(!!progresso.max&&p>progresso.max));
  const curta=!!sessao&&ms<60000;
  const metaValida=!personalizado||(Number.isInteger(Number(duracao))&&Number(duracao)>=1&&Number(duracao)<=240);
  const {tocar: tocarSom,bloqueado: somBloqueado}=useSomFoco(sessao?.desde?som:"silencio");
  useEffect(()=>{if(!sessao?.desde)return;const t=setInterval(()=>setTique(x=>x+1),1000);return()=>clearInterval(t);},[sessao?.desde]);
  useEffect(()=>{if(!sessao?.desde||!("wakeLock" in navigator))return;let trava:WakeLockSentinel|null=null,ativo=true;const pedir=()=>{if(document.visibilityState==="visible")navigator.wakeLock.request("screen").then(w=>{if(ativo)trava=w;else void w.release();}).catch(()=>{});};pedir();document.addEventListener("visibilitychange",pedir);return()=>{ativo=false;document.removeEventListener("visibilitychange",pedir);void trava?.release();};},[sessao?.desde]);
  useEffect(()=>{if(chegou&&!avisou.current){avisou.current=true;navigator.vibrate?.([120,80,120]);}},[chegou]);
  function mudar(s:Sessao|null){gravar(s);setSessao(s);}
  function iniciar(){if(!livro||!metaValida)return;tocarSom(som);const agora=Date.now();salvando.current=false;avisou.current=false;setControles(true);setSomAberto(false);setResultado(null);mudar({livroId:livro.id,desde:agora,inicio:agora,acumulado:0,meta:personalizado?Number(duracao):meta,paginaInicial:livro.paginaAtual,som});}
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
    mudar(null);setTerminando(false);setValor("");setTela("preparar");
  }
  const cabecalho=<header className="flex items-center justify-between gap-3"><Voltar padrao="/inicio" className="inline-flex min-h-11 items-center text-sm font-semibold text-bordo"/><h1 className="font-revista text-2xl text-bordo">Foco</h1><span className="w-10"/></header>;
  if(sessao||resultado){
    const estado=resultado?"concluido":sessao?.desde?"lendo":"pausado";
    return <div className="fixed inset-0 z-50 overflow-y-auto bg-[#381E25] text-[#F6F0E5]">
      <div className="relative mx-auto flex min-h-dvh max-w-[1050px] flex-col overflow-hidden bg-[#381E25]">
        <CenaFoco estado={estado} imersiva som={sessao?som:"silencio"}/>
        <header className="relative z-10 flex items-center justify-between gap-3 px-5 pt-[max(16px,env(safe-area-inset-top))]"><Link href="/inicio" aria-label="Sair do foco" className="grid size-11 place-items-center rounded-full bg-black/35 text-xl">←</Link><span className="font-revista text-xl">✦ Foco</span><button type="button" aria-label={controles?"Ocultar controles":"Mostrar controles"} onClick={()=>setControles(!controles)} className="grid size-11 place-items-center rounded-full bg-black/35">···</button></header>
        <div className="relative z-10 flex flex-1 flex-col justify-between gap-6 px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-[4dvh] sm:px-10 lg:pt-[7dvh]">
          {resultado?<section className="mx-auto mt-auto w-full max-w-[460px] rounded-[24px] bg-[#F6F0E5] p-5 text-[#38252C] shadow-xl sm:p-7"><p className="text-xs font-semibold tracking-widest text-[#692536]">✦ SESSÃO SALVA</p><h2 className="mt-2 font-revista text-3xl text-[#692536]">Sessão concluída!</h2><div className="my-4 grid grid-cols-2 gap-3 border-y border-[#DCCDC8] py-4"><div><p className="font-revista text-2xl">{fmt(resultado.minutos)}</p><p className="text-xs">Tempo de leitura</p></div><div><p className="text-sm font-semibold">{resultado.titulo}</p>{resultado.paginas!==undefined?<p className="text-xs">+{resultado.paginas} páginas</p>:null}</div></div>{resultado.selos.length?<div className="mb-4 rounded-xl bg-[#E1E5CA] p-3 text-sm text-[#46533E]">✦ {resultado.selos.join(" · ")}<span className="block text-xs">Novos selos conquistados</span></div>:null}<button onClick={()=>{setResultado(null);setTela("historico");}} className="w-full rounded-full bg-[#692536] px-5 py-3 text-sm font-semibold text-[#F6F0E5]">Ver minhas sessões</button><Link href={`/livro/${encodeURIComponent(resultado.id)}`} className="mt-2 flex min-h-11 items-center justify-center rounded-full border border-[#DCCDC8] text-sm font-semibold">Voltar ao livro</Link><button onClick={()=>setResultado(null)} className="mt-2 w-full py-2 text-sm text-[#692536]">Nova sessão</button></section>:<>
            <div className="mx-auto w-full max-w-[440px] text-center">
              <p className="text-xs font-semibold uppercase tracking-[.2em] text-[#F1DFA0]">{sessao?.desde?chegou?"Meta cumprida":"Lendo agora":"Sessão pausada"}</p>
              <p aria-live="off" className="mt-2 font-revista text-[clamp(64px,14vw,112px)] leading-none tabular-nums tracking-tight drop-shadow-md">{alvo&&ms>alvo?"+":""}{relogio(alvo?Math.abs(alvo-ms):ms)}</p>
              <p className="mx-auto mt-3 max-w-full truncate rounded-full bg-black/25 px-4 py-2 text-sm">{livro?.titulo??"Livro indisponível"}{chegou?" · tempo adicional":""}</p>
            </div>
            {controles?<div className="mx-auto mt-6 w-full max-w-[460px] space-y-3">
              {!livro?<button type="button" onClick={()=>{if(window.confirm("Descartar sessão sem livro?"))descartar();}} className={ativoBotao+" w-full"}>Descartar sessão</button>:<>
              <div className="flex items-center justify-center gap-3">{sessao?.meta?<button onClick={maisTempo} className={ativoBotao}>+5 min</button>:null}<button onClick={sessao?.desde?pausar:continuar} className="grid size-[68px] shrink-0 place-items-center rounded-full bg-[#F6F0E5] text-2xl font-bold text-[#692536] shadow-lg" aria-label={sessao?.desde?"Pausar":"Retomar"}>{sessao?.desde?"Ⅱ":"▶"}</button><button onClick={()=>setSomAberto(!somAberto)} aria-expanded={somAberto} aria-label={"Som ambiente: "+(SONS.find(x=>x.id===som)?.nome??"Sem som")} className={ativoBotao+" inline-flex items-center gap-1.5"}><span aria-hidden>{SONS.find(x=>x.id===som)?.icone}</span>{SONS.find(x=>x.id===som)?.nome??"Sem som"}</button></div>
              {somBloqueado&&sessao?.desde&&som!=="silencio"?<button type="button" onClick={()=>tocarSom(som)} className="mx-auto block rounded-full border border-[#F6F0E5]/60 px-4 py-2 text-xs text-[#F6F0E5]">Ativar áudio</button>:null}
              {somAberto?<div role="group" aria-label="Som ambiente" className="flex flex-wrap justify-center gap-1.5">{SONS.map(x=><button key={x.id} type="button" aria-pressed={som===x.id} onClick={()=>{escolherSom(x.id);setSomAberto(false);}} className={`min-h-10 rounded-full border px-3 text-xs font-semibold ${som===x.id?"border-[#F6F0E5] bg-[#F6F0E5] text-[#692536]":"border-[#F6F0E5]/40 text-[#F6F0E5]"}`}><span aria-hidden className="mr-1">{x.icone}</span>{x.nome}</button>)}</div>:null}
              <button onClick={finalizar} className={ativoBotao+" w-full"}>Finalizar sessão</button>
              </>}
            </div>:<button onClick={()=>setControles(true)} className="mx-auto mt-5 text-xs text-[#F6F0E5] underline">Mostrar controles</button>}
          </>}
        </div>
      </div>
      {terminando&&sessao?<div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 sm:items-center"><section role="dialog" aria-modal="true" aria-label="Finalizar sessão" className="w-full max-w-[450px] rounded-t-[24px] bg-creme p-6 pb-[max(24px,env(safe-area-inset-bottom))] text-ameixa sm:rounded-[24px]"><p className="text-xs text-cinza">{relogio(ms)} de leitura</p><h2 className="mt-2 font-revista text-2xl text-bordo">{curta?"Sessão muito curta":"Finalizar leitura"}</h2>{curta?<p className="mt-3 text-sm text-cinza">Sessões com menos de um minuto não entram no histórico. Você pode retomar ou descartar.</p>:<><label className="mt-4 block text-sm font-semibold">{progresso.nome} (opcional)<input type="number" inputMode="numeric" min={progresso.atual} max={progresso.max||undefined} step={1} value={valor} onChange={e=>setValor(e.target.value)} placeholder={String(progresso.atual)} className="mt-2 h-11 w-full rounded-xl border border-linha bg-creme-quente px-3 text-sm"/></label>{invalido?<p role="alert" className="mt-2 text-xs text-bordo">Informe um valor válido, sem voltar o progresso registrado.</p>:null}<button onClick={salvar} disabled={invalido||!livro} className={botao+" mt-4 w-full"}>Salvar sessão</button></>}<button onClick={()=>{setTerminando(false);continuar();}} className={contorno+" mt-2 w-full"}>Continuar lendo</button><button onClick={()=>{if(curta||window.confirm("Descartar esta sessão?"))descartar();}} className="mt-2 w-full py-3 text-sm font-semibold text-bordo">Descartar sessão</button></section></div>:null}
    </div>;
  }
  return <div className="mx-auto w-full max-w-[1020px] px-4 pb-10 pt-3 sm:px-6 lg:px-10 lg:pt-6">
    {cabecalho}
    <nav aria-label="Áreas do foco" className="my-4 flex gap-1 border-b border-linha">{(["preparar","historico","selos"] as const).map((t,i)=><button key={t} onClick={()=>setTela(t)} aria-pressed={tela===t} className={`min-h-11 flex-1 border-b-2 px-2 text-sm ${tela===t?"border-bordo font-semibold text-bordo":"border-transparent text-cinza"}`}>{["Preparar","Minhas sessões","Selos"][i]}</button>)}</nav>
    {tela==="preparar"?<div className="grid rounded-[24px] border border-linha bg-creme-quente lg:grid-cols-2">
      <div className="relative min-h-[215px] overflow-hidden rounded-t-[24px] bg-[#381E25] sm:min-h-[280px] lg:min-h-[480px] lg:rounded-l-[24px] lg:rounded-tr-none"><CenaFoco estado="preparar" som={som}/></div>
      <section className="space-y-5 p-5 sm:p-7"><div><h2 className="font-revista text-3xl text-bordo">Vamos ler?</h2><p className="mt-1 text-sm text-cinza">Escolha o tempo e o ambiente da sessão.</p></div>
        {livro?<div className="flex items-center gap-3 rounded-xl bg-creme p-3"><CapaLivro titulo={livro.titulo} capa={livro.capa} cor={corDoLivro(livro.id)} className="w-12"/><label className="min-w-0 flex-1 text-xs text-cinza">Livro da sessão<select value={livro.id} onChange={e=>setLivroId(e.target.value)} className="mt-1 w-full rounded-md bg-creme px-1 py-2 text-sm font-semibold text-ameixa">{lendo.map(l=><option key={l.id} value={l.id}>{l.titulo}</option>)}</select><span className="block truncate">{livro.autor}</span></label></div>:<div className="rounded-xl border border-linha p-4 text-sm">Nenhuma leitura em andamento. <Link href="/estantes" className="font-semibold text-bordo underline">Escolher um livro</Link></div>}
        <fieldset><legend className="mb-2 font-semibold text-ameixa">Tempo de leitura</legend><div className="flex flex-wrap gap-2">{[15,25,45,60,0].map(m=><button key={m} type="button" aria-pressed={!personalizado&&meta===m} onClick={()=>{setMeta(m);setPersonalizado(false);}} className={`min-h-10 rounded-full border px-3 text-xs font-semibold ${!personalizado&&meta===m?"border-bordo bg-bordo text-creme":"border-linha text-ameixa"}`}>{m?m+" min":"Livre"}</button>)}<button type="button" aria-pressed={personalizado} onClick={()=>setPersonalizado(true)} className={`min-h-10 rounded-full border px-3 text-xs font-semibold ${personalizado?"border-bordo bg-bordo text-creme":"border-linha"}`}>Personalizado</button></div>{personalizado?<label className="mt-3 block text-xs">Minutos (1–240)<input type="number" min="1" max="240" value={duracao} onChange={e=>setDuracao(e.target.value)} className="ml-2 h-10 w-24 rounded-lg border border-linha bg-creme px-2"/></label>:null}</fieldset>
        <fieldset><legend className="mb-2 font-semibold">Som ambiente</legend><div className="grid grid-cols-5 gap-1.5">{SONS.map(s=><button key={s.id} type="button" aria-pressed={som===s.id} onClick={()=>escolherSom(s.id)} className={`flex min-h-[65px] min-w-0 flex-col items-center justify-center gap-1 rounded-lg border px-1 py-2 text-center text-[10px] leading-tight ${som===s.id?"border-bordo bg-rosa-fundo text-bordo":"border-linha text-cinza"}`}><span aria-hidden className="text-xl">{s.icone}</span>{s.nome}</button>)}</div><p className="mt-2 text-[11px] text-cinza">Ambientes sonoros sintetizados, sem música.</p></fieldset>
        <div data-rodape-acao className="sticky bottom-[calc(var(--altura-menu,0px)+12px)] z-10 lg:static"><button type="button" disabled={!livro||!metaValida} onClick={iniciar} className={botao+" w-full shadow-lg lg:shadow-none"}>▶ Iniciar sessão</button></div>
      </section></div>:tela==="selos"?<SelosFoco resumo={resumo}/>:<section className="space-y-5"><h2 className="font-revista text-2xl text-bordo">Seu ritmo de leitura</h2><div className="grid grid-cols-3 gap-2">{[{v:fmt(resumo.hoje),t:"Hoje",c:"bg-diario-suave"},{v:fmt(resumo.semana),t:"Últimos 7 dias",c:"bg-descoberta-suave"},{v:fmt(resumo.total),t:"Tempo total",c:"bg-citacao-suave"}].map(x=><div key={x.t} className={x.c+" min-w-0 rounded-xl p-3"}><p className="font-revista text-xl text-bordo">{x.v}</p><p className="text-xs text-cinza">{x.t}</p></div>)}</div><div className="rounded-xl border border-linha p-4"><h3 className="font-semibold">Últimos 7 dias</h3><div className="mt-4 flex h-28 items-end gap-2">{resumo.ultimos.map(d=><div key={d.chave} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1"><span className="text-[10px] text-cinza">{d.minutos||""}</span><span className="w-full max-w-8 rounded-t bg-bordo" style={{height:Math.max(2,d.minutos/Math.max(1,...resumo.ultimos.map(x=>x.minutos))*65)}}/><span className="text-[10px] text-cinza">{d.dia}</span></div>)}</div></div><p className="text-sm text-cinza">{resumo.dias} dias registrados · maior sequência: {resumo.sequencia} dias · {registros.length} sessões</p><h3 className="font-revista text-xl text-bordo">Histórico</h3>{!registros.length?<p className="text-sm text-cinza">Suas sessões salvas aparecerão aqui.</p>:<ul className="divide-y divide-linha">{registros.slice(0,100).map((s,i)=><li key={s.em+"-"+i} className="flex items-center gap-3 py-3"><Link href={`/livro/${encodeURIComponent(s.id)}`} className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{s.titulo}</p><p className="text-xs text-cinza">{new Date(s.em).toLocaleDateString("pt-BR")}{s.paginas!==undefined?" · "+s.paginas+" páginas":""}</p></Link><span className="shrink-0 text-sm text-bordo">{fmt(s.minutos)}</span></li>)}</ul>}</section>}
  </div>;
}
export default function FocoPage(){const hidratado=useHidratado();return <AppShell aba="foco">{hidratado?<Suspense fallback={null}><Foco/></Suspense>:null}</AppShell>;}
