"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {CapaLivro} from "@/components/CapaLivro";
import {useHidratado} from "@/components/PerfilHidratacao";
import {chaveTitulo,lembrarLivros,livrosDoGoogle} from "@/lib/catalogo";
import {ehEdicaoPt,naoLiterario} from "@/lib/descoberta-qualidade";
import {usePerfil} from "@/lib/perfil-store";
import {supabase} from "@/lib/supabase";
import {corDoLivro} from "@/lib/cores";
import {vitrineDaCuradoria} from "@/lib/curadoria-visual";
import type {LivroBiblioteca as Livro} from "@/lib/biblioteca-reserva";
import type {LivroDescoberto} from "@/lib/descoberta-servidor";
import styles from "./biblioteca.module.css";

type Pose="lendo"|"ouvindo"|"buscando";
type Mensagem={papel:"leitor"|"livreiro";texto:string};
const aberturas=["O que você gostaria de ler hoje? Pode me contar sobre um livro que amou ou sobre o tipo de história que está buscando.","Tem alguma história que não sai da sua cabeça? Podemos partir dela para encontrar sua próxima leitura.","Por onde começamos? Um autor, uma atmosfera, uma história que você gostaria de encontrar."];
const sugestoes=["Quero sair da ressaca literária","Quero algo parecido com um livro que li","Me surpreenda"];
export function BibliotecaDoGato(){
 const hidratado=useHidratado(),livros=usePerfil(s=>s.livros),editar=usePerfil(s=>s.editarLivro);
 const [pose,setPose]=useState<Pose>("ouvindo"),[desktop,setDesktop]=useState(false),[antiga,setAntiga]=useState(false),[aberta,setAberta]=useState(true);
 const [mensagens,setMensagens]=useState<Mensagem[]>([{papel:"livreiro",texto:aberturas[0]}]),[opcoes,setOpcoes]=useState<string[]>(sugestoes),[entrada,setEntrada]=useState("");
 const [vitrine,setVitrine]=useState<Livro[]>([]),[lista,setLista]=useState<Livro[]>([]),[selecionado,setSelecionado]=useState<Livro|null>(null),[rejeitados,setRejeitados]=useState<string[]>([]),[buscando,setBuscando]=useState(false),[erro,setErro]=useState("");
 const pedido=useRef<AbortController|null>(null),rolagem=useRef<HTMLDivElement>(null),campo=useRef<HTMLInputElement>(null);
 useEffect(()=>{const media=window.matchMedia("(min-width: 1024px)");const mudar=()=>{setDesktop(media.matches);setAntiga(false)};mudar();media.addEventListener("change",mudar);setMensagens([{papel:"livreiro",texto:aberturas[Math.floor(Math.random()*aberturas.length)]}]);return()=>{media.removeEventListener("change",mudar);pedido.current?.abort()}},[]);
 useEffect(()=>{const prefixo=desktop?"desktop-":"mobile-";for(const p of ["lendo","ouvindo","buscando"]){const img=new Image();img.src="/biblioteca/"+prefixo+p+".png"}},[desktop]);
 useEffect(()=>{if(hidratado)setVitrine(vitrineDaCuradoria(new Set(usePerfil.getState().livros.map(l=>chaveTitulo(l.titulo)))).map(l=>({...l,origem:"editorial" as const})))},[hidratado]);
 useEffect(()=>{const el=rolagem.current;if(el)el.scrollTop=el.scrollHeight},[mensagens,buscando,selecionado,aberta]);
 const tenho=(l:Livro)=>livros.some(x=>x.id===l.id||chaveTitulo(x.titulo)===chaveTitulo(l.titulo));
 // Slots medidos na arte: apenas as duas prateleiras superiores, longe do mascote.
 const slots=antiga?(desktop?[[40.15,33.7],[47.6,33.7],[55.05,33.7],[62.5,33.7],[69.95,33.7],[77.4,33.7]]:[[44.3,34.1],[65,34.1],[85.7,34.1],[65,48],[85.7,48]]):desktop?[[40.5,40.5],[56.2,40.5],[71.7,40.5],[87,40.5],[56.2,57.5],[71.7,57.5],[87,57.5]]:[[48.5,35.2],[68.5,35.2],[88,35.2],[68.5,47.2],[88,47.2]];
 const exibidos=(lista.length?lista:vitrine).filter(l=>!tenho(l)&&!rejeitados.includes(chaveTitulo(l.titulo))).slice(0,slots.length);
 const src="/biblioteca/"+(antiga?(desktop?"desktop-":"")+pose+".webp":(desktop?"desktop-":"mobile-")+pose+".png");
 function reset(){pedido.current?.abort();setMensagens([{papel:"livreiro",texto:aberturas[Math.floor(Math.random()*aberturas.length)]}]);setOpcoes(sugestoes);setEntrada("");setLista([]);setSelecionado(null);setRejeitados([]);setErro("");setBuscando(false);setPose("ouvindo");setAberta(true)}
 function alternar(){setAberta(v=>!v);if(!buscando)setPose(aberta?"lendo":"ouvindo")}
 function abrir(l:Livro){if(buscando)return;lembrarLivros([l]);setSelecionado(l);setAberta(true);setPose("ouvindo")}
 function guardar(l:Livro){if(!tenho(l))editar(l,{status:"quero",paginas:l.paginas,sinopse:l.sinopse,categorias:l.categorias});setSelecionado(null)}
 function outra(){if(!selecionado)return;const k=chaveTitulo(selecionado.titulo);setRejeitados(xs=>[...xs,k]);setSelecionado(lista.find(l=>chaveTitulo(l.titulo)!==k&&!rejeitados.includes(chaveTitulo(l.titulo))&&!tenho(l))??null)}
 async function enviar(valor:string){
 const frase=valor.trim().slice(0,500);if(!frase||buscando)return;
 pedido.current?.abort();const ctrl=new AbortController();pedido.current=ctrl;
 const historico:Mensagem[]=[...mensagens,{papel:"leitor",texto:frase}];
 setMensagens(historico);setEntrada("");setOpcoes([]);setSelecionado(null);setErro("");setBuscando(true);setPose("buscando");
 try{
 const session=await supabase?.auth.getSession().catch(()=>null);const token=session?.data.session?.access_token;
 if(!token)throw Error("Entre na sua conta para conversar com o livreiro.");
 const r=await fetch("/api/biblioteca",{method:"POST",signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(65000)]),headers:{"content-type":"application/json",authorization:"Bearer "+token},body:JSON.stringify({mensagens:historico,excluir:[...livros.map(l=>l.titulo),...rejeitados].slice(0,80)})});
 if(!r.ok)throw Error(r.status===429?"Você atingiu o limite temporário de conversas.":"Não consegui consultar a biblioteca agora.");
 const d=await r.json() as {acao?:string;fala?:string;opcoes?:string[];livros?:(LivroDescoberto & {motivo?:string;fonte?:{titulo:string;url:string}})[]};
 if(ctrl.signal.aborted)return;
 if(d.acao==="perguntar"){setMensagens([...historico,{papel:"livreiro",texto:d.fala||"Pode me contar um pouco mais?"}]);setOpcoes(d.opcoes??[]);return}
 const vistos=new Set([...livros.map(l=>chaveTitulo(l.titulo)),...rejeitados]);
 const unicos:Livro[]=[];
 for(const l of d.livros??[]){const k=chaveTitulo(l.titulo);if(!k||vistos.has(k)||!ehEdicaoPt(l)||naoLiterario(l)||!l.capa)continue;vistos.add(k);unicos.push({...l,cor:corDoLivro(l.id),origem:"web"})}
 if(!unicos.length){
 const candidatos=await livrosDoGoogle(frase,"pt",AbortSignal.any([ctrl.signal,AbortSignal.timeout(6000)])).catch(()=>[]);
 for(const l of candidatos){const k=chaveTitulo(l.titulo);if(!k||vistos.has(k)||!ehEdicaoPt(l)||naoLiterario(l)||!l.capa)continue;vistos.add(k);unicos.push({...l,origem:"catalogo"});if(unicos.length===6)break}
 }
 if(ctrl.signal.aborted)return;
 lembrarLivros(unicos);setLista(unicos);setSelecionado(unicos[0]??null);
 setMensagens([...historico,{papel:"livreiro",texto:unicos.length?(unicos[0].origem==="web"?"Encontrei algumas leituras para você. Veja a primeira indicação.":"Separei opções do catálogo; a compatibilidade com seu pedido ainda não foi confirmada."):"Não encontrei uma indicação que pudesse confirmar. Quer tentar com outro título ou descrever a história de outro jeito?"}]);
 }catch(e){if(!ctrl.signal.aborted)setErro(e instanceof Error?e.message:"Não consegui consultar a biblioteca agora.")}
 finally{if(!ctrl.signal.aborted){setBuscando(false);setPose("ouvindo")}}
 }
 return <div className={styles.pagina} data-aberta={aberta?"sim":"nao"}>
 <div className={styles.cenario} data-desktop={desktop?"sim":"nao"} data-antiga={antiga?"sim":"nao"} data-pose={pose}>
 <img src={src} alt="Biblioteca ilustrada do The Bookside" className={styles.arte} onError={()=>setAntiga(true)}/>
  {exibidos.map((l,i)=><button key={l.id} type="button" className={styles.livro} style={{left:slots[i][0]+"%",top:slots[i][1]+"%"}} disabled={buscando} onClick={()=>abrir(l)} aria-label={"Ver "+l.titulo}><CapaLivro titulo={l.titulo} capa={l.capa} cor={l.cor} className="w-full"/></button>)}
 <button type="button" onClick={alternar} className={styles.gato} aria-label={aberta?"Fechar conversa":"Conversar com o livreiro"} aria-expanded={aberta}>{!aberta?<span>Conversar com o livreiro</span>:null}</button>
 </div>
 <div className={styles.controles}><Link href="/descobrir" aria-label="Voltar a Descobrir">‹</Link><button type="button" onClick={reset} aria-label="Recomeçar conversa">↻</button></div>
 {aberta?<section className={styles.chat} aria-label="Conversa com o livreiro">
 <header className={styles.cabecalho}><h1>O livreiro</h1><button type="button" onClick={alternar} aria-label="Recolher conversa">×</button></header>
 <div ref={rolagem} className={styles.mensagens} role="log" aria-live="polite">
 {mensagens.map((m,i)=><p key={i} className={m.papel==="leitor"?styles.leitor:styles.livreiro}>{m.texto}</p>)}
 {buscando?<p className={styles.estado}>Consultando as prateleiras…</p>:null}
 {erro?<p role="alert" className={styles.estado}>{erro} Tente enviar novamente.</p>:null}
 {selecionado?<article className={styles.recomendacao}><div className={styles.ficha}><CapaLivro titulo={selecionado.titulo} capa={selecionado.capa} cor={selecionado.cor} className="w-[70px]"/><div><h2>{selecionado.titulo}</h2><p>{selecionado.autor}</p>{selecionado.motivo?<p>{selecionado.motivo}</p>:null}{selecionado.origem==="catalogo"?<p>Opção do catálogo, sem compatibilidade confirmada.</p>:null}</div></div>{selecionado.sinopse?<p className="line-clamp-3">{selecionado.sinopse.replace(/<[^>]*>/g," ")}</p>:null}{selecionado.fonte?<a href={selecionado.fonte.url} target="_blank" rel="noopener noreferrer">Fonte da indicação ↗</a>:null}<button type="button" className={styles.primario} disabled={tenho(selecionado)} onClick={()=>guardar(selecionado)}>Adicionar à estante</button><div className={styles.acoes}><button type="button" onClick={outra}>Outra indicação</button><Link href={"/livro/"+encodeURIComponent(selecionado.id)}>Ver livro ↗</Link></div></article>:null}
 {!buscando&&!selecionado&&opcoes.length?<div className={styles.opcoes}>{opcoes.map(o=><button key={o} type="button" onClick={()=>void enviar(o)}>{o}<span aria-hidden>›</span></button>)}</div>:null}
 </div>
 <form className={styles.formulario} onSubmit={e=>{e.preventDefault();void enviar(entrada)}}><input ref={campo} value={entrada} onChange={e=>setEntrada(e.target.value)} maxLength={500} placeholder="Escreva ao livreiro…" aria-label="Sua mensagem" disabled={buscando}/><button type="submit" disabled={buscando||!entrada.trim()} aria-label="Enviar mensagem">↑</button></form>
 </section>:null}
 </div>
}
