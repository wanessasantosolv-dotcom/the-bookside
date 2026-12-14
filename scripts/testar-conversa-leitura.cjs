const { test } = require("node:test");
const assert = require("node:assert/strict");
const { topicosDaConversa, agruparBloqueadas, ordenarRespostas } = require("../src/lib/conversa.ts");

test("agrupa respostas e réplicas de uma conversa grande sem misturar tópicos", () => {
  const raiz = {id:"a"};
  const outra = {id:"b"};
  const itens = [raiz, outra, ...Array.from({length:100},(_,i)=>({id:"r"+i,resposta_a:i ? "r"+(i-1) : "a"}))];
  const resultado = topicosDaConversa(itens);
  assert.equal(resultado.length,2);
  assert.equal(resultado[0].respostas.length,100);
  assert.equal(resultado[1].raiz.id,"b");
});
test("respostas sem pai visível e ciclos não desaparecem", () => {
  const itens = [{id:"a",resposta_a:"oculto"},{id:"b",resposta_a:"c"},{id:"c",resposta_a:"b"}];
  const grupos = topicosDaConversa(itens);
  assert.equal(grupos.reduce((n,g)=>n+1+g.respostas.length,0),3);
  assert.equal(ordenarRespostas(itens).length,3);
});
test("bloqueios agrupados por página, do mais próximo para o mais distante", () => {
  assert.deepEqual(agruparBloqueadas([{pagina:100,quantas:2},{pagina:50,quantas:1},{pagina:100,quantas:3},{pagina:0,quantas:4},{pagina:20,quantas:0}]),[{pagina:50,quantas:1},{pagina:100,quantas:5}]);
});
