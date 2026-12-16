import { leiturasConcluidas, registrosUnicos } from "./leituras";
import type { LivroSalvo } from "./perfil-store";
export const MARCOS = [3,7,15,30,60,100,365];
export function diaLocal(d: Date) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
const ordinal = (s:string) => Date.parse(s+"T00:00:00Z")/86400000;
export function ofensiva(livros: LivroSalvo[], agora = new Date()) {
 const hoje = diaLocal(agora), dias = new Set<string>();
 for(const l of registrosUnicos(livros)) {
  for(const d of l.diasLeitura ?? []) dias.add(d);
  for(const s of l.sessoes ?? []) if(s.minutos>=1 && Number.isFinite(Date.parse(s.em))) dias.add(diaLocal(new Date(s.em)));
 }
 for(const l of leiturasConcluidas(livros)) if(l.lidoEm && !l.lidoSoAno && !l.lidoSoMes && Number.isFinite(Date.parse(l.lidoEm))) dias.add(l.lidoEm.length===10?l.lidoEm:diaLocal(new Date(l.lidoEm)));
 const datas=[...dias].filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(ordinal(d))&&d<=hoje).sort();
 const sequencias:{inicio:string;fim:string;total:number}[]=[];
 for(const d of datas){const ultima=sequencias[sequencias.length-1];if(ultima&&ordinal(d)-ordinal(ultima.fim)===1){ultima.fim=d;ultima.total++;}else sequencias.push({inicio:d,fim:d,total:1});}
 const ultima=sequencias[sequencias.length-1], leu=dias.has(hoje), atual=ultima&&ordinal(hoje)-ordinal(ultima.fim)<=1?ultima.total:0;
 const recorde=Math.max(0,...sequencias.map(s=>s.total));
 return {atual,recorde,leu,estado:leu?"acesa":atual?(agora.getHours()>=20?"enfraquecendo":"adormecida"):"apagada",sequencias:sequencias.reverse(),marcos:MARCOS.filter(m=>recorde>=m)};
}
