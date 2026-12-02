"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {CapaLivro} from "@/components/CapaLivro";
import {useHidratado} from "@/components/PerfilHidratacao";
import {chaveTitulo,livrosDoGoogle,lembrarLivros,type LivroBusca} from "@/lib/catalogo";
import {ehEdicaoPt,naoLiterario} from "@/lib/descoberta-qualidade";
import {usePerfil} from "@/lib/perfil-store";
import {supabase} from "@/lib/supabase";
import {proxima,criterios,type Resposta} from "@/lib/biblioteca-dialogo";
import styles from "./biblioteca.module.css";

type Livro=LivroBusca & {motivo?:string;fonte?:{titulo:string;url:string}};
type Pose="lendo"|"ouvindo"|"buscando";
type Sugestao={titulo:string;autor:string;motivo?:string;fonte?:{titulo:string;url:string}};
const norm=(s:string)=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const corresponde=(l:LivroBusca,s:Sugestao)=>chaveTitulo(l.titulo.split(":")[0])===chaveTitulo(s.titulo.split(":")[0])&&norm(l.autor).includes(norm(s.autor).split(" ").pop()||"__");
const cores=["#f0c4d1","#d9dcf6","#e4e8b9","#f8df91","#e8c9a9"];
export function BibliotecaDoGato(){
 const hidratado=useHidratado(),livros=usePerfil(s=>s.livros),editar=usePerfil(s=>s.editarLivro);
 const [respostas,setRespostas]=useState<Resposta[]>([]),[variante,setVariante]=useState(0),[pose,setPose]=useState<Pose>("lendo"),[lista,setLista]=useState<Livro[]>([]),[vitrine,setVitrine]=useState<Livro[]>([]),[selecionado,setSelecionado]=useState<Livro|null>(null),[rejeitados,setRejeitados]=useState<string[]>([]),[buscando,setBuscando]=useState(false),[erro,setErro]=useState(""),[modo,setModo]=useState("catalogo"),[arte,setArte]=useState(false);
 const pedido=useRef<AbortController|null>(null);
 const pergunta=proxima(respostas,variante);
 useEffect(()=>{setVariante(Math.floor(Math.random()*2));let ativo=true;Promise.all(["lendo","ouvindo","buscando"].map(p=>new Promise<boolean>(resolve=>{const img=new Image();img.onload=()=>resolve(true);img.onerror=()=>resolve(false);img.src="/biblioteca/"+p+".webp"}))).then(ok=>{if(ativo)setArte(ok.every(Boolean))});return ()=>{ativo=false;pedido.current?.abort()}},[]);
 useEffect(()=>{if(!hidratado)return;const ctrl=new AbortController();livrosDoGoogle("subject:fiction","pt",ctrl.signal).then(ls=>{if(!ctrl.signal.aborted)setVitrine(ls.filter(l=>ehEdicaoPt(l)&&l.capa&&!naoLiterario(l)).slice(0,16))}).catch(()=>{});return ()=>ctrl.abort()},[hidratado]);
 const tenho=(l:Livro)=>usePerfil.getState().livros.some(x=>x.id===l.id||chaveTitulo(x.titulo)===chaveTitulo(l.titulo));
 const disponiveis=(ls:Livro[])=>ls.filter(l=>!livros.some(x=>x.id===l.id||chaveTitulo(x.titulo)===chaveTitulo(l.titulo))&&!rejeitados.includes(chaveTitulo(l.titulo)));
 const exibidos=disponiveis(pergunta?vitrine:lista).slice(0,6);
 const destaque=buscando?null:selecionado??(!pergunta?exibidos[0]??null:null);
 const reset=()=>{pedido.current?.abort();setRespostas([]);setVariante(v=>1-v);setPose("lendo");setLista([]);setSelecionado(null);setBuscando(false);setErro("");setModo("catalogo")};
 const voltar=()=>{pedido.current?.abort();setBuscando(false);setRespostas(r=>r.slice(0,-1));setLista([]);setSelecionado(null);setErro("");setPose("ouvindo")};
 async function procurar(rs:Resposta[]){
 pedido.current?.abort();const ctrl=new AbortController();pedido.current=ctrl;
 setBuscando(true);setPose("buscando");setErro("");setSelecionado(null);setLista([]);
 const c=criterios(rs);
 let resultado:Livro[]=[],origem="catalogo";
 try{
 const session=await supabase?.auth.getSession();const token=session?.data.session?.access_token;
 if(token){
 const r=await fetch("/api/biblioteca",{method:"POST",signal:ctrl.signal,headers:{"content-type":"application/json",authorization:"Bearer "+token},body:JSON.stringify({respostas:rs})}).catch(()=>null);
 if(r?.ok){const d=await r.json() as {livros?:Sugestao[];modo?:string};origem=d.modo??"catalogo";
 const sugestoes=(d.livros??[]).slice(0,10);
 // Em lotes pequenos para respeitar a cota do catálogo.
 for(let i=0;i<sugestoes.length&&!ctrl.signal.aborted;i+=3){
 const parte=await Promise.all(sugestoes.slice(i,i+3).map(async s=>{try{
 const titulo=s.titulo.replace(/"/g,""),autor=s.autor.replace(/"/g,"").split(" ").pop();
 const achados=await livrosDoGoogle('intitle:"'+titulo+'" inauthor:"'+autor+'"',"pt",ctrl.signal);
 const l=achados.find(x=>ehEdicaoPt(x)&&x.capa&&corresponde(x,s)&&!naoLiterario(x));
 return l?{...l,motivo:s.motivo,fonte:s.fonte}:null;
 }catch{return null}}));
 resultado.push(...parte.filter((x):x is NonNullable<typeof x>=>!!x));}
 }
 }
 const noTamanho=(l:Livro)=> (c.min===undefined||!!l.paginas&&l.paginas>=c.min)&&(c.max===undefined||!!l.paginas&&l.paginas<=c.max);
 const vistos=new Set<string>();
 const limpar=(ls:Livro[])=>ls.filter(l=>{const k=chaveTitulo(l.titulo);if(vistos.has(k)||tenho(l)||rejeitados.includes(k)||!noTamanho(l))return false;vistos.add(k);return true});
 resultado=limpar(resultado);
 if(!resultado.length&&!ctrl.signal.aborted){
 origem="catalogo";
 const termos=c.termos.filter(t=>!t.startsWith("livros "));
 const q='subject:"'+c.assunto+'"'+(termos.length?" "+termos[0]:"");
 let ls=await livrosDoGoogle(q,"pt",ctrl.signal).catch(()=>[] as LivroBusca[]);
 if(!ls.length)ls=await livrosDoGoogle('subject:"'+c.assunto+'"',"pt",ctrl.signal).catch(()=>[] as LivroBusca[]);
 resultado=limpar(ls.filter(l=>ehEdicaoPt(l)&&l.capa&&!naoLiterario(l)));
 }
 if(ctrl.signal.aborted)return;
 lembrarLivros(resultado);setLista(resultado.slice(0,12));setModo(origem);setPose("ouvindo");
 if(!resultado.length)setErro("Não encontrei uma edição que combine com todos os filtros. Quer mudar uma resposta?");
 }catch{if(!ctrl.signal.aborted)setErro("Não consegui consultar o catálogo agora. Vamos tentar de novo?")}
 finally{if(!ctrl.signal.aborted){setBuscando(false);setPose("ouvindo")}}
 }
 function responder(id:string){if(!pergunta||buscando)return;const rs=[...respostas,{pergunta:pergunta.id,opcao:id}];setRespostas(rs);setSelecionado(null);setPose("ouvindo");if(!proxima(rs,variante))void procurar(rs)}
 function abrir(l:Livro){lembrarLivros([l]);setSelecionado(l);setPose("ouvindo")}
 function guardar(l:Livro){if(!tenho(l))editar(l,{status:"quero",paginas:l.paginas,sinopse:l.sinopse,categorias:l.categorias});setSelecionado(null)}
 function passar(l:Livro){setRejeitados(xs=>[...new Set([...xs,chaveTitulo(l.titulo)])]);setSelecionado(null)}
 return <main className={styles.pagina}>
 <header className={styles.topo}><Link href="/descobrir" className="text-sm font-semibold text-bordo">‹ Descobrir</Link><h1 className="font-revista text-2xl text-ameixa">A biblioteca</h1><button type="button" onClick={reset} className="min-h-10 text-xs font-semibold text-bordo">Recomeçar</button></header>
 <div className={styles.layout}>
 <div className={styles.cenario}>
 {arte?<img src={"/biblioteca/"+pose+".webp"} alt="Recanto literário do mascote do Bookside" className={styles.arte} onError={()=>setArte(false)}/>:<div aria-hidden className={styles.provisorio}><div className={styles.janela}>☾<span>✦</span></div><div className={styles.estante}><div/><div/><div/></div><div className={styles.poltrona}/><img src="/brand/foco-mascote-web.webp" alt="" className={styles.gato}/><div className={styles.tapete}/></div>}
 {exibidos.map((l,i)=><button key={l.id} type="button" className={styles.livro} style={{left:(44.3+(i%3)*20.7)+"%",top:(34.1+Math.floor(i/3)*14.0)+"%"}} onClick={()=>abrir(l)} title={l.titulo} aria-label={"Ver "+l.titulo}><CapaLivro titulo={l.titulo} capa={l.capa} cor={l.cor} className="w-full"/></button>)}
 <button type="button" className={styles.gatoBotao} disabled={buscando} onClick={()=>{setPose("ouvindo");setSelecionado(null)}} aria-label="Conversar com o mascote"/>
 {buscando?<span role="status" className={styles.busca}>Procurando na estante…</span>:null}
 </div>
 <section className={styles.conversa} aria-label="Conversa com o mascote">
 <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold uppercase tracking-wider text-bordo">Curadoria literária</span>{respostas.length?<button type="button" className="min-h-10 text-xs text-bordo" onClick={voltar}>‹ Voltar</button>:null}</div>
 {respostas.length>0?<details className="mb-3 text-xs text-ameixa"><summary className="cursor-pointer py-1">Suas escolhas · {respostas.length}</summary><div className="mt-2 space-y-1">{respostas.map((r,i)=>{const p=proxima(respostas.slice(0,i),variante);return <p key={r.pergunta}>{p?.opcoes.find(o=>o.id===r.opcao)?.rotulo}</p>})}</div></details>:null}
 {destaque?<article className="space-y-3"><p className="font-revista text-xl text-ameixa">{pergunta?"Vamos conhecer esse livro?":"Separei esta leitura para você"}</p><div className="flex gap-4"><CapaLivro titulo={destaque.titulo} capa={destaque.capa} cor={destaque.cor} className="w-[92px]"/><div className="min-w-0 flex-1"><h2 className="font-revista text-xl text-ameixa">{destaque.titulo}</h2><p className="text-sm text-cinza">{destaque.autor}</p>{destaque.paginas?<p className="mt-1 text-xs text-cinza">{destaque.paginas} páginas</p>:null}{destaque.motivo?<p className="mt-2 text-sm text-ameixa">{destaque.motivo}</p>:null}</div></div>{destaque.sinopse?<p className="line-clamp-5 text-sm leading-relaxed text-ameixa">{destaque.sinopse.replace(/<[^>]*>/g," ")}</p>:null}{destaque.fonte?<a href={destaque.fonte.url} target="_blank" rel="noopener noreferrer" className="block text-xs font-semibold text-bordo">Fonte: {destaque.fonte.titulo} ↗</a>:null}<button type="button" onClick={()=>guardar(destaque)} className={styles.primario} disabled={tenho(destaque)}>{tenho(destaque)?"Já está na sua estante":"Adicionar a Quero ler"}</button><div className="flex flex-wrap gap-3"><button className="min-h-10 text-sm font-semibold text-bordo" onClick={()=>passar(destaque)}>Outra indicação</button><Link href={"/livro/"+encodeURIComponent(destaque.id)} className="flex min-h-10 items-center text-sm text-bordo">Ver livro ↗</Link>{pergunta?<button className="min-h-10 text-sm text-bordo" onClick={()=>setSelecionado(null)}>Continuar conversa</button>:<button className="min-h-10 text-sm text-bordo" onClick={voltar}>Mudar respostas</button>}</div></article>:pergunta?<><p className={styles.fala}>{pergunta.texto}</p><div className="mt-3 flex flex-col gap-2">{pergunta.opcoes.map((o,i)=><button key={o.id} type="button" onClick={()=>responder(o.id)} className={styles.opcao} style={{background:cores[i%cores.length]}}>{o.rotulo}<span aria-hidden>›</span></button>)}</div></>:buscando?<p role="status" className={styles.fala}>Vou procurar alguns livros que combinem com o que você me contou.</p>:<><p role="status" className={styles.fala}>{erro||"Você chegou ao fim destas indicações. Vamos procurar de outro jeito?"}</p><button type="button" className={styles.primario} onClick={voltar}>Mudar respostas</button>{erro?<button type="button" onClick={()=>void procurar(respostas)} className="mt-3 min-h-10 text-sm text-bordo">Tentar novamente</button>:null}</>}
 {!pergunta&&!buscando&&lista.length>0?<p className="mt-4 text-xs text-cinza">{modo==="web"?"Pesquisa na web e edições confirmadas no catálogo.":modo==="ia"?"Sugestões assistidas por IA, edições confirmadas no catálogo.":"Sugestões do catálogo; compatibilidade com o clima não confirmada."}</p>:null}
 </section></div></main>
}
