import type { LivroSalvo,usePerfil } from "@/lib/perfil-store";
import { dadosDoTermino,type Termino } from "@/components/PerguntaTermino";
import {dadosDoRegistro,registroDoLivro,type RegistroProgresso} from "@/lib/progresso-modelo";
import {avisarRegistro} from "@/lib/ate-aqui";
export * from "@/lib/progresso-modelo";
export function salvarRegistro(editar:ReturnType<typeof usePerfil.getState>["editarLivro"],l:LivroSalvo,r:RegistroProgresso,t?:Termino){
 const terminou=!!t;
 const dados:Partial<LivroSalvo>={iniciadoEm:l.iniciadoEm??new Date().toISOString(),...dadosDoRegistro(l,r,terminou),...(t?dadosDoTermino(t):{})};
 editar({id:l.id,titulo:l.titulo,autor:l.autor,capa:l.capa,genero:l.genero},dados);
 // só quando a leitura andou: corrigir para trás não puxa conversa
 if(!terminou&&r.valor>registroDoLivro({...l,unidadeProgresso:r.unidade}).valor)avisarRegistro(l.id);
}
