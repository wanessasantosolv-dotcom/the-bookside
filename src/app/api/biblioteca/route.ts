import {contaDaDescoberta,executarDescoberta,VERSAO_DESCOBERTA,type LivroDescoberto} from "@/lib/descoberta-servidor";
import {criterios,validarRespostas} from "@/lib/biblioteca-dialogo";

export const maxDuration=60;
type Livro=LivroDescoberto & {motivo?:string;fonte?:{titulo:string;url:string}};
const cache=new Map<string,{em:number;livros:Livro[]}>();
const limites=new Map<string,{em:number;n:number}>();

export async function POST(req:Request){
 const token=req.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
 const id=await contaDaDescoberta(token);
 if(!id)return Response.json({erro:"Entre na sua conta."},{status:401});
 const body=await req.json().catch(()=>null);
 const rs=validarRespostas(body?.respostas);
 if(!rs)return Response.json({erro:"Respostas inválidas."},{status:400});
 const c=criterios(rs),chave=JSON.stringify([VERSAO_DESCOBERTA,c]),agora=Date.now(),antigo=cache.get(chave);
 if(antigo&&agora-antigo.em<6*3600000)return Response.json({livros:antigo.livros,modo:"web"});
 const anterior=limites.get(id),n=anterior&&agora-anterior.em<3600000?anterior.n:0;
 if(n>=8)return Response.json({erro:"Limite de buscas por hora atingido."},{status:429});
 for(const [k,v] of limites)if(agora-v.em>=3600000)limites.delete(k);
 if(limites.size>=10000)return Response.json({erro:"Muitas buscas agora."},{status:429});
 limites.set(id,{em:n?anterior!.em:agora,n:n+1});
 // Mesmo motor do Descobrir: Gemini + Google Search, Tavily + Groq/Gemini.
 // Apenas critérios anônimos, sem dados da conta ou histórico.
 try{
 const r=await executarDescoberta({consulta:c.consulta,criterios:c.termos,contexto:"Selecionar obras literárias com edição em português; considerar o tamanho solicitado quando informado."},req.signal);
 const livros:Livro[]=r.resultados.filter(x=>x.pesquisaExterna&&x.fontes.length>0&&x.livro.capa).map(x=>({...x.livro,motivo:x.porque,fonte:{titulo:x.fontes[0].titulo,url:x.fontes[0].url}})).slice(0,12);
 if(livros.length&&!req.signal.aborted){
  if(cache.size>=200)cache.delete(cache.keys().next().value!);
  cache.set(chave,{em:Date.now(),livros});
 }
 return Response.json({livros,modo:livros.length?"web":"catalogo",diagnostico:r.diagnostico?.etapa??null,candidatos:r.medidas.candidatos,semEdicaoPt:r.medidas.semEdicaoPt});
 }catch{return Response.json({livros:[],modo:"catalogo",diagnostico:"pesquisa-falhou"});}
}
