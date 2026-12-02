"use client";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useRef,useState,type FormEvent} from "react";
import {AppShell} from "@/components/AppShell";
import {ComConta,faltaTabela} from "@/components/social/Estados";
import {CampoFoto} from "@/components/clube/CampoFoto";
import {ArteClube} from "@/components/clube/ArteClube";
import {AparenciaClube} from "@/components/clube/AparenciaClube";
import {botaoPrincipal,campo,rotuloCampo} from "@/components/clube/Pecas";
import {criarClube,editarClube,modosDeEscolha,type ModoEscolha} from "@/lib/clubes";
import {frequencias,type Frequencia} from "@/lib/regras-clube";
import type {TemaClubeId} from "@/lib/identidade";

const etapas=["Perfil","Aparência","Regras","Convites"];
const titulos=["Crie o perfil do clube","Escolha a aparência","Combinados de leitura"];
const descricoes=["Um nome, uma foto e uma breve descrição para reunir seus leitores.","Escolha um tema e veja como ele fica no seu clube. Você pode mudar depois.","Decidam como escolher os livros e qual será o ritmo das leituras."];
function Formulario(){
 const router=useRouter(),id=useRef<string|null>(null),travado=useRef(false);
 const [passo,setPasso]=useState(0),[nome,setNome]=useState(""),[descricao,setDescricao]=useState(""),[foto,setFoto]=useState<string|null>(null),[capa,setCapa]=useState<string|null>(null),[tema,setTema]=useState<TemaClubeId>("the-original"),[escolha,setEscolha]=useState<ModoEscolha>("fila"),[frequencia,setFrequencia]=useState<Frequencia>("livre"),[combinados,setCombinados]=useState(""),[enviando,setEnviando]=useState(false),[erro,setErro]=useState("");
 async function criar(pular=false){
 if(travado.current)return;
 if(!nome.trim()){setPasso(0);setErro("Informe o nome do clube.");return}
 travado.current=true;setEnviando(true);setErro("");
 try{
 const clubeId=id.current??await criarClube(nome.trim(),descricao.trim(),null);id.current=clubeId;
 await editarClube(clubeId,{nome:nome.trim(),descricao:descricao.trim()||null,foto,capa,escolha:pular?"fila":escolha,identidade:{v:1,tema,modo:"tema",modeloFicha:"essencial",regras:{frequencia:pular?"livre":frequencia,combinados:pular?"":combinados.trim()}}});
 router.replace("/clubes/"+clubeId+"/convidar?novo=1");
 }catch(e){setErro(faltaTabela(e)?"O cadastro de clubes ainda não está configurado no banco.":id.current?"O clube foi criado, mas os ajustes não foram salvos. Tente novamente ou entre no clube.":"Não foi possível criar o clube. Tente novamente.");setEnviando(false);travado.current=false}
 }
 function avancar(e:FormEvent){e.preventDefault();if(enviando)return;if(passo===0&&!nome.trim()){setErro("Informe o nome do clube.");return}setErro("");if(passo<2){setPasso(passo+1);window.scrollTo(0,0)}else void criar()}
 return <form onSubmit={avancar} className="mx-auto w-full max-w-[900px] px-5 pb-10 pt-6 sm:px-8">
 <div className="flex items-center justify-between gap-2"><Link href="/clubes" className="text-sm font-semibold text-bordo">‹ Clubes</Link><span className="text-xs text-cinza">Etapa {passo+1} de 4</span></div>
 <ol aria-label="Etapas da criação" className="mt-5 grid grid-cols-4 gap-1 sm:gap-3">{etapas.map((t,i)=><li key={t} aria-current={i===passo?"step":undefined} className="min-w-0"><div className={`h-1 rounded-full ${i<=passo?"bg-bordo":"bg-linha"}`}/><div className="mt-2 flex items-center gap-1.5"><span className={`grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-semibold ${i<=passo?"bg-bordo text-creme":"bg-papel text-cinza"}`}>{i<passo?"✓":i+1}</span><span className={`truncate text-[10px] sm:text-xs ${i===passo?"font-semibold text-bordo":"text-cinza"}`}>{t}</span></div></li>)}</ol>
 <header className={`my-6 flex items-center gap-3 rounded-xl px-4 py-4 sm:gap-6 sm:px-7 ${passo===0?"bg-rosa-fundo":passo===1?"bg-meta-suave":"bg-diario-suave"}`}><ArteClube tipo={passo===0?"boas-vindas":passo===1?"estante":"agenda"} className="h-24 w-24 shrink-0 sm:h-32 sm:w-36"/><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-widest text-bordo">Novo clube · {passo+1}/4</p><h1 className="mt-1 font-revista text-[25px] leading-tight text-ameixa sm:text-[34px]">{titulos[passo]}</h1><p className="mt-2 text-xs leading-relaxed text-cinza sm:text-sm">{descricoes[passo]}</p></div></header>
 <fieldset disabled={enviando} className="min-w-0 space-y-5">
 {passo===0?<div className="mx-auto grid max-w-[760px] gap-5 sm:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)] sm:items-start"><div className="rounded-xl bg-creme-quente p-4 sm:p-5"><CampoFoto valor={foto} onMudar={setFoto}/><p className="mt-3 text-xs leading-relaxed text-cinza">Opcional. Sem foto, o clube usa um emblema.</p></div><div className="space-y-5"><label className="block"><span className={rotuloCampo}>Nome do clube</span><input value={nome} onChange={e=>setNome(e.target.value)} required maxLength={60} placeholder="Nome do clube" className={campo}/></label><label className="block"><span className={rotuloCampo}>Sobre o clube · opcional</span><textarea value={descricao} onChange={e=>setDescricao(e.target.value)} maxLength={280} rows={3} placeholder="Conte um pouco sobre vocês" className={campo}/><span className="mt-1 block text-right text-[11px] tabular-nums text-cinza">{descricao.length}/280</span></label></div></div>:null}
 {passo===1?<AparenciaClube compacto ident={{v:1,tema,modo:"tema"}} nome={nome} foto={foto} capa={capa} onTema={setTema} onCapa={setCapa}/>:null}
 {passo===2?<div className="grid gap-5 lg:grid-cols-2"><section><h2 className="mb-3 text-sm font-semibold text-ameixa">Como os livros são escolhidos?</h2><div className="space-y-2">{modosDeEscolha.map(m=><label key={m.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${escolha===m.id?"border-bordo bg-rosa-fundo":"border-linha bg-creme-quente"}`}><input type="radio" name="escolha" checked={escolha===m.id} onChange={()=>setEscolha(m.id)} className="mt-1 accent-bordo"/><ArteClube tipo={m.id==="votacao"?"voto":m.id==="sorteio"?"cartas":m.id==="fila"?"estante":m.id==="rodizio"?"convite":"livro"} className="h-12 w-12 shrink-0"/><span className="min-w-0"><span className="block text-sm font-semibold first-letter:uppercase">{m.nome}</span><span className="mt-1 block text-xs text-cinza">{m.descricao}</span></span></label>)}</div></section><section className="space-y-4"><label className="block"><span className={rotuloCampo}>Frequência de leitura</span><select value={frequencia} onChange={e=>setFrequencia(e.target.value as Frequencia)} className={campo}>{frequencias.map(f=><option key={f.id} value={f.id}>{f.nome}</option>)}</select></label><label className="block"><span className={rotuloCampo}>Combinados · opcional</span><textarea value={combinados} onChange={e=>setCombinados(e.target.value)} maxLength={1500} rows={5} placeholder="Ex.: evitar spoilers antes do encontro" className={campo}/></label><p className="text-xs text-cinza">A frequência é uma referência para o grupo. Os prazos e encontros são definidos a cada leitura.</p></section></div>:null}
 </fieldset>
 {erro?<p role="alert" className="mt-4 text-sm text-bordo">{erro}{id.current?<Link className="ml-2 underline" href={"/clubes/"+id.current}>Entrar no clube</Link>:null}</p>:null}
 <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-linha pt-4">{passo>0?<button type="button" disabled={enviando} onClick={()=>{setPasso(passo-1);setErro("")}} className="min-h-11 text-sm font-semibold text-bordo">‹ Voltar</button>:<span/>}<div className="flex flex-wrap items-center gap-3">{passo>0?<button type="button" disabled={enviando} onClick={()=>{if(passo===1){setPasso(2);window.scrollTo(0,0)}else void criar(true)}} className="min-h-11 text-sm text-cinza">{passo===1?"Continuar sem ajustar":"Definir regras depois"}</button>:null}<button type="submit" disabled={enviando} className={botaoPrincipal}>{enviando?"Criando clube…":passo===2?"Criar clube":"Continuar →"}</button></div></div>
 </form>
}
export default function NovoClubePage(){return <AppShell aba="clubes" menuCelular={false}><ComConta><Formulario/></ComConta></AppShell>}
