const {test}=require("node:test");
const assert=require("node:assert/strict");
const {atendeFiltro,pedidoDoFiltro,filtroValido,FILTROS_COMUNIDADE}=require("../src/lib/filtros-comunidade.ts");
const a=(tipo,pedido)=>({tipo,livro:{pedido}});
test("publicações, enquetes e indicações não se misturam",()=>{
 assert.equal(atendeFiltro(a("post"),"publicacoes"),true);
 assert.equal(atendeFiltro(a("post","enquete"),"publicacoes"),false);
 assert.equal(atendeFiltro(a("post","indicacao"),"indicacoes"),true);
 assert.equal(atendeFiltro(a("post","enquete"),"enquetes"),true);
 assert.equal(pedidoDoFiltro("publicacoes"),null);
});
test("leituras, resenhas e trechos são separados",()=>{
 for(const t of ["comecou","terminou","progresso","quer","clube"]) assert.equal(atendeFiltro(a(t),"leituras"),true);
 for(const t of ["avaliou","ficha"]) assert.equal(atendeFiltro(a(t),"resenhas"),true);
 assert.equal(atendeFiltro(a("trecho"),"trechos"),true);
 assert.equal(atendeFiltro(a("ficha"),"leituras"),false);
 assert.equal(atendeFiltro(a("progresso"),"resenhas"),false);
});
test("todos os filtros são válidos e todas preserva qualquer tipo",()=>{
 for(const f of FILTROS_COMUNIDADE) assert.equal(filtroValido(f.id),true);
 assert.equal(filtroValido("invalido"),false);
 assert.equal(atendeFiltro(a("post","enquete"),"todas"),true);
});
