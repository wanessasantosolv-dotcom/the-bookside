import type { LivroSalvo } from "@/lib/perfil-store";
export type UnidadeProgresso="pagina"|"capitulo"|"tempo";
export type RegistroProgresso={unidade:UnidadeProgresso;valor:number;total:number};
export function inteiro(n:number, max=99999){return Number.isFinite(n)?Math.max(0,Math.min(max,Math.round(n))):0}
export function registroDoLivro(l:LivroSalvo):RegistroProgresso{
 const unidade=l.unidadeProgresso==="percentual"?(l.formato==="audio"?"tempo":"pagina"):l.unidadeProgresso??(l.formato==="audio"?"tempo":"pagina");
 const total=inteiro(unidade==="capitulo"?l.totalCapitulos??0:unidade==="tempo"?l.duracaoAudio??0:l.paginas??0);
 const valor=inteiro(unidade==="capitulo"?l.capituloAtual??0:unidade==="tempo"?l.minutosOuvidos??0:l.paginaAtual??0,total||99999);
 return {unidade,valor,total};
}
export function percentualDoRegistro(r:RegistroProgresso):number|null{return r.total>0?inteiro(r.valor/r.total*100,100):null}
export function percentualDoLivro(l:LivroSalvo):number|null{if(l.status==="lido")return 100;if(l.unidadeProgresso==="percentual")return inteiro(l.percentualAtual??0,100);return percentualDoRegistro(registroDoLivro(l))}
export function tempoTexto(minutos:number){const n=inteiro(minutos);return `${Math.floor(n/60)}h ${String(n%60).padStart(2,"0")}min`}
export function rotuloDoProgresso(l:LivroSalvo){if(l.status==="lendo"&&!l.iniciadoEm&&!(l.paginaAtual||l.capituloAtual||l.minutosOuvidos||l.percentualAtual))return "Ainda não iniciado";if(l.unidadeProgresso==="percentual")return `${inteiro(l.percentualAtual??0,100)}% registrado`;const r=registroDoLivro(l);if(r.unidade==="capitulo")return r.valor?`Capítulo ${r.valor}${r.total?" de "+r.total:""}`:"Sem progresso registrado";if(r.unidade==="tempo")return r.valor||r.total?`${tempoTexto(r.valor)}${r.total?" de "+tempoTexto(r.total):""}`:"Sem progresso registrado";return r.valor?`${r.valor}${r.total?" de "+r.total:""} páginas`:"Sem progresso registrado"}
export function atualizarValor(r:RegistroProgresso,n:number):RegistroProgresso{return {...r,valor:inteiro(n,r.total||99999)}}
export function atualizarTotal(r:RegistroProgresso,n:number):RegistroProgresso{const total=inteiro(n);return {...r,total,valor:inteiro(r.valor,total||99999)}}
export function dadosDoRegistro(l:LivroSalvo,r:RegistroProgresso,terminou=false):Partial<LivroSalvo>{const total=inteiro(r.total),valor=inteiro(r.valor,total||99999),final=terminou?total||valor:valor;const dados:Partial<LivroSalvo>={status:terminou?"lido":"lendo",unidadeProgresso:r.unidade};if(r.unidade==="pagina"){dados.paginas=total||undefined;dados.paginaAtual=final}else if(r.unidade==="capitulo"){dados.capituloAtual=final;dados.totalCapitulos=total||undefined}else{dados.minutosOuvidos=final;dados.duracaoAudio=total||undefined;dados.formato="audio"}if(terminou&&l.paginas&&r.unidade!=="pagina")dados.paginaAtual=l.paginas;return dados}

/** Aceita horas:minutos, 3h20, 3h, 45min, ou minutos inteiros. Não arredonda entradas inválidas. */
export function lerTempo(texto:string):number|null {
  const s=texto.trim().toLowerCase().replace(/\s+/g,"");
  if(!s)return 0;
  let n:number;
  const hm=s.match(/^(\d{1,4})(?::|h)(\d{0,2})(?:min|m)?$/);
  if(hm){const m=Number(hm[2]||0);if(m>59)return null;n=Number(hm[1])*60+m;}
  else {const min=s.match(/^(\d{1,5})(?:min|m)?$/);if(!min)return null;n=Number(min[1]);}
  return n<=99999?n:null;
}
export function tempoCurto(n:number){return `${Math.floor(inteiro(n)/60)}h${String(inteiro(n)%60).padStart(2,"0")}`}

/** o andamento para as artes de compartilhar, em qualquer formato; sem a duração total, vai só o tempo ouvido */
export function progressoParaCompartilhar(l:LivroSalvo):{pct?:number;texto?:string}{
  // audiolivro com registro antigo em páginas
  const base:LivroSalvo=l.unidadeProgresso||!l.paginaAtual?l:{...l,unidadeProgresso:"pagina"};
  const r=registroDoLivro(base),pct=percentualDoLivro(base)||undefined;
  if(base.unidadeProgresso==="percentual")return {pct};
  if(!r.valor)return {};
  const texto=r.unidade==="tempo"?(r.total?`${tempoTexto(r.valor)} de ${tempoTexto(r.total)}`:`${tempoTexto(r.valor)} de áudio`):`${r.unidade==="pagina"?"página":"capítulo"} ${r.valor}${r.total?` de ${r.total}`:""}`;
  return {pct,texto};
}
