const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const { test } = require("node:test");
const ts = require("typescript");
const raiz = path.join(__dirname, "../src");
const resolver = Module._resolveFilename;
Module._resolveFilename = function (id, ...args) {
  return resolver.call(this, id.startsWith("@/") ? path.join(raiz, id.slice(2)) : id, ...args);
};
require.extensions[".ts"] = (modulo, arquivo) => {
  modulo._compile(ts.transpileModule(fs.readFileSync(arquivo, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText, arquivo);
};
const { celebrarAndamento, celebrar, useCelebracao } = require("../src/lib/celebrar.ts");
const limpar = () => useCelebracao.setState({atual: null, pendentes: []});
const livro = {id:"pages", titulo:"Teste", autor:"Autora", status:"lendo", paginas:200, iniciadoEm:"2026-12-14"};
test("avanço de páginas e marco usam dados reais",()=>{
  limpar();
  celebrarAndamento({...livro,paginaAtual:80},{...livro,paginaAtual:112});
  const a=useCelebracao.getState().atual;
  assert.equal(a.chamada,"+32 páginas");
  assert.equal(a.percentualAnterior,40);
  assert.equal(a.percentual,56);
  assert.equal(a.marco,50);
});
test("áudio e capítulos não são tratados como páginas",()=>{
  limpar();
  const a={...livro,id:"audio",formato:"audio",unidadeProgresso:"tempo",duracaoAudio:100};
  celebrarAndamento({...a,minutosOuvidos:15},{...a,minutosOuvidos:25});
  assert.equal(useCelebracao.getState().atual.chamada,"+10 minutos");
  limpar();
  const c={...livro,id:"cap",unidadeProgresso:"capitulo",totalCapitulos:20};
  celebrarAndamento({...c,capituloAtual:7},{...c,capituloAtual:8});
  assert.equal(useCelebracao.getState().atual.chamada,"+1 capítulo");
});
test("sem avanço não dispara nem inventa marco de porcentagem",()=>{
  limpar();
  celebrarAndamento({...livro,paginaAtual:20},{...livro,paginaAtual:20});
  assert.equal(useCelebracao.getState().atual,null);
  const a={...livro,id:"change",paginas:200,paginaAtual:80};
  celebrarAndamento(a,{...a,paginas:100,paginaAtual:90});
  assert.equal(useCelebracao.getState().atual.marco,undefined);
});
test("dois desafios diferentes com mesmo nome e dois favoritos distintos não são descartados",()=>{
  limpar();
  celebrar({tipo:"desafio",titulo:"Mesma meta",desafioId:"d1"});
  celebrar({tipo:"desafio",titulo:"Mesma meta",desafioId:"d2"});
  celebrar({tipo:"favorito",titulo:"favorito",livroId:"f1"});
  celebrar({tipo:"favorito",titulo:"favorito",livroId:"f2"});
  assert.equal(useCelebracao.getState().pendentes.length,3);
  assert.equal(useCelebracao.getState().atual.desafioId,"d1");
});
