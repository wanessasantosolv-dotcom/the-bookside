import {categoriasDoCaminho,nomesDaTaxonomia} from "@/lib/categorias-literarias";

const norm=(s:string)=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().trim();
export function categoriaTecnica(s?:string|null):boolean{
 if(typeof s !== "string" || !s.trim())return true;
 const t=norm(s);
 return /^(?:nyt|isbn|issn|oclc|lccn|olid|openlibrary|goodreads|librarything|wikidata|subject|list|award|series|reading[_ -]level)\s*[:=]/i.test(t)|| /(?:https?:\/\/|www\.|=|\b\d{4}-\d{2}-\d{2}\b|\b(?:best[- ]?sellers?|best seller list|new york times)\b)/i.test(t)||/^[\d\s-]+$/.test(t);
}
const extras:Record<string,string>={"fiction":"ficção geral","ficcao":"ficção geral","ficcao geral":"ficção geral","fiction general":"ficção geral","romance":"romance","literatura":"literatura","literature":"literatura","literatura brasileira":"literatura brasileira","brazilian literature":"literatura brasileira","young adult fiction":"jovem adulto","young adult":"jovem adulto","jovem adulto":"jovem adulto","ficcao jovem adulto":"ficção jovem adulto","juvenile fiction":"infantojuvenil","juvenile nonfiction":"infantojuvenil","infantojuvenil":"infantojuvenil","infantil":"infantil","ficcao juvenil":"ficção juvenil","distopia":"ficção distópica","history":"história","historia":"história","biography":"biografia","biography & autobiography":"biografia","biografia":"biografia","autobiography":"autobiografia","autobiografia":"autobiografia","memoirs":"memórias","memorias":"memórias","self-help":"autoajuda","autoajuda":"autoajuda","true crime":"crimes reais","crimes reais":"crimes reais","philosophy":"filosofia","filosofia":"filosofia","psychology":"psicologia","psicologia":"psicologia","religion":"religião","religiao":"religião","science":"ciência","ciencia":"ciência","social science":"ciências sociais","ciencias sociais":"ciências sociais","political science":"política","politica":"política","humor":"humor","essays":"ensaios","ensaios":"ensaios","teatro":"teatro","plays":"teatro","espiritualidade":"espiritualidade","familia e relacoes":"família e relações","idiomas":"idiomas","viagem":"viagem","natureza":"natureza","guerra":"guerra","amizade":"amizade","luto":"luto","segredos de familia":"segredos de família","independencia politica":"independência política"};
const nomes=new Map(nomesDaTaxonomia.map(n=>[norm(n),n]));
export function generoSeguro(s?:string|null):string|undefined{
 if(!s||categoriaTecnica(s))return undefined;
 const n=norm(s);
 const direto=nomes.get(n)??extras[n];
 if(direto)return direto.toLowerCase();
 const caminho=categoriasDoCaminho(s);
 return caminho.length?caminho[caminho.length-1].toLowerCase():undefined;
}
/** O que a pessoa digitou no editor vale mesmo fora da lista; só o lixo de catálogo continua de fora. */
export function generoDoLeitor(s?:string|null):string|undefined{
 return generoSeguro(s)??(!s||categoriaTecnica(s)?undefined:s.trim().slice(0,48).toLocaleLowerCase("pt-BR"));
}
const generico=new Set(["ficção geral","literatura","romance","jovem adulto","infantojuvenil","ficção literária","clássicos"]);
export function generosSeguros(categorias:readonly string[]=[]):string[]{
 const lista=[...new Set((Array.isArray(categorias) ? categorias : []).map(generoSeguro).filter((g):g is string=>!!g))];
 return [...lista.filter(g=>!generico.has(g)),...lista.filter(g=>generico.has(g))];
}
function doLeitor(lista:readonly string[]):string[]{
 const nomes=(Array.isArray(lista)?lista:[]).map(generoDoLeitor).filter((g):g is string=>!!g);
 return [...nomes.filter(g=>!generico.has(g)),...nomes.filter(g=>generico.has(g))];
}
type DadosGenero={genero?:string;categorias?:string[];classificacao?:{genero:string;secundarios?:string[]}};
export function generosValidosDoLivro(l:DadosGenero):string[]{
 const manual=generoDoLeitor(l.classificacao?.genero);
 const automaticos=generosSeguros([...(l.genero?[l.genero]:[]),...(Array.isArray(l.categorias) ? l.categorias : [])]);
 if(manual)return [...new Set([manual,...(l.classificacao?.secundarios===undefined?automaticos:doLeitor(l.classificacao.secundarios))])];
 return automaticos;
}
