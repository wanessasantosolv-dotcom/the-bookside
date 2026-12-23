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
require.extensions[".ts"] = (modulo, arquivo) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(arquivo, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  modulo._compile(outputText, arquivo);
};

const { paginasDosLivros, repartirItens, linhasDe, leiturasDoAno, LINHAS_DA_PAGINA } = require("../src/lib/caderno.ts");

const ano = String(new Date().getFullYear());
const livro = (id, extra) => ({ id, titulo: id, autor: "x", status: "lido", lidoEm: `${ano}-03-10T12:00:00Z`, ...extra });
const paginas = (livros, prefs = {}) => paginasDosLivros({ livros, leituras: leiturasDoAno(livros, ano), prefs, ano });

test("só ganha página o livro com anotação, frase ou foto", () => {
  const livros = [livro("sem"), livro("nota"), livro("frase", { trechos: [{ texto: "uma frase" }] }), livro("foto")];
  const r = paginas(livros, { anotacoes: { nota: [{ id: "1", texto: "gostei" }] }, fotos: { foto: "x.jpg" } });
  assert.deepStrictEqual(r.map((f) => f.livro.id).sort(), ["foto", "frase", "nota"]);
});

test("livro em leitura com anotação também tem página", () => {
  const r = paginas([livro("l", { status: "lendo", lidoEm: undefined })], { anotacoes: { l: [{ id: "1", texto: "começo bom" }] } });
  assert.strictEqual(r.length, 1);
  assert.strictEqual(r[0].leitura, undefined);
});

test("anotações saem na ordem das páginas do livro", () => {
  const r = paginas([livro("a")], { anotacoes: { a: [{ id: "1", texto: "fim", pagina: 200 }, { id: "2", texto: "começo", pagina: 3 }, { id: "3", texto: "solta" }] } });
  assert.deepStrictEqual(r[0].itens.map((x) => x.texto), ["começo", "fim", "solta"]);
});

test("texto longo continua em outra folha sem perder palavra", () => {
  const texto = Array.from({ length: 220 }, (_, i) => `p${i}`).join(" ");
  const folhas = repartirItens([{ tipo: "nota", texto, pagina: 7 }]);
  assert.ok(folhas.length > 1);
  assert.strictEqual(folhas.flat().map((x) => x.texto).join(" "), texto);
  assert.ok(linhasDe(folhas[0][0].texto).length <= LINHAS_DA_PAGINA.primeira);
  assert.strictEqual(folhas.flat().filter((x) => x.pagina).length, 1);
});
