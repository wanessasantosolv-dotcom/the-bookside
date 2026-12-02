import type { LivroSalvo } from "@/lib/perfil-store";
import { dadosDoTermino,type Termino } from "@/components/PerguntaTermino";
import { sincronizarProgressoNosClubes } from "@/lib/clubes";
import { sincronizarProgressoNosCoreads } from "@/lib/lerjunto";
import type { usePerfil } from "@/lib/perfil-store";
export type UnidadeProgresso="pagina"|"capitulo"|"percentual";
export type RegistroProgresso={unidade:UnidadeProgresso;valor:number;total:number};
export function registroDoLivro(l:LivroSalvo):RegistroProgresso{
 const unidade=l.unidadeProgresso??"pagina";
 return {unidade,valor:unidade==="capitulo"?l.capituloAtual??0:unidade==="percentual"?l.percentualAtual??0:l.paginaAtual??0,total:unidade==="capitulo"?l.totalCapitulos??0:unidade==="percentual"?100:l.paginas??0};
}
export function percentualDoLivro(l:LivroSalvo):number|null{if(l.status==="lido")return 100;const r=registroDoLivro(l);return r.total>0?Math.max(0,Math.min(100,Math.round(r.valor/r.total*100))):null}
export function rotuloDoProgresso(l:LivroSalvo){const r=registroDoLivro(l);if(r.unidade==="capitulo")return r.valor? `Capítulo ${r.valor}${r.total?" de "+r.total:""}`:"Sem progresso registrado";if(r.unidade==="percentual")return `${r.valor}%`;return r.valor?`${r.valor}${r.total?" de "+r.total:""} páginas`:"Sem progresso registrado"}
export function salvarRegistro(editar:ReturnType<typeof usePerfil.getState>["editarLivro"],l:LivroSalvo,r:RegistroProgresso,t?:Termino){
 const terminou=!!t, valor=Math.max(0,Math.min(r.total||99999,Math.round(r.valor)));
 const dados:Partial<LivroSalvo>={status:terminou?"lido":"lendo",iniciadoEm:l.iniciadoEm??new Date().toISOString(),unidadeProgresso:r.unidade,...(t?dadosDoTermino(t):{})};
 if(r.unidade==="pagina"){dados.paginas=r.total||undefined;dados.paginaAtual=terminou?r.total||valor:valor;}
 else if(r.unidade==="capitulo"){dados.capituloAtual=terminou?r.total||valor:valor;dados.totalCapitulos=r.total||undefined;}
 else dados.percentualAtual=terminou?100:valor;
 if(terminou&&l.paginas&&r.unidade!=="pagina")dados.paginaAtual=l.paginas;
 editar({id:l.id,titulo:l.titulo,autor:l.autor,capa:l.capa,genero:l.genero},dados);
 if(terminou||r.unidade==="pagina"){const p=dados.paginaAtual??0;void sincronizarProgressoNosClubes(l,p,terminou);void sincronizarProgressoNosCoreads({...l,paginas:dados.paginas??l.paginas},p,terminou);}
 else if(r.unidade==="capitulo"&&valor>0)void sincronizarProgressoNosClubes(l,valor,false,"capitulo");
}
