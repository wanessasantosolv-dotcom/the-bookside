"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {CapaLivro} from "@/components/CapaLivro";
import {useHidratado} from "@/components/PerfilHidratacao";
import {chaveTitulo,livrosDoGoogle,lembrarLivros,type LivroBusca} from "@/lib/catalogo";
import {ehEdicaoPt,naoLiterario} from "@/lib/descoberta-qualidade";
import {usePerfil} from "@/lib/perfil-store";
import {supabase} from "@/lib/supabase";
import {corDoLivro} from "@/lib/cores";
import type {LivroDescoberto} from "@/lib/descoberta-servidor";
import {reservaBiblioteca,ordenarBiblioteca,tamanhoDaBiblioteca,type LivroBiblioteca} from "@/lib/biblioteca-reserva";
import {proxima,criterios,type Resposta} from "@/lib/biblioteca-dialogo";
import {vitrineDaCuradoria} from "@/lib/curadoria-visual";
import styles from "./biblioteca.module.css";

type Livro=LivroBiblioteca;
type Pose="lendo"|"ouvindo"|"buscando";
export function BibliotecaDoGato(){
 const hidratado=useHidratado(),livros=usePerfil(s=>s.livros),editar=usePerfil(s=>s.editarLivro);
 const [respostas,setRespostas]=useState<Resposta[]>([]),[variante,setVariante]=useState(0),[pose,setPose]=useState<Pose>("ouvindo"),[lista,setLista]=useState<Livro[]>([]),[vitrine,setVitrine]=useState<Livro[]>([]),[selecionado,setSelecionado]=useState<Livro|null>(null),[rejeitados,setRejeitados]=useState<string[]>([]),[buscando,setBuscando]=useState(false),[erro,setErro]=useState(""),[aviso,setAviso]=useState(""),[arte,setArte]=useState(false);
 const [conversaAberta,setConversaAberta]=useState(true);
 const [arteDesktop,setArteDesktop]=useState(false);
 const pedido=useRef<AbortController|null>(null);
 useEffect(()=>{const media=window.matchMedia("(min-width: 850px)");let ativo=true;let versao=0;const carregar=()=>{const v=++versao;if(!media.matches){setArteDesktop(false);return}Promise.all(["lendo","ouvindo","buscando"].map(p=>new Promise<boolean>(resolve=>{const img=new Image();img.onload=()=>resolve(true);img.onerror=()=>resolve(false);img.src="/biblioteca/desktop-"+p+".webp"}))).then(ok=>{if(ativo&&v===versao)setArteDesktop(media.matches&&ok.every(Boolean))})};carregar();media.addEventListener("change",carregar);return()=>{ativo=false;media.removeEventListener("change",carregar)}},[]);
 const gatoRef=useRef<HTMLButtonElement>(null),conversaRef=useRef<HTMLElement>(null);
 const voltarFoco=useRef(false);
 useEffect(()=>{if(conversaAberta)conversaRef.current?.focus();else if(voltarFoco.current){gatoRef.current?.focus();voltarFoco.current=false}},[conversaAberta]);
 function fecharConversa(){voltarFoco.current=true;setConversaAberta(false);if(!buscando)setPose("lendo")}
 function conversar(){if(conversaAberta){fecharConversa();return}setSelecionado(null);setConversaAberta(true);if(!buscando)setPose("ouvindo")}

 const pergunta=proxima(respostas,variante);
 useEffect(()=>{setVariante(Math.floor(Math.random()*2));let ativo=true;Promise.all(["lendo","ouvindo","buscando"].map(p=>new Promise<boolean>(resolve=>{const img=new Image();img.onload=()=>resolve(true);img.onerror=()=>resolve(false);img.src="/biblioteca/"+p+".webp"}))).then(ok=>{if(ativo)setArte(ok.every(Boolean))});return ()=>{ativo=false;pedido.current?.abort()}},[]);
 useEffect(()=>{if(!hidratado)return;setVitrine(vitrineDaCuradoria(new Set(usePerfil.getState().livros.map(l=>chaveTitulo(l.titulo)))).map(l=>({...l,origem:"editorial" as const})))},[hidratado]);
 const tenho=(l:Livro)=>usePerfil.getState().livros.some(x=>x.id===l.id||chaveTitulo(x.titulo)===chaveTitulo(l.titulo));
 const disponiveis=(ls:Livro[])=>ls.filter(l=>!livros.some(x=>x.id===l.id||chaveTitulo(x.titulo)===chaveTitulo(l.titulo))&&!rejeitados.includes(chaveTitulo(l.titulo)));
 const exibidos=disponiveis(pergunta||buscando?vitrine:lista).slice(0,pergunta||buscando?9:6);
 const destaque=buscando?null:selecionado??(!pergunta?exibidos[0]??null:null);
 const reset=()=>{pedido.current?.abort();setRespostas([]);setVariante(v=>1-v);setConversaAberta(true);setPose("ouvindo");setLista([]);setSelecionado(null);setBuscando(false);setErro("");setAviso("")};
 const voltar=()=>{pedido.current?.abort();setBuscando(false);setRespostas(r=>r.slice(0,-1));setLista([]);setSelecionado(null);setErro("");setAviso("");setPose("ouvindo")};
 async function procurar(rs:Resposta[]){
 pedido.current?.abort();const ctrl=new AbortController();pedido.current=ctrl;
 setBuscando(true);setPose("buscando");setErro("");setAviso("");setSelecionado(null);setLista([]);
 const c=criterios(rs);
 const excluidos=new Set([...usePerfil.getState().livros.map(l=>chaveTitulo(l.titulo)),...rejeitados]);
 const vistos=new Set(excluidos);
 const resultado:Livro[]=[];
 const juntar=(ls:Livro[])=>{for(const l of ls){const k=chaveTitulo(l.titulo);if(!k||vistos.has(k)||tenho(l))continue;vistos.add(k);resultado.push(l)}};
 let problema="";
 try{
 const session=await supabase?.auth.getSession().catch(()=>null);const token=session?.data.session?.access_token;
 if(token&&!ctrl.signal.aborted){
 const r=await fetch("/api/biblioteca",{method:"POST",signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(55000)]),headers:{"content-type":"application/json",authorization:"Bearer "+token},body:JSON.stringify({respostas:rs})}).catch(()=>null);
 if(r?.ok){
 const d=await r.json().catch(()=>null) as {livros?:(LivroDescoberto & {motivo?:string;fonte?:{titulo:string;url:string}})[];diagnostico?:string}|null;
 juntar((d?.livros??[]).filter(l=>ehEdicaoPt(l)&&l.capa&&!naoLiterario(l)).map(l=>({...l,cor:corDoLivro(l.id),origem:"web" as const})));
 if(d?.diagnostico==="pesquisa-falhou"||!d)problema="A pesquisa na internet não respondeu agora.";
 }else problema=r?.status===429?"A pesquisa na internet atingiu o limite temporário.":r?.status===401?"Não foi possível validar sua sessão para pesquisar na internet.":"A pesquisa na internet está indisponível agora.";
 }else if(!token)problema="Entre na sua conta para pesquisar na internet.";
 if(ctrl.signal.aborted)return;
 // Se a busca não preencher a estante, completa com a curadoria já cadastrada.
 if(resultado.length<6)juntar(reservaBiblioteca(rs,vistos));
 // Catálogo como última alternativa, com consultas progressivas e sem descartar
 // livros só porque a API não informou o número de páginas.
 if(resultado.length<6){
 const termos=c.termos.filter(t=>!t.startsWith("livros "));
 const assunto=c.assunto.replace(/"/g,"");
 const queries=[termos[0], 'subject:"'+assunto+'"'].filter((q):q is string=>!!q);
 for(const q of [...new Set(queries)]){
 if(ctrl.signal.aborted||resultado.length>=6)break;
 const ls=await livrosDoGoogle(q,"pt",AbortSignal.any([ctrl.signal,AbortSignal.timeout(6000)])).catch(()=>[] as LivroBusca[]);
 juntar(ls.filter(l=>ehEdicaoPt(l)&&!naoLiterario(l)).map(l=>({...l,origem:"catalogo" as const})));
 }
 }
 }catch{problema="A consulta externa não respondeu agora.";}
 if(ctrl.signal.aborted)return;
 if(!resultado.length)juntar(reservaBiblioteca(rs,vistos));
 const ordenados=ordenarBiblioteca(resultado,c).slice(0,12);
 lembrarLivros(ordenados);setLista(ordenados);setPose("ouvindo");setBuscando(false);
 if(!ordenados.length)setErro(problema||"Não encontrei novos livros nesta seleção. Vamos explorar outra prateleira?");
 else if(problema)setAviso(problema+" Também separei alternativas da nossa estante.");
 }
 function responder(id:string){if(!pergunta||buscando)return;const rs=[...respostas,{pergunta:pergunta.id,opcao:id}];setRespostas(rs);setSelecionado(null);setPose("ouvindo");if(!proxima(rs,variante))void procurar(rs)}
 function abrir(l:Livro){if(buscando)return;lembrarLivros([l]);setSelecionado(l);setConversaAberta(true);setPose("ouvindo")}
 function guardar(l:Livro){if(!tenho(l))editar(l,{status:"quero",paginas:l.paginas,sinopse:l.sinopse,categorias:l.categorias});setSelecionado(null)}
 function passar(l:Livro){setRejeitados(xs=>[...new Set([...xs,chaveTitulo(l.titulo)])]);setSelecionado(null)}
 return <div className={styles.pagina}>
 <header className={styles.topo}>
 <Link href="/descobrir" aria-label="Sair da biblioteca" className={styles.controle}><svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m14 5-7 7 7 7" strokeLinecap="round" strokeLinejoin="round"/></svg><span className={styles.rotuloControle}>Descobrir</span></Link>
 <h1 className="font-revista text-2xl text-ameixa">A biblioteca</h1>
 <button type="button" onClick={reset} aria-label="Recomeçar conversa" className={styles.controle}><svg aria-hidden viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 11a8 8 0 1 1 2.3 6.5M4 4v7h7" strokeLinecap="round" strokeLinejoin="round"/></svg><span className={styles.rotuloControle}>Recomeçar</span></button>
 </header>
 <div className={styles.layout} data-desktop={arteDesktop?"sim":"nao"} data-conversa={conversaAberta?"aberta":"fechada"} style={{"--cena-fundo":`url("/biblioteca/${arteDesktop?"desktop-":""}${pose}.webp")`} as import("react").CSSProperties}>
 <div className={styles.ambienteExtra} aria-hidden><div className={styles.arcoExtra}><span>✦</span><span>✧</span><span>✦</span></div><div className={styles.rodapeExtra}/><div className={styles.tapeteExtra}/></div>
 <div className={styles.cenario} data-pose={pose} data-arte={arte||arteDesktop?"sim":"nao"}>
 {arte||arteDesktop?<img src={"/biblioteca/"+(arteDesktop?"desktop-":"")+pose+".webp"} alt="Recanto literário do mascote do Bookside" className={styles.arte} onError={()=>arteDesktop?setArteDesktop(false):setArte(false)}/>:<div aria-hidden className={styles.provisorio}><div className={styles.janela}>☾<span>✦</span></div><div className={styles.estante}><div/><div/><div/></div><div className={styles.poltrona}/><img src="/brand/foco-mascote-web.webp" alt="" className={styles.gato}/><div className={styles.tapete}/></div>}
 {exibidos.map((l,i)=><button key={l.id} type="button" disabled={buscando} className={styles.livro} style={arteDesktop?{left:(40.15+(i%6)*7.45)+"%",top:([33.7,50.2,66.6][Math.floor(i/6)])+"%"}:{left:(44.3+(i%3)*20.7)+"%",top:([34.1,48.0,62.5][Math.floor(i/3)])+"%"}} onClick={()=>abrir(l)} title={l.titulo} aria-label={"Ver "+l.titulo}><CapaLivro titulo={l.titulo} capa={l.capa} cor={l.cor} className="w-full"/></button>)}
 {arte&&!arteDesktop?<img src={"/biblioteca/"+pose+".webp"} alt="" aria-hidden className={styles.primeiroPlano}/>:null}
 <button ref={gatoRef} type="button" className={styles.gatoBotao} onClick={conversar} aria-label={conversaAberta?"Fechar conversa":"Conversar com o mascote"} aria-expanded={conversaAberta} aria-controls={conversaAberta?"conversa-biblioteca":undefined}>
 {!conversaAberta&&!buscando?<span className={styles.chamada}>{respostas.length?"Continuar conversa":"Converse comigo"} <span aria-hidden>✦</span></span>:null}
 </button>
 {buscando?<span role="status" className={styles.busca}>Procurando na estante…</span>:null}
 </div>
 {conversaAberta?<section id="conversa-biblioteca" ref={conversaRef} tabIndex={-1} className={styles.conversa} data-tipo={destaque?"livro":pergunta?"pergunta":"estado"} aria-label="Conversa com o mascote" onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();fecharConversa()}}}>
 <div className={styles.conversaTopo}><span className={styles.assinatura}>✦ <span>Seu livreiro</span></span><div className="flex items-center gap-2">{respostas.length?<button type="button" className="min-h-10 text-xs text-bordo" onClick={voltar}>‹ Voltar</button>:null}<button type="button" aria-label="Fechar conversa" onClick={fecharConversa} className={styles.fechar}>×</button></div></div>
 <div className={styles.conversaConteudo}>
 {respostas.length>0&&!destaque?<div className={styles.historico} aria-label="Última resposta">{respostas.slice(-1).map((r)=>{const p=proxima(respostas.slice(0,-1),variante);return <div key={r.pergunta}><p className={styles.falaAnterior}>{p?.texto}</p><p className={styles.resposta}>{p?.opcoes.find(o=>o.id===r.opcao)?.rotulo}</p></div>})}</div>:null}
 {destaque?<article className={styles.recomendacao}><p className={styles.fala}>{pergunta?"Vamos conhecer esse livro?":destaque.origem==="web"?"Encontrei esta leitura na pesquisa":destaque.origem==="editorial"?"Separei uma opção da nossa curadoria":"Encontrei esta opção no catálogo"}</p><div className="flex gap-4"><CapaLivro titulo={destaque.titulo} capa={destaque.capa} cor={destaque.cor} className="w-[92px]"/><div className="min-w-0 flex-1"><h2 className="font-revista text-xl text-ameixa">{destaque.titulo}</h2><p className="text-sm text-cinza">{destaque.autor}</p>{destaque.paginas?<p className="mt-1 text-xs text-cinza">{destaque.paginas} páginas</p>:null}{destaque.motivo?<p className="mt-2 text-sm text-ameixa">{destaque.motivo}</p>:null}{!pergunta&&tamanhoDaBiblioteca(destaque,criterios(respostas))!=="exato"?<p className="mt-2 text-xs text-cinza">{tamanhoDaBiblioteca(destaque,criterios(respostas))==="desconhecido"?"Número de páginas não confirmado.":"O tamanho é diferente do solicitado."}</p>:null}</div></div>{destaque.sinopse?<p className="line-clamp-5 text-sm leading-relaxed text-ameixa">{destaque.sinopse.replace(/<[^>]*>/g," ")}</p>:null}{destaque.fonte?<a href={destaque.fonte.url} target="_blank" rel="noopener noreferrer" className="block text-xs font-semibold text-bordo">Fonte: {destaque.fonte.titulo} ↗</a>:null}<button type="button" onClick={()=>guardar(destaque)} className={styles.primario} disabled={tenho(destaque)}>{tenho(destaque)?"Já está na sua estante":"Adicionar a Quero ler"}</button><div className="flex flex-wrap gap-3"><button className="min-h-10 text-sm font-semibold text-bordo" onClick={()=>passar(destaque)}>Outra indicação</button><Link href={"/livro/"+encodeURIComponent(destaque.id)} className="flex min-h-10 items-center text-sm text-bordo">Ver livro ↗</Link>{pergunta?<button className="min-h-10 text-sm text-bordo" onClick={()=>setSelecionado(null)}>Continuar conversa</button>:<button className="min-h-10 text-sm text-bordo" onClick={voltar}>Mudar respostas</button>}</div></article>:pergunta?<><p className={styles.fala}>{!respostas.length?"Olá! Sou seu livreiro do Bookside. "+pergunta.texto:pergunta.texto}</p><div className={styles.opcoes}>{pergunta.opcoes.map(o=><button key={o.id} type="button" onClick={()=>responder(o.id)} className={styles.opcao}><span>{o.rotulo}</span><span aria-hidden>✦</span></button>)}</div></>:buscando?<p role="status" className={styles.fala}>Vou procurar alguns livros que combinem com o que você me contou.</p>:<><p role="status" className={styles.fala}>{erro||"Você chegou ao fim destas indicações. Vamos procurar de outro jeito?"}</p><button type="button" className={styles.primario} onClick={voltar}>Mudar respostas</button>{erro?<button type="button" onClick={()=>void procurar(respostas)} className="mt-3 min-h-10 text-sm text-bordo">Tentar novamente</button>:null}</>}
 {!pergunta&&!buscando&&lista.length>0?<div className="mt-4 space-y-1 text-xs text-cinza">{aviso?<p>{aviso}</p>:null}<p>{destaque?.origem==="web"?"Pesquisa na internet e edição confirmada no catálogo.":destaque?.origem==="editorial"?"Curadoria do Bookside: aproximação das suas escolhas.":destaque?.origem==="catalogo"?"Sugestão do catálogo: compatibilidade com o clima não confirmada.":null}</p></div>:null}
 </div></section>:null}</div></div>
}
