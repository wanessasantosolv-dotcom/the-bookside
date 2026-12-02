"use client";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useRef,useState,type FormEvent} from "react";
import {AppShell} from "@/components/AppShell";
import {ComConta,faltaTabela} from "@/components/social/Estados";
import {CampoFoto} from "@/components/clube/CampoFoto";
import {AparenciaClube} from "@/components/clube/AparenciaClube";
import {botaoPrincipal,campo,rotuloCampo} from "@/components/clube/Pecas";
import {criarClube,editarClube,modosDeEscolha,type ModoEscolha} from "@/lib/clubes";
import {frequencias,type Frequencia} from "@/lib/regras-clube";
import type {TemaClubeId} from "@/lib/identidade";

const etapas=["Perfil","Aparência","Regras","Convites"];
const titulos=["Seu novo clube","A cara do seu clube","Como vamos ler juntos?"];
const descricoes=["Dê um nome ao espaço onde vocês vão compartilhar leituras.","Escolha um tema. Você pode mudar tudo depois.","Defina os combinados que fazem sentido para vocês."];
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
 <div aria-label="Etapas da criação" className="mt-5 grid grid-cols-4 gap-2">{etapas.map((t,i)=><div key={t} aria-current={i===passo?"step":undefined}><div className={`h-1 rounded-full ${i<=passo?"bg-bordo":"bg-linha"}`}/><p className={`mt-2 text-[11px] sm:text-xs ${i===passo?"font-semibold text-bordo":"text-cinza"}`}>{t}</p></div>)}</div>
 <div className="my-6"><h1 className="font-revista text-[30px] leading-tight text-ameixa sm:text-[38px]">{titulos[passo]}</h1><p className="mt-2 text-sm text-cinza">{descricoes[passo]}</p></div>
 <fieldset disabled={enviando} className="min-w-0 space-y-5">
 {passo===0?<div className="mx-auto max-w-[520px] space-y-5"><div className="rounded-xl bg-creme-quente p-4"><CampoFoto valor={foto} onMudar={setFoto}/></div><label className="block"><span className={rotuloCampo}>Nome do clube</span><input value={nome} onChange={e=>setNome(e.target.value)} required maxLength={60} placeholder="Nome do clube" className={campo}/></label><label className="block"><span className={rotuloCampo}>Sobre o clube · opcional</span><textarea value={descricao} onChange={e=>setDescricao(e.target.value)} maxLength={280} rows={3} placeholder="Conte um pouco sobre vocês" className={campo}/></label></div>:null}
 {passo===1?<AparenciaClube ident={{v:1,tema,modo:"tema"}} nome={nome} foto={foto} capa={capa} onTema={setTema} onCapa={setCapa}/>:null}
 {passo===2?<div className="grid gap-5 lg:grid-cols-2"><section><h2 className="mb-3 text-sm font-semibold text-ameixa">Como os livros são escolhidos?</h2><div className="space-y-2">{modosDeEscolha.map(m=><label key={m.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${escolha===m.id?"border-bordo bg-rosa-fundo":"border-linha bg-creme-quente"}`}><input type="radio" name="escolha" checked={escolha===m.id} onChange={()=>setEscolha(m.id)} className="mt-1 accent-bordo"/><span><span className="block text-sm font-semibold first-letter:uppercase">{m.nome}</span><span className="mt-1 block text-xs text-cinza">{m.descricao}</span></span></label>)}</div></section><section className="space-y-4"><label className="block"><span className={rotuloCampo}>Frequência de leitura</span><select value={frequencia} onChange={e=>setFrequencia(e.target.value as Frequencia)} className={campo}>{frequencias.map(f=><option key={f.id} value={f.id}>{f.nome}</option>)}</select></label><label className="block"><span className={rotuloCampo}>Combinados · opcional</span><textarea value={combinados} onChange={e=>setCombinados(e.target.value)} maxLength={1500} rows={5} placeholder="Ex.: evitar spoilers antes do encontro" className={campo}/></label><p className="text-xs text-cinza">A frequência é uma referência para o grupo. Os prazos e encontros são definidos a cada leitura.</p></section></div>:null}
 </fieldset>
 {erro?<p role="alert" className="mt-4 text-sm text-bordo">{erro}{id.current?<Link className="ml-2 underline" href={"/clubes/"+id.current}>Entrar no clube</Link>:null}</p>:null}
 <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-linha pt-4">{passo>0?<button type="button" disabled={enviando} onClick={()=>{setPasso(passo-1);setErro("")}} className="min-h-11 text-sm font-semibold text-bordo">‹ Voltar</button>:<span/>}<div className="flex flex-wrap items-center gap-3">{passo>0?<button type="button" disabled={enviando} onClick={()=>{if(passo===1){setTema("the-original");setCapa(null);setPasso(2);window.scrollTo(0,0)}else void criar(true)}} className="min-h-11 text-sm text-cinza">Configurar depois</button>:null}<button type="submit" disabled={enviando} className={botaoPrincipal}>{enviando?"Criando clube…":passo===2?"Criar clube":"Continuar →"}</button></div></div>
 </form>
}
export default function NovoClubePage(){return <AppShell aba="clubes" menuCelular={false}><ComConta><Formulario/></ComConta></AppShell>}
