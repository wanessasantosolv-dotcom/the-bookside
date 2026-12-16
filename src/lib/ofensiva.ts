import { leiturasConcluidas, registrosUnicos } from "./leituras";
import type { LivroSalvo } from "./perfil-store";
export function diaLocal(d: Date) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
const ordinal = (s:string) => Date.parse(s+"T00:00:00Z")/86400000;
export function ritmoDeLeitura(livros: LivroSalvo[], agora = new Date()) {
 const hoje = diaLocal(agora), dias = new Set<string>();
 for(const l of registrosUnicos(livros)) {
  for(const d of l.diasLeitura ?? []) dias.add(d);
  for(const s of l.sessoes ?? []) if(s.minutos>=1 && Number.isFinite(Date.parse(s.em))) dias.add(diaLocal(new Date(s.em)));
 }
 for(const l of leiturasConcluidas(livros)) if(l.lidoEm && !l.lidoSoAno && !l.lidoSoMes && Number.isFinite(Date.parse(l.lidoEm))) dias.add(l.lidoEm.length===10?l.lidoEm:diaLocal(new Date(l.lidoEm)));
 const datas=[...dias].filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(ordinal(d))&&d<=hoje).sort();
 const meses:Record<string,string[]>={};
 for(const d of datas)(meses[d.slice(0,7)]??=[]).push(d);
 const recentes=datas.filter(d=>ordinal(hoje)-ordinal(d)<30).length;
 return {recentes,mesAtual:hoje.slice(0,7),meses,total:datas.length};
}
