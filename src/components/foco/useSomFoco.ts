"use client";
import { useEffect } from "react";
export type SomFoco="silencio"|"chuva"|"lareira"|"biblioteca"|"marrom";
export const SONS:{id:SomFoco;nome:string;icone:string}[]=[{id:"chuva",nome:"Chuva",icone:"☂"},{id:"lareira",nome:"Lareira",icone:"♨"},{id:"biblioteca",nome:"Biblioteca",icone:"▥"},{id:"marrom",nome:"Ruído marrom",icone:"≋"},{id:"silencio",nome:"Sem som",icone:"∅"}];
/** Áudio procedural discreto, sem gravações externas. */
export function useSomFoco(som:SomFoco){
 useEffect(()=>{
  if(som==="silencio")return;
  const AC=window.AudioContext??(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
  if(!AC)return;
  let ctx:AudioContext;try{ctx=new AC();}catch{return;}
  const n=ctx.sampleRate*8,buf=ctx.createBuffer(1,n,ctx.sampleRate),data=buf.getChannelData(0);
  let anterior=0,estalido=0;
  for(let i=0;i<n;i++){const ruido=Math.random()*2-1;anterior=(anterior+.02*ruido)/1.02;
   if(som==="marrom")data[i]=anterior*3.5;
   else if(som==="chuva")data[i]=ruido*.22+anterior*.7;
   else if(som==="lareira"){if(Math.random()<.0004)estalido=.4*Math.random();estalido*=.995;data[i]=anterior*1.8+ruido*estalido;}
   else data[i]=anterior*.8+ruido*.025;
  }
  const fonte=ctx.createBufferSource();fonte.buffer=buf;fonte.loop=true;
  const filtro=ctx.createBiquadFilter();filtro.type="lowpass";filtro.frequency.value=som==="chuva"?4600:som==="lareira"?1600:som==="biblioteca"?350:900;
  const ganho=ctx.createGain();ganho.gain.value=.22;fonte.connect(filtro);filtro.connect(ganho);ganho.connect(ctx.destination);
  fonte.start();void ctx.resume().catch(()=>{});
  const retomar=()=>{if(ctx.state==="suspended")void ctx.resume().catch(()=>{});};document.addEventListener("pointerdown",retomar);
  return()=>{document.removeEventListener("pointerdown",retomar);try{fonte.stop();}catch{/* já parado */}void ctx.close().catch(()=>{});};
 },[som]);
}
