import type { LivroSalvo,usePerfil } from "@/lib/perfil-store";
import { dadosDoTermino,type Termino } from "@/components/PerguntaTermino";
import {dadosDoRegistro,type RegistroProgresso} from "@/lib/progresso-modelo";
export * from "@/lib/progresso-modelo";
export function salvarRegistro(editar:ReturnType<typeof usePerfil.getState>["editarLivro"],l:LivroSalvo,r:RegistroProgresso,t?:Termino){
 const terminou=!!t;
 const dados:Partial<LivroSalvo>={iniciadoEm:l.iniciadoEm??new Date().toISOString(),...dadosDoRegistro(l,r,terminou),...(t?dadosDoTermino(t):{})};
 editar({id:l.id,titulo:l.titulo,autor:l.autor,capa:l.capa,genero:l.genero},dados);
}
