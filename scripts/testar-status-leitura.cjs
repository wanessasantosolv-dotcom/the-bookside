const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const Module = require("module");
const ts = require("typescript");

const raiz = require("path").join(__dirname, "../src/");
const resolver = Module._resolveFilename;
Module._resolveFilename = function (pedido, ...resto) {
  return resolver.call(this, pedido.startsWith("@/") ? raiz + pedido.slice(2) : pedido, ...resto);
};
for (const ext of [".ts", ".tsx"])
  require.extensions[ext] = (modulo, arquivo) => {
    const { outputText } = ts.transpileModule(fs.readFileSync(arquivo, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX },
    });
    modulo._compile(outputText, arquivo);
  };
const guardado = {};
global.localStorage = { getItem: (k) => guardado[k] ?? null, setItem: (k, v) => (guardado[k] = v), removeItem: (k) => delete guardado[k] };

const { usePerfil } = require("../src/lib/perfil-store.ts");
const { leiturasConcluidas, concluidasNoAno } = require("../src/lib/leituras.ts");

const base = { id: "a", titulo: "A", autor: "B" };
const livro = () => usePerfil.getState().livros[0];
const editar = (dados) => usePerfil.getState().editarLivro(base, dados);
const lidoEm2025 = () => {
  usePerfil.setState({ livros: [] });
  editar({ status: "lido", iniciadoEm: "2025-03-01T15:00:00Z", lidoEm: "2025-03-20T15:00:00Z", nota: 4, paginas: 200, paginaAtual: 200 });
};

test("voltar a ler um livro lido guarda a leitura anterior", () => {
  lidoEm2025();
  editar({ status: "lendo", iniciadoEm: livro().iniciadoEm });
  assert.equal(livro().releituras.length, 1);
  assert.equal(livro().releituras[0].lidoEm, "2025-03-20T15:00:00Z");
  assert.equal(livro().releituras[0].nota, 4);
  assert.equal(livro().lidoEm, undefined);
  assert.equal(livro().paginaAtual, 0);
  assert.notEqual(livro().iniciadoEm, "2025-03-01T15:00:00Z");
  editar({ paginaAtual: 20 });
  assert.equal(livro().diasLeitura.length, 1);
  editar({ status: "lido", lidoEm: "2026-12-09T15:00:00Z" });
  assert.equal(leiturasConcluidas(usePerfil.getState().livros).length, 2);
  assert.equal(concluidasNoAno(usePerfil.getState().livros, 2025).length, 1);
});

test("passar por 'quero ler' antes de reler também não apaga a conclusão", () => {
  lidoEm2025();
  editar({ status: "quero" });
  editar({ status: "lendo" });
  assert.equal(livro().releituras.length, 1);
});

test("corrigir um 'lido' marcado sem querer não cria releitura", () => {
  lidoEm2025();
  editar({ status: "lendo", releituras: [], lidoEm: undefined });
  assert.equal(livro().releituras.length, 0);
  assert.equal(leiturasConcluidas(usePerfil.getState().livros).length, 0);
});

test("livro que já tinha voltado para lendo guarda a conclusão antiga ao terminar", () => {
  usePerfil.setState({ livros: [{ ...base, status: "lendo", lidoEm: "2025-03-20T15:00:00Z" }] });
  editar({ status: "lido", lidoEm: "2026-12-09T15:00:00Z" });
  assert.equal(livro().releituras.length, 1);
});

test("retomar um abandonado tira a marca de abandono", () => {
  usePerfil.setState({ livros: [] });
  editar({ status: "abandonado", reacao: "abandonei", paradoEm: "2026-11-01T12:00:00Z" });
  editar({ status: "lendo" });
  assert.equal(livro().reacao, undefined);
  assert.equal(livro().paradoEm, undefined);
  assert.equal(livro().releituras, undefined);
});
