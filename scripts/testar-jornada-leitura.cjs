const test = require("node:test");
const assert = require("node:assert/strict");
// The model has type-only imports, so Node can load it directly. The TypeScript
// transpiler fallback lets older versions of Node used by contributors run it too.
try {
  const ts = require("typescript"), fs = require("fs");
  require.extensions[".ts"] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
} catch {}
const { mesmaObra, paginaNaEdicao, dadosDaEntrada, temAvanco, dadosDeVoltaAoQuero, podeRetirarSemAbandono, mudancaDeProgresso, paginasCorrigidas } = require("../src/lib/jornada-leitura.ts");
const obra = { id: "edicao-a", titulo: "O livro", autor: "Autora", paginas: 200 };
const outraEdicao = { ...obra, id: "edicao-b", paginas: 300 };
const pessoal = (dados) => ({ ...obra, ...dados });
test("entrar em grupo público, privado ou clube inscreve sem simular início", () => {
  assert.deepEqual(dadosDaEntrada(undefined,obra),{status:"lendo",paginas:200,paginaAtual:0});
  assert.deepEqual(dadosDaEntrada(pessoal({status:"quero"}),obra),{status:"lendo",paginas:200});
});
test("mesmo livro em outro grupo não gera novo progresso ou início", () => {
  assert.ok(mesmaObra(obra,outraEdicao));
  assert.equal(dadosDaEntrada(pessoal({status:"lendo",paginaAtual:57}),outraEdicao),null);
});
test("títulos iguais de autores diferentes não vinculam leituras", () => {
  assert.equal(mesmaObra(obra,{...outraEdicao,autor:"Outra autora"}),false);
  assert.equal(mesmaObra(obra,{...outraEdicao,autor:""}),false);
});
test("IDs alternativos vinculam a ficha consolidada", () => {
  assert.ok(mesmaObra({...obra,idsAlternativos:["outro-id"]},{id:"outro-id",titulo:"Outro título",autor:"Outra grafia"}));
});
test("conversão de edição conserva percentual e limita páginas", () => {
  assert.equal(paginaNaEdicao(100,200,300),150);
  assert.equal(paginaNaEdicao(500,200,300),300);
  assert.equal(paginaNaEdicao(50,undefined,300),50);
});
test("recuperar o progresso remoto sem reduzir o local", () => {
  const local=pessoal({status:"lendo",paginaAtual:100,iniciadoEm:"2026-12-01"});
  assert.deepEqual(dadosDaEntrada(local,outraEdicao,false,180),{status:"lendo",paginas:200,paginaAtual:120});
  assert.equal(dadosDaEntrada(local,outraEdicao,false,80),null);
});
test("pausa e abandono não são anulados pela atualização automática", () => {
  for (const status of ["pausado","abandonado"]) {
    const atual=pessoal({status,paginaAtual:66,iniciadoEm:"2026-12-01"});
    assert.equal(dadosDaEntrada(atual,obra),null);
    assert.deepEqual(dadosDaEntrada(atual,obra,true),{status:"lendo",paginas:200});
  }
});
test("voltar explicitamente para Quero ler permanece ao recarregar", () => {
 const atual=pessoal({status:"quero",historicoStatus:[{de:"lendo",para:"quero",em:"2026-12-01"}]});
 assert.equal(dadosDaEntrada(atual,obra),null);
 assert.equal(dadosDaEntrada(atual,obra,true)?.status,"lendo");
});
test("entrar em novo grupo não conclui nem reinicia livro já lido", () => {
  assert.equal(dadosDaEntrada(pessoal({status:"lido",lidoEm:"2025-12-01",paginaAtual:200}),obra,true),null);
});
test("inscrição e mudança de capa não disparam sincronização de progresso", () => {
  const a=pessoal({status:"lendo",paginaAtual:0});
  assert.equal(mudancaDeProgresso(undefined,a),false);
  assert.equal(mudancaDeProgresso(a,{...a,capa:"nova"}),false);
});
test("registro e correção do progresso são sincronizados", () => {
 const a=pessoal({status:"lendo",paginaAtual:20});
 assert.equal(mudancaDeProgresso(a,{...a,paginaAtual:30}),true);
 assert.equal(mudancaDeProgresso(a,{...a,paginaAtual:0}),true);
 assert.equal(mudancaDeProgresso(a,{...a,status:"pausado"}),false);
});
test("a conclusão única deve alimentar os contextos; repetição não conta outra vez", () => {
 const a=pessoal({status:"lendo",paginaAtual:190}),b={...a,status:"lido",paginaAtual:200,lidoEm:"2026-12-14"};
 assert.equal(mudancaDeProgresso(a,b),true);
 assert.equal(mudancaDeProgresso(b,{...b}),false);
});
test("capítulo, percentual e áudio contam como progresso real", () => {
 for(const dado of [{capituloAtual:3},{percentualAtual:5},{minutosOuvidos:20}]) assert.equal(temAvanco(dado),true);
 assert.equal(temAvanco({paginaAtual:0}),false);
});

test("retirar leitura inscrita sem abandonar limpa início indevido e não volta por sincronização", () => {
 const l = pessoal({status:"lendo",paginaAtual:0,iniciadoEm:"2026-12-10",resenha:"uma nota"});
 const dados = dadosDeVoltaAoQuero(l);
 assert.deepEqual(dados,{status:"quero",iniciadoEm:undefined,paradoEm:undefined});
 const salvo = {...l,...dados,historicoStatus:[{de:"lendo",para:"quero",em:"2026-12-14"}]};
 assert.equal(salvo.resenha,"uma nota"); assert.equal(dadosDaEntrada(salvo,outraEdicao),null);
 assert.equal(mudancaDeProgresso(l,salvo),false);
 assert.equal(dadosDaEntrada(salvo,obra,true)?.status,"lendo");
});
test("não oferece retirar sem abandono quando há leitura real ou conclusão", () => {
 for (const dados of [{paginaAtual:2},{capituloAtual:1},{minutosOuvidos:1},{percentualAtual:1},{diasLeitura:["2026-12-01"]},{sessoes:[{em:"2026-12-01",minutos:3}]},{status:"lido"},{lidoEm:"2026-12-01"}]) {
   assert.equal(podeRetirarSemAbandono(pessoal({status:"lendo",...dados})),false);
   assert.equal(dadosDeVoltaAoQuero(pessoal({status:"lendo",...dados})),null);
 }
});
test("dá para diminuir as páginas de um livro que não está sendo lido", () => {
  assert.deepEqual(paginasCorrigidas(pessoal({status:"lido",paginaAtual:200}),180),{paginas:180,paginaAtual:180});
  assert.deepEqual(paginasCorrigidas(pessoal({status:"abandonado",paginaAtual:100}),80),{paginas:80,paginaAtual:40});
  assert.deepEqual(paginasCorrigidas(pessoal({status:"lido",paginaAtual:200}),250),{paginas:250});
  assert.deepEqual(paginasCorrigidas(pessoal({status:"lendo",paginaAtual:100}),80),{paginas:80});
});
