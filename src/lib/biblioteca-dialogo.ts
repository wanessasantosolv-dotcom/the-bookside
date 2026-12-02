export type Escolha = {id:string; rotulo:string; busca:string; assunto?:string; max?:number; min?:number};
export type Pergunta = {id:string; texto:string; opcoes:Escolha[]};
const e=(id:string,rotulo:string,busca:string,assunto?:string):Escolha=>({id,rotulo,busca,assunto});
export const inicio: Pergunta={id:"inicio",texto:"Que leitura vamos procurar hoje?",opcoes:[
e("humor","Quero escolher pelo meu humor",""),e("genero","Já tenho um gênero em mente",""),e("explorar","Quero experimentar algo diferente",""),e("surpresa","Me surpreenda","")]};
const clima: Pergunta={id:"clima",texto:"Como você quer se sentir quando terminar o livro?",opcoes:[
e("conforto","Com o coração quentinho","ficção acolhedora cotidiana cozy","fiction"),e("tensao","Com frio na barriga","suspense psicológico mistério","fiction / thrillers"),e("emocao","Emocionada de verdade","ficção emocionante relações humanas","fiction"),e("magia","Como se estivesse em outro mundo","fantasia mundos mágicos","fiction / fantasy"),e("reflexao","Com muita coisa para pensar","ficção literária reflexiva","fiction / literary")]};
const genero: Pergunta={id:"genero",texto:"Qual prateleira devemos explorar?",opcoes:[
e("romance","Romance","romances histórias de amor","fiction / romance"),e("fantasia","Fantasia","fantasia","fiction / fantasy"),e("ficcao","Ficção científica","ficção científica","fiction / science fiction"),e("suspense","Suspense e mistério","suspense mistério","fiction / mystery & detective"),e("drama","Ficção contemporânea","ficção contemporânea literária","fiction / literary"),e("real","Histórias reais","memórias biografias histórias reais","biography & autobiography")]};
const explorar: Pergunta={id:"explorar",texto:"Para onde a gente vai desta vez?",opcoes:[
e("asia","Japão ou Coreia","literatura japonesa coreana traduzida","fiction"),e("brasil","Literatura brasileira","literatura brasileira contemporânea","fiction"),e("classico","Um clássico que nunca li","clássicos da literatura","fiction / classics"),e("estranho","Uma história fora do comum","ficção experimental estranha","fiction / literary"),e("mundo","Outra cultura","literatura mundial traduzida","fiction")]};
const ambiente: Pergunta={id:"ambiente",texto:"Qual cenário chama mais sua atenção?",opcoes:[
e("vila","Uma vila tranquila","pequenas cidades cotidiano"),e("cidade","Uma cidade cheia de segredos","mistérios urbanos"),e("casa","Uma casa com histórias de família","sagas familiares"),e("mundo","Um mundo impossível","mundos imaginários"),e("livre","Não tenho preferência","")]};
const ritmo: Pergunta={id:"ritmo",texto:"Como você quer que a leitura passe?",opcoes:[
e("rapido","Quero devorar o livro","narrativa envolvente ritmo rápido"),e("calmo","Quero ler sem pressa","narrativa contemplativa"),e("profundo","Quero algo que me desafie","narrativa complexa reflexiva"),e("livre","O ritmo não importa","")]};
const tamanho: Pergunta={id:"tamanho",texto:"Quanto tempo temos para essa leitura?",opcoes:[
{...e("curto","Uma tarde · até 200 páginas","livros curtos até 200 páginas"),max:200},
{...e("medio","Um fim de semana · 200 a 400 páginas","livros de 200 a 400 páginas"),min:200,max:400},
{...e("longo","Quero um livro longo","livros longos"),min:400},
e("livre","Qualquer tamanho","")]};
const perguntas=[inicio,clima,genero,explorar,ambiente,ritmo,tamanho];
export type Resposta={pergunta:string;opcao:string};
export function proxima(rs:Resposta[],variante=0):Pergunta|null{
 if(!rs.length)return inicio;
 const modo=rs[0].opcao;
 const plano=modo==="surpresa"?[tamanho]:modo==="genero"?[genero,ritmo,tamanho]:modo==="explorar"?[explorar,variante%2?ritmo:ambiente,tamanho]:[clima,variante%2?ritmo:ambiente,tamanho];
 return plano.find(p=>!rs.some(r=>r.pergunta===p.id))??null;
}
export function criterios(rs:Resposta[]){
 const opcoes=rs.flatMap(r=>{const p=perguntas.find(x=>x.id===r.pergunta);const o=p?.opcoes.find(x=>x.id===r.opcao);return o?[o]:[]});
 const termos=opcoes.map(o=>o.busca).filter(Boolean);
 const assunto=opcoes.find(o=>o.assunto)?.assunto??"fiction";
 const tamanho=opcoes.find(o=>o.min!==undefined||o.max!==undefined);
 return {termos,assunto,min:tamanho?.min,max:tamanho?.max,consulta:"indicações de livros publicados em português "+(termos.join(" ")||"ficção literária recomendada")};
}
export function validarRespostas(valor:unknown):Resposta[]|null{
 if(!Array.isArray(valor)||!valor.length||valor.length>4)return null;
 const rs:Resposta[]=[];
 for(const r of valor){if(!r||typeof r.pergunta!=="string"||typeof r.opcao!=="string"||rs.some(x=>x.pergunta===r.pergunta))return null;
 const p=perguntas.find(x=>x.id===r.pergunta);if(!p?.opcoes.some(x=>x.id===r.opcao))return null;rs.push({pergunta:r.pergunta,opcao:r.opcao});}
 if(rs[0].pergunta!=="inicio")return null;
 if(![0,1].some(v=>rs.every((r,i)=>proxima(rs.slice(0,i),v)?.id===r.pergunta)&&proxima(rs,v)===null))return null;
 return rs;
}
