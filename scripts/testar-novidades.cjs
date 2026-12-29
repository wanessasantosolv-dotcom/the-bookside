const {test}=require("node:test");
const assert=require("node:assert/strict");
const {categoriaDaNovidade,tipoDaNovidade,grupoDaNovidade,juntarCurtidas}=require("../src/lib/filtros-novidades.ts");
const item=(n)=>({id:"x",href:"",etiqueta:"",texto:"",quando:"2026-12-14T10:00:00Z",...n});
test("convites, clube e ler junto ficam em juntos",()=>{
  for (const n of [item({id:"j-123",href:"/co-read/123"}),item({id:"e-123",etiqueta:"Clube vinho",href:"/clubes/1"}),item({etiqueta:"ler junto",texto:"respondeu seu recado",href:"/co-read/1#recado-1"}),item({contexto:"juntos",etiqueta:"curtida",href:"/atividade/2"})]) assert.equal(categoriaDaNovidade(n),"juntos");
});
test("pessoas e interações sociais são distintas",()=>{
  assert.equal(categoriaDaNovidade(item({id:"s-1",href:"/u/leitor"})),"pessoas");
  assert.equal(categoriaDaNovidade(item({etiqueta:"menção",href:"/atividade/1"})),"interacoes");
  assert.equal(tipoDaNovidade(item({etiqueta:"ler junto",texto:"mencionou você no ler junto"})),"mencao");
});
test("agrupa por dia local, sem confundir ontem com anteriores",()=>{
  const agora=new Date(2026,11,14,12);
  assert.equal(grupoDaNovidade(new Date(2026,11,14,1).toISOString(),agora),"hoje");
  assert.equal(grupoDaNovidade(new Date(2026,11,13,23).toISOString(),agora),"ontem");
  assert.equal(grupoDaNovidade(new Date(2026,11,8,1).toISOString(),agora),"nos últimos 7 dias");
  assert.equal(grupoDaNovidade(new Date(2026,11,7,23).toISOString(),agora),"anteriores");
});

test("curtidas no mesmo lugar viram um aviso só, sem repetir pessoa",()=>{
  const c=(id,p,href="/atividade/1",curtido="sua leitura de Hamnet")=>({id,href,curtido,pessoa:{id:p}});
  const r=juntarCurtidas([c("1","vit"),{id:"m",href:"/atividade/1",pessoa:{id:"vit"}},c("2","ravena"),c("3","vit"),c("4","lia","/atividade/2")]);
  assert.deepEqual(r.map((x)=>[x.n.id,x.pessoas.map((p)=>p.id)]),[["1",["vit","ravena"]],["m",["vit"]],["4",["lia"]]]);
});
