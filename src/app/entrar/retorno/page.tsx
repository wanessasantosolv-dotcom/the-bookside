"use client";
import Link from "next/link";
import {destinoDoPerfil} from "@/lib/onboarding";
import {useRouter} from "next/navigation";
import {useEffect,useState} from "react";
import {Animacao} from "@/components/Animacao";
import {Tela} from "@/components/ui/Tela";
import {useNuvem,carregarPerfil} from "@/lib/nuvem";
import {usePerfil} from "@/lib/perfil-store";
import {supabase} from "@/lib/supabase";
export default function RetornoPage(){
 const router=useRouter(),estado=useNuvem(s=>s.estado),usuario=useNuvem(s=>s.usuario);
 const [erro,setErro]=useState<string|null>(null),[pronto,setPronto]=useState(false);
 useEffect(()=>{
  let ativo=true;const cliente=supabase;
  const dados=new URLSearchParams(window.location.search);const hash=new URLSearchParams(window.location.hash.slice(1));
  const falha=dados.get("error")||hash.get("error")||dados.get("error_code")||hash.get("error_code");
  if(falha){setErro("Não foi possível concluir o acesso com o provedor. Tente novamente.");return}
  if(!cliente){setErro("A autenticação não está disponível.");return}
  const timer=setTimeout(()=>{if(ativo)setErro("Não conseguimos concluir o acesso. Verifique sua conexão e tente novamente.")},20000);
  async function verificar(){try{
    const {data,error}=await cliente!.auth.getSession();
    if(!ativo)return;
    if(error){setErro("A sessão não pôde ser recuperada. Entre novamente.");return}
    if(data.session&&useNuvem.getState().usuario?.id!==data.session.user.id)await carregarPerfil(data.session.user);
    if(ativo)setPronto(true);
  }catch{if(ativo)setErro("Não foi possível recuperar sua sessão.")}}
  void verificar();
  const {data:assinatura}=cliente.auth.onAuthStateChange((evento,sessao)=>{if(sessao&&(evento==="SIGNED_IN"||evento==="INITIAL_SESSION"))setTimeout(()=>{if(ativo)void verificar()},0)});
  return()=>{ativo=false;clearTimeout(timer);assinatura.subscription.unsubscribe()};
 },[]);
 useEffect(()=>{if(erro||!pronto)return;if(usuario&&estado==="salvo"){router.replace(destinoDoPerfil(usePerfil.getState()))}else if(usuario&&estado==="erro")setErro("Não foi possível abrir seu perfil. Tente entrar novamente.")},[estado,usuario,erro,pronto,router]);
 return <Tela className="justify-center">{erro?<div className="mx-auto max-w-sm px-8 text-center"><p className="font-revista text-2xl text-ameixa">Não foi possível entrar</p><p role="alert" className="mt-3 text-sm text-cinza">{erro}</p><Link href="/entrar" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-bordo px-6 text-sm font-semibold text-creme">Voltar ao login</Link></div>:<Animacao tipo="livro" titulo="Entrando no Bookside" sub="Estamos abrindo seu perfil"/>}</Tela>
}
