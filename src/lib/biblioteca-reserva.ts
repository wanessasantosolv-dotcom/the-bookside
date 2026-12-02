import {CURADORIA_FIXA} from "@/lib/curadoria-fixa";
import {livrosDaCuradoria} from "@/lib/curadoria-visual";
import {RESERVA} from "@/lib/reserva";
import {chaveTitulo} from "@/lib/chave-titulo";
import {criterios,type Resposta} from "@/lib/biblioteca-dialogo";
import type {LivroBusca} from "@/lib/catalogo";

export type OrigemBiblioteca="web"|"editorial"|"catalogo";
export type LivroBiblioteca=LivroBusca & {motivo?:string;fonte?:{titulo:string;url:string};origem?:OrigemBiblioteca};
const IDS:Record<string,string[]>={
 "clima:conforto":["acolhedora","leve","cotidiano"],
 "clima:tensao":["policial","misteriosa","reviravoltas"],
 "clima:emocao":["emocionante","memoria","relacoes"],
 "clima:magia":["fantasia","mundos-imaginarios"],
 "clima:reflexao":["contemplativa","intimista"],
 "genero:fantasia":["fantasia"],"genero:ficcao":["ficcao-cientifica"],"genero:suspense":["policial","reviravoltas"],"genero:drama":["intimista","contemplativa"],
 "explorar:asia":["lit-japonesa","lit-coreana"],"explorar:brasil":["lit-brasileira"],"explorar:classico":["classicos"],
 "explorar:estranho":["onirica","realismo-magico","perturbadora"],"explorar:mundo":["lit-africana","lit-latino-americana","lit-chinesa"],
 "ambiente:vila":["cotidiano","acolhedora"],"ambiente:cidade":["misteriosa","policial"],"ambiente:casa":["relacoes","memoria"],"ambiente:mundo":["mundos-imaginarios","fantasia"],
 "ritmo:rapido":["reviravoltas"],"ritmo:calmo":["ritmo-lento","contemplativa"],"ritmo:profundo":["intimista","contemplativa"],
 "tamanho:curto":["curto"]
};
const reservaGenero:Record<string,string[]>={"genero:romance":["romance"],"genero:real":["biografia","não ficção"],"genero:drama":["drama"],"genero:fantasia":["fantasia"],"genero:ficcao":["ficção científica"],"genero:suspense":["suspense"],"clima:conforto":["humor"],"clima:emocao":["drama"],"clima:tensao":["suspense"],"clima:magia":["fantasia"],"explorar:classico":["clássicos"]};
export function tamanhoDaBiblioteca(l:{paginas?:number},c:{min?:number;max?:number}):"exato"|"desconhecido"|"diferente"{
 if(c.min===undefined&&c.max===undefined)return "exato";
 if(!l.paginas||l.paginas<1)return "desconhecido";
 return (c.min===undefined||l.paginas>=c.min)&&(c.max===undefined||l.paginas<=c.max)?"exato":"diferente";
}
export function ordenarBiblioteca(lista:LivroBiblioteca[],c:{min?:number;max?:number}){
 const peso=(l:LivroBiblioteca)=>{const t=tamanhoDaBiblioteca(l,c);return (t==="exato"?0:t==="desconhecido"?1:2)*4+(l.origem==="web"?0:l.origem==="editorial"?1:2)};
 return [...lista].sort((a,b)=>peso(a)-peso(b));
}
/** Reserva editorial já existente. Mantém o critério principal; usa os demais apenas para ordenar. */
export function reservaBiblioteca(rs:Resposta[],excluir:ReadonlySet<string>):LivroBiblioteca[]{
 const principal=rs.find(r=>["clima","genero","explorar"].includes(r.pergunta));
 const chave=principal?principal.pergunta+":"+principal.opcao:"";
 const ids=IDS[chave]??[];
 const secundarios=new Set(rs.filter(r=>r!==principal).flatMap(r=>IDS[r.pergunta+":"+r.opcao]??[]));
 const obras=ids.flatMap(id=>CURADORIA_FIXA[id]??[]);
 const gs=reservaGenero[chave]??[];
 const reserva=RESERVA.filter(l=>gs.some(g=>l.generos.includes(g)));
 const extras=rs.flatMap(r=>IDS[r.pergunta+":"+r.opcao]??[]).flatMap(id=>CURADORIA_FIXA[id]??[]);
 const base=principal?[...obras,...reserva]:[...extras,...(CURADORIA_FIXA.classicos??[]),...RESERVA];
 const score=(l:{titulo:string})=>[...secundarios].filter(id=>(CURADORIA_FIXA[id]??[]).some(o=>chaveTitulo(o.titulo)===chaveTitulo(l.titulo))).length;
 const ordenados=[...base].sort((a,b)=>score(b)-score(a));
 // livrosDaCuradoria mantém ids/capas já cadastrados; sem inventar metadados.
 const encontrados=livrosDaCuradoria(ordenados,excluir).map(l=>({...l,origem:"editorial" as const}));
 return ordenarBiblioteca(encontrados,criterios(rs));
}
