const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"), path=require("node:path"), Module=require("node:module"), ts=require("typescript");
const resolver=Module._resolveFilename;
Module._resolveFilename=function(id,...r){return resolver.call(this,id.startsWith("@/")?path.join(__dirname,"../src",id.slice(2)):id,...r);};
require.extensions[".ts"]=(m,arq)=>m._compile(ts.transpileModule(fs.readFileSync(arq,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,arq);
const {umaAvaliacaoPorLivro,avaliacaoDaEstante}=require("../src/lib/avaliacoes-publicadas.ts");
const a=(id,autor,titulo,dia,extra={})=>({id,autor,tipo:"avaliou",livro:{id:"l-"+titulo,titulo,autor:""},nota:4,texto:null,clube_id:null,criado_em:`2026-12-${dia}`,...extra});
test("mudar a nota não repete a avaliação: fica só a mais nova de cada livro",()=>{
 const lista=[a("3","lu","As vacas","28"),a("2","lu","As vacas","27"),a("1","lu","as vácas","26",{livro:{id:"outra",titulo:"as vácas",autor:""}}),a("4","bia","As vacas","20"),a("5","lu","Outro","10")];
 assert.deepEqual(umaAvaliacaoPorLivro(lista).map(x=>x.id),["3","4","5"]);
});
test("trechos, posts e o que é do clube não se juntam",()=>{
 const lista=[a("1","lu","X","28",{tipo:"trecho"}),a("2","lu","X","27",{tipo:"trecho"}),a("3","lu","X","26",{clube_id:"c"}),a("4","lu","X","25",{clube_id:"c"})];
 assert.equal(umaAvaliacaoPorLivro(lista).length,4);
});
test("a resenha escrita depois entra na avaliação que já existe",()=>{
 const p=a("1","eu","X","28");
 assert.deepEqual(avaliacaoDaEstante(p,[{id:"l-X",nota:5,resenha:" amei "}]),{nota:5,texto:"amei",spoiler:false});
 assert.equal(avaliacaoDaEstante(p,[{id:"l-X",nota:4}]),null);
 assert.equal(avaliacaoDaEstante(p,[{id:"l-X",nota:5,resenha:"a",oculto:true}]),null);
 assert.equal(avaliacaoDaEstante(p,[]),null);
});
