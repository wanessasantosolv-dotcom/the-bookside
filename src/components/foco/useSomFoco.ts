"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { gerarLofi } from "./lofi";
export type SomFoco="silencio"|"lofi"|"chuva"|"lareira"|"biblioteca"|"marrom";
export const SONS:{id:SomFoco;nome:string;icone:string}[]=[{id:"lofi",nome:"Lo-fi",icone:"♫"},{id:"chuva",nome:"Chuva",icone:"☂"},{id:"lareira",nome:"Lareira",icone:"♨"},{id:"biblioteca",nome:"Biblioteca",icone:"▥"},{id:"marrom",nome:"Ruído marrom",icone:"≋"},{id:"silencio",nome:"Sem som",icone:"∅"}];
const TAXA_LOFI=22050;
let lofiPronto:Float32Array|null=null;
export function useSomFoco(som:SomFoco){
 const ctx=useRef<AudioContext|null>(null);
 const fonte=useRef<AudioBufferSourceNode|null>(null);
 const atual=useRef<SomFoco>("silencio");
 const desejado=useRef(som);desejado.current=som;
 const [bloqueado,setBloqueado]=useState(false);
 // o celular só libera áudio num toque: este é chamado já no toque que abre a lista de sons
 const destravar=useCallback((soSino?:unknown)=>{
  const AC=window.AudioContext??(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
  if(!AC)return;
  try{
   // no iPhone, toca mesmo com a chavinha do silencioso ligada
   const sessaoDeAudio=(navigator as unknown as {audioSession?:{type:string}}).audioSession;
   // só para o sino, não muda o tipo: senão o iPhone pararia a música que a pessoa está ouvindo
   if(sessaoDeAudio&&soSino!==true)sessaoDeAudio.type="playback";
   if(!ctx.current||ctx.current.state==="closed"){ctx.current=new AC();atual.current="silencio";}
   void ctx.current.resume().catch(()=>{});
  }catch{}
 },[]);
 const tocar=useCallback((v:SomFoco)=>{
  if(v==="silencio"){try{fonte.current?.stop();}catch{}fonte.current=null;atual.current=v;setBloqueado(false);return;}
  const AC=window.AudioContext??(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
  if(!AC){setBloqueado(true);return;}
  try{
   destravar();
   const c=ctx.current!;
   // resume must be requested synchronously in the click handler on iOS.
   void c.resume().then(()=>setBloqueado(c.state!=="running")).catch(()=>setBloqueado(true));
   if(atual.current===v&&fonte.current)return;
   try{fonte.current?.stop();}catch{}
   // a música é desenhada uma vez só, em taxa menor para não segurar o toque
   const musica=v==="lofi"?(lofiPronto??=gerarLofi(TAXA_LOFI)):null;
   const n=musica?.length??c.sampleRate*8,buf=c.createBuffer(1,n,musica?TAXA_LOFI:c.sampleRate),data=buf.getChannelData(0);
   if(musica)data.set(musica);
   let anterior=0,estalido=0;
   for(let i=0;!musica&&i<n;i++){const ruido=Math.random()*2-1;anterior=(anterior+.02*ruido)/1.02;
    if(v==="marrom")data[i]=anterior*3.5;
    else if(v==="chuva")data[i]=ruido*.40+anterior*1.1;
    else if(v==="lareira"){if(Math.random()<.0006)estalido=.6*Math.random();estalido*=.995;data[i]=anterior*2.8+ruido*estalido;}
    else data[i]=anterior*2.8+ruido*.10;
   }
   const f=c.createBufferSource();f.buffer=buf;f.loop=true;
   const filtro=c.createBiquadFilter();filtro.type="lowpass";filtro.frequency.value=v==="lofi"?3800:v==="chuva"?4600:v==="lareira"?1600:v==="biblioteca"?550:900;
   const ganho=c.createGain();ganho.gain.value=v==="biblioteca"||v==="lofi"?.9:.55;
   f.connect(filtro);filtro.connect(ganho);ganho.connect(c.destination);f.start();
   fonte.current=f;atual.current=v;
   setBloqueado(c.state!=="running");
  }catch{setBloqueado(true);}
 },[destravar]);
 // o sino do fim: três notas curtas, por cima do som ambiente
 const sino=useRef<{em:number;notas:OscillatorNode[]}|null>(null);
 const criarSino=(c:AudioContext,em:number)=>({em,notas:[659.25,830.61,987.77,659.25,830.61,987.77].map((hz,i)=>{
  const quando=em+i*.28+(i>2?.5:0),o=c.createOscillator(),g=c.createGain();
  o.frequency.value=hz;g.gain.setValueAtTime(0,quando);g.gain.linearRampToValueAtTime(.35,quando+.02);g.gain.exponentialRampToValueAtTime(.001,quando+1.1);
  o.connect(g);g.connect(c.destination);o.start(quando);o.stop(quando+1.2);return o;
 })});
 const cancelarSino=useCallback(()=>{
  const s=sino.current,c=ctx.current;
  // o que ainda não tocou é desmarcado; o que já tocou fica anotado para não repetir
  if(!s||!c||c.currentTime>=s.em)return;
  s.notas.forEach(o=>{try{o.stop();o.disconnect();}catch{}});sino.current=null;
 },[]);
 // marcado no próprio áudio, para tocar na hora mesmo com o app em segundo plano (quando o aparelho deixa)
 const agendarSino=useCallback((segundos:number)=>{
  const c=ctx.current;if(!c||c.state==="closed")return;
  cancelarSino();try{sino.current=criarSino(c,c.currentTime+segundos);}catch{}
 },[cancelarSino]);
 const tocarSino=useCallback(()=>{
  const c=ctx.current;if(!c||c.state==="closed")return;
  if(sino.current&&c.currentTime>=sino.current.em)return;
  cancelarSino();
  void c.resume().then(()=>{sino.current=criarSino(c,c.currentTime);}).catch(()=>{});
 },[cancelarSino]);
 const zerarSino=useCallback(()=>{cancelarSino();sino.current=null;},[cancelarSino]);
 useEffect(()=>{tocar(som);},[som,tocar]);
 useEffect(()=>{const retomar=()=>{if(desejado.current!=="silencio"&&ctx.current?.state!=="running")tocar(desejado.current);};document.addEventListener("click",retomar);return()=>{document.removeEventListener("click",retomar);try{fonte.current?.stop();}catch{}fonte.current=null;atual.current="silencio";const c=ctx.current;ctx.current=null;if(c&&c.state!=="closed")void c.close().catch(()=>{});};},[tocar]);
 return {tocar,destravar,bloqueado,agendarSino,tocarSino,zerarSino};
}
