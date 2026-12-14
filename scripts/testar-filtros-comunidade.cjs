const {test}=require("node:test");
const assert=require("node:assert/strict");
const {atendeFiltro,normalizarFiltro,filtroValido,FILTROS_COMUNIDADE}=require("../src/lib/filtros-comunidade.ts");
const a=(tipo,pedido)=>({tipo,livro:{pedido}});
test("publicações reúne posts livres, enquetes e indicações",()=>{
 for(const pedido of [undefined,null,"enquete","indicacao"]) {
   assert.equal(atendeFiltro(a("post",pedido),"publicacoes"),true);
   for(const filtro of ["leituras","resenhas","trechos"]) assert.equal(atendeFiltro(a("post",pedido),filtro),false);
 }
 assert.equal(atendeFiltro(a("trecho"),"publicacoes"),false);
 assert.equal(atendeFiltro(a("ficha"),"publicacoes"),false);
});
test("leituras, resenhas e trechos são separados",()=>{
 for(const t of ["comecou","terminou","progresso","quer","clube"]) assert.equal(atendeFiltro(a(t),"leituras"),true);
 for(const t of ["avaliou","ficha"]) assert.equal(atendeFiltro(a(t),"resenhas"),true);
 assert.equal(atendeFiltro(a("trecho"),"trechos"),true);
 assert.equal(atendeFiltro(a("ficha"),"leituras"),false);
 assert.equal(atendeFiltro(a("progresso"),"resenhas"),false);
});
test("quatro categorias mais todas; restaura filtros antigos na categoria agrupada",()=>{
 assert.deepEqual(FILTROS_COMUNIDADE.map(f=>f.id),["todas","publicacoes","leituras","resenhas","trechos"]);
 for(const f of FILTROS_COMUNIDADE) {
   assert.equal(filtroValido(f.id),true);
   assert.equal(normalizarFiltro(f.id),f.id);
 }
 for(const f of ["indicacoes","enquetes"]) {
   assert.equal(filtroValido(f),false);
   assert.equal(normalizarFiltro(f),"publicacoes");
 }
 assert.equal(normalizarFiltro("invalido"),"todas");
 assert.equal(normalizarFiltro(undefined),"todas");
 assert.equal(atendeFiltro(a("post","enquete"),"todas"),true);
});
