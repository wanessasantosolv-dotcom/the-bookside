import type {LivroDoClube,Ficha,Encontro} from "@/lib/clubes";
export const mesLocal=(d:Date)=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
export function mesDoRegistro(s:string|null|undefined){if(!s)return null;const d=new Date(s.length===10?s+"T12:00:00":s);return Number.isFinite(d.getTime())?mesLocal(d):null}
export function revistaDoMes(livros:LivroDoClube[],fichas:Ficha[],encontros:Encontro[],mes:string,agora=new Date()){
 const lidos=livros.filter(l=>l.estado==="lido"&&mesDoRegistro(l.encerrado_em)===mes&&!!l.encerrado_em&&new Date(l.encerrado_em.length===10?l.encerrado_em+"T00:00:00":l.encerrado_em)<=agora).sort((a,b)=>(b.encerrado_em??"").localeCompare(a.encerrado_em??""));
 const ids=new Set(lidos.map(l=>l.id)),fs=fichas.filter(f=>ids.has(f.clube_livro_id));
 const notas=fs.filter(f=>typeof f.nota==="number"&&f.nota>0&&f.nota<=5).map(f=>f.nota!);
 const media=notas.length?notas.reduce((a,b)=>a+b,0)/notas.length:null;
 const paginas=lidos.reduce((n,l)=>n+(l.livro.paginas&&l.livro.paginas>0?l.livro.paginas:0),0);
 const comPaginas=lidos.filter(l=>!!l.livro.paginas&&l.livro.paginas>0).length;
 const avaliados=lidos.map(l=>{const ns=fs.filter(f=>f.clube_livro_id===l.id&&typeof f.nota==="number"&&f.nota>0&&f.nota<=5).map(f=>f.nota!);return {l,nota:ns.length?ns.reduce((a,b)=>a+b,0)/ns.length:null,n:ns.length}}).filter(x=>x.nota!==null);
 const maior=avaliados.length?Math.max(...avaliados.map(x=>x.nota!)):null;
 const favoritos=avaliados.filter(x=>x.nota===maior);
 return {lidos,fs,notas,media,paginas,comPaginas,favoritos,encontros:encontros.filter(e=>mesDoRegistro(e.quando)===mes).sort((a,b)=>a.quando.localeCompare(b.quando))};
}
