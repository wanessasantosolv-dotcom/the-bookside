const assert=require("node:assert/strict"),fs=require("node:fs"),ts=require("typescript");
require.extensions[".ts"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const guarda={};global.localStorage={getItem:k=>guarda[k]??null,setItem:(k,v)=>{guarda[k]=v}};
const Module=require("node:module"),path=require("node:path"),acha=Module._resolveFilename;
Module._resolveFilename=function(r,...x){return acha.call(this,r.startsWith("@/")?path.join(__dirname,"../src",r.slice(2)):r,...x)};
const livros=[{titulo:"Livro novo",autor:"Autoria Nova"},{titulo:"Outro",autor:"Ninguém Sabe"},{titulo:"Hamnet",autor:"Maggie O'Farrell"}];
const falso=(nome,exp)=>{const p=require.resolve("../src/lib/"+nome+".ts");require.cache[p]={id:p,filename:p,loaded:true,exports:exp}};
falso("supabase",{supabase:{auth:{getSession:async()=>({data:{session:{access_token:"t"}}})}}});falso("perfil-store",{usePerfil:{getState:()=>({livros})}});
const {escolherAutoria,mesmoTitulo,primeiraAutoria,cidadania}=require("../src/lib/autoria.ts");
const {paisesDasAutoras}=require("../src/lib/nacionalidade.ts");
const c=(...ids)=>ids.map(id=>({mainsnak:{datavalue:{value:{id}}}}));
const gente=(pais,ocup,obra)=>({pais,claims:{P31:c("Q5"),P27:c(pais),P106:c(ocup),...(obra?{P800:c("Q1")}:{})}});
const BR="Q155",UK="Q145",US="Q30",ESC="Q36180",JOG="Q937857";
const e=(autor,l)=>escolherAutoria(autor,l)?.pais??null;
assert.equal(e("Ana Silva",[{nome:"Ana Silva",ent:gente(UK,JOG)},{nome:"Ana Silva",ent:gente(BR,ESC)}]),BR,"quem escreve ganha de quem joga");
assert.equal(e("Ana Silva",[{nome:"Ana Silva",ent:gente(UK,ESC)},{nome:"Ana Silva",ent:gente(BR,ESC)}]),null,"na dúvida, sem país");
assert.equal(e("Stephen King",[{nome:"Stephen King",ent:gente(US,ESC,true)},{nome:"Stephen King",ent:gente(UK,ESC)}]),US,"a que tem obra conhecida");
assert.equal(e("gabriel garcia marquez",[{nome:"Gabriel García Márquez",ent:gente("Q739",ESC)}]),"Q739","acento não atrapalha");
assert.equal(e("Ian Fra",[{nome:"Ian Fraser",ent:gente(UK,JOG)}]),null,"nome parecido de quem não escreve não vale");
assert.equal(e("Rita Lee",[{nome:"Rita Lee",ent:gente(BR,"Q177220")}]),BR,"artista que publicou livro");
assert(mesmoTitulo("Cartografia para caminhos incertos (Vencedor Jabuti 2026)","Cartografia para Caminhos Incertos"));
assert(!mesmoTitulo("It","Itinerário"));assert.equal(primeiraAutoria("Ana Silva, Bia Souza"),"Ana Silva");assert.equal(primeiraAutoria("Elena Ferrante"),"Elena Ferrante");
assert.equal(cidadania({claims:{P27:[{rank:"preferred",...c("A")[0]},{rank:"normal",...c("B")[0]}]}}),"A");
(async()=>{
  let pedidos=0;global.fetch=async()=>{pedidos++;throw new Error("sem rede")};
  const r=await paisesDasAutoras(["ian fraser","Ian Fraser"]);
  assert.equal(r["ian fraser"].codigo,"BR");assert.equal(pedidos,0);
  const ia=[];global.fetch=async(u,o)=>{
    if(String(u).startsWith("/api/autoria")){const q=new URL(u,"http://x").searchParams;if(q.get("autor")==="Maggie O'Farrell"){assert.equal(q.get("titulo"),"Hamnet");return{ok:true,json:async()=>({pais:{nome:"Irlanda",codigo:"IE"}})}}return{ok:true,json:async()=>({pais:null})}}
    ia.push(JSON.parse(o.body).livros);return{ok:true,json:async()=>({paises:{"Autoria Nova":{nome:"Brasil",codigo:"BR"},"Ninguém Sabe":null}})}};
  const q=await paisesDasAutoras(["Autoria Nova","Ninguém Sabe","Maggie O'Farrell"]);
  assert.equal(q["maggie o'farrell"].codigo,"IE");assert.equal(q["autoria nova"].codigo,"BR");assert.equal(q["ninguém sabe"],null);
  assert.equal(ia.length,1);assert.equal(ia[0].length,2);
  await paisesDasAutoras(["Autoria Nova","Ninguém Sabe"]);assert.equal(ia.length,1,"não pergunta de novo");
  console.log("OK: país de quem escreveu, com nomes iguais.");
})();
