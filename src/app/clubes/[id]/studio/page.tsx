"use client";
import Link from "next/link";
import {useState} from "react";
import {useClube} from "@/components/clube/ClubeContexto";
import {AparenciaClube} from "@/components/clube/AparenciaClube";
import {editarClube} from "@/lib/clubes";
import {lerIdentidade,type Identidade,type TemaClubeId} from "@/lib/identidade";
import {identidadeComModelo} from "@/lib/modelos-ficha-clube";
import {botaoPrincipal} from "@/components/clube/Pecas";
export default function AtelieClube(){
 const {clube,papel,recarregar}=useClube(),base="/clubes/"+clube.id;
 const [ident,setIdent]=useState<Identidade>(()=>lerIdentidade(clube.identidade)??lerIdentidade({tema:clube.tema,modo:"tema"})??{v:1,tema:"the-original",modo:"tema"}),[foto,setFoto]=useState(clube.foto??null),[capa,setCapa]=useState(clube.capa),[salvando,setSalvando]=useState(false),[msg,setMsg]=useState("");
 function trocar(tema:TemaClubeId){if(tema===ident.tema)return;if(ident.modo!=="tema"&&!confirm("Trocar as cores personalizadas pelas cores deste tema?"))return;setIdent({...ident,tema,modo:"tema",simples:undefined,cores:undefined});setMsg("")}
 async function salvar(){if(salvando)return;setSalvando(true);setMsg("");try{await editarClube(clube.id,{identidade:identidadeComModelo(ident,clube.identidade),foto,capa});recarregar();setMsg("Aparência salva para todos os membros.")}catch{setMsg("Não foi possível salvar. Tente novamente.")}finally{setSalvando(false)}}
 return <div className="mx-auto max-w-[1000px] px-5 py-6 lg:px-0"><Link href={base+"/configurar"} className="text-sm font-semibold text-bordo">‹ Configurações</Link><h1 className="mt-4 font-revista text-3xl text-ameixa">Aparência do clube</h1><p className="mt-2 text-sm text-cinza">Escolha um tema e personalize as imagens.</p>{papel!=="moderadora"?<p className="mt-5 text-sm">Somente a moderação pode editar a aparência.</p>:<><fieldset disabled={salvando} className="mt-5 min-w-0"><AparenciaClube ident={ident} nome={clube.nome} foto={foto} capa={capa} onTema={trocar} onFoto={setFoto} onCapa={setCapa} editarFoto/></fieldset><div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-linha pt-4"><Link href={base+"/studio/avancado"} className="text-sm text-bordo underline underline-offset-4">Personalização avançada</Link><button type="button" disabled={salvando} onClick={salvar} className={botaoPrincipal}>{salvando?"Salvando…":"Salvar aparência"}</button></div>{msg?<p role="status" className="mt-3 text-sm text-ameixa">{msg}</p>:null}</>}</div>
}
