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

const { marcosDeSpoiler, marcosCoread } = require("../src/lib/conversa.ts");
test("marcos do spoiler agrupam por página e preservam o estado", () => {
  assert.deepEqual(marcosDeSpoiler([{pagina:120,quantas:1},{pagina:120,quantas:2}], [{pagina:70,quantas:1}]), [
    {pagina:70,quantas:1,bloqueado:false},{pagina:120,quantas:3,bloqueado:true}
  ]);
});
test("corrida do Ler junto não duplica contagem do servidor e não conta recados próprios", () => {
  const r = [{autor:"outra",pagina:120},{autor:"outra",pagina:120},{autor:"eu",pagina:120},{autor:"outra",pagina:210}];
  assert.deepEqual(marcosCoread(r,[{pagina:120,quantas:2},{pagina:210,quantas:3}],"eu",92), [
    {pagina:120,quantas:2,bloqueado:true},{pagina:210,quantas:3,bloqueado:true}
  ]);
  assert.deepEqual(marcosCoread(r,[{pagina:120,quantas:2},{pagina:210,quantas:3}],"eu",126), [
    {pagina:120,quantas:2,bloqueado:false},{pagina:210,quantas:3,bloqueado:true}
  ]);
  assert.equal(marcosCoread(r,[],"eu",Infinity).some(m=>m.bloqueado),false);
});
