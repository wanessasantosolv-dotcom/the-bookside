"use client";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { Titulo } from "@/components/ui/Titulo";
import {Voltar} from "@/components/Voltar";
import {TelaApp} from "@/components/AppShell";
import {notFound,useParams,useRouter} from "next/navigation";
import {useState} from "react";
import {CapaLivro} from "@/components/CapaLivro";
import {useHidratado} from "@/components/PerfilHidratacao";
import {Botao} from "@/components/ui/Botao";
import {PerguntaTermino,type Termino} from "@/components/PerguntaTermino";
import {livroLembrado} from "@/lib/catalogo";
import {corDoLivro} from "@/lib/cores";
import {infoDoLivro} from "@/lib/estantes";
import {usePerfil,type LivroSalvo} from "@/lib/perfil-store";
import {CamposProgresso} from "@/components/CamposProgresso";
import {registroDoLivro,salvarRegistro} from "@/lib/progresso-pessoal";
import { tituloLimpo } from "@/lib/titulo-limpo";
function Progresso({livro}:{livro:LivroSalvo}){const router=useRouter();const editar=usePerfil(s=>s.editarLivro);const [registro,setRegistro]=useState(()=>registroDoLivro(livro));const [terminar,setTerminar]=useState(false);
 function salvar(t?:Termino){salvarRegistro(editar,livro,registro,t);setTerminar(false);if(!t)router.push(`/livro/${livro.id}`)}
 return <TelaApp aba="estantes"><div className="mx-auto w-full max-w-[440px] px-5 py-5 lg:max-w-[620px]"><Voltar padrao={`/livro/${livro.id}`} rotulo="Voltar ao livro" className="inline-flex min-h-11 items-center text-sm font-semibold text-bordo"/><Titulo nivel="tela" className="mt-2">registrar progresso</Titulo><div className="mt-3 flex items-center gap-3 border-b border-linha pb-3"><CapaLivro titulo={tituloLimpo(livro.titulo)} capa={livro.capa} cor={corDoLivro(livro.id)} className="w-[44px] shrink-0"/><div className="min-w-0"><p className="font-revista text-lg text-ameixa">{tituloLimpo(livro.titulo)}</p><p className="text-sm text-cinza">{livro.autor}</p></div></div><CamposProgresso livro={livro} registro={registro} onChange={setRegistro}/><div className="mt-3 flex flex-wrap items-center gap-2"><Botao className="!h-11 !w-auto flex-1" onClick={()=>salvar()}>Salvar progresso</Botao><button type="button" className="min-h-11 px-3 text-sm font-semibold text-bordo" onClick={()=>setTerminar(true)}>Concluir leitura</button></div></div>{terminar?<PerguntaTermino titulo={tituloLimpo(livro.titulo)} autor={livro.autor} capa={livro.capa} anterior={livro} inicial={livro.lidoEm} notaInicial={livro.nota} formatoInicial={registro.unidade==="tempo"?"audio":livro.formato} onCancelar={()=>setTerminar(false)} onConfirmar={salvar}/>:null}</TelaApp>}
export default function ProgressoPage(){const {id}=useParams<{id:string}>();const hidratado=useHidratado();const livros=usePerfil(s=>s.livros);if(!hidratado)return <TelaApp aba="estantes"><Carregamento painel texto="abrindo seu progresso…"/></TelaApp>;const livro=infoDoLivro(id,livros,livroLembrado(id));if(!livro)notFound();return <Progresso key={id} livro={livro}/>}
