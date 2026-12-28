const {test}=require("node:test");
const assert=require("node:assert/strict");
const {atendeFiltro,normalizarFiltro,filtroValido,tipoDoFiltro,tagDe,GRUPOS_DE_TAGS}=require("../src/lib/filtros-comunidade.ts");
const a=(tipo,pedido)=>({tipo,livro:{pedido}});
const tags=GRUPOS_DE_TAGS.flatMap(g=>g.tags);
test("cada publicação atende só à sua tag",()=>{
 for(const tag of tags) {
   const pub=tag==="enquete"||tag==="indicacao"?a("post",tag):a(tag);
   assert.equal(tagDe(pub),tag);
   for(const filtro of tags) assert.equal(atendeFiltro(pub,filtro),filtro===tag);
   assert.equal(atendeFiltro(pub,"todas"),true);
 }
});
test("enquete e indicação são posts no banco",()=>{
 assert.equal(tipoDoFiltro("enquete"),"post");
 assert.equal(tipoDoFiltro("indicacao"),"post");
 assert.equal(tipoDoFiltro("quer"),"quer");
});
test("todas as tags valem como filtro; nomes antigos viram a tag mais próxima",()=>{
 for(const f of ["todas",...tags]) {assert.equal(filtroValido(f),true);assert.equal(normalizarFiltro(f),f);}
 for(const [antigo,novo] of [["publicacoes","post"],["resenhas","avaliou"],["trechos","trecho"],["enquetes","enquete"],["indicacoes","indicacao"],["leituras","todas"]]) {assert.equal(filtroValido(antigo),false);assert.equal(normalizarFiltro(antigo),novo);}
 assert.equal(normalizarFiltro("invalido"),"todas");
 assert.equal(normalizarFiltro(undefined),"todas");
});
