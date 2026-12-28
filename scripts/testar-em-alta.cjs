const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const raiz = path.join(__dirname, "../src");
const resolver = Module._resolveFilename;
Module._resolveFilename = function (id, ...args) {
  return resolver.call(this, id.startsWith("@/") ? path.join(raiz, id.slice(2)) : id, ...args);
};
require.extensions[".ts"] = (modulo, arquivo) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(arquivo, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  modulo._compile(outputText, arquivo);
};
const { painelEmAlta } = require("../src/lib/em-alta.ts");

const agora = Date.parse("2026-12-28T12:00:00Z");
let n = 0;
const a = (autor, titulo, dias, extra = {}) => ({
  id: "a" + n++, autor, tipo: "comecou", livro: { id: titulo, titulo, autor: "x" }, nota: null, texto: null,
  clube_id: null, criado_em: new Date(agora - dias * 86_400_000).toISOString(), curtidas: [], comentarios: [], ...extra,
});

test("conta pessoas, não publicações, e respeita o período", () => {
  const lista = [a("ana", "Duna", 1), a("ana", "Duna", 2), a("ana", "Duna", 3), a("bia", "Emma", 1), a("caio", "Emma", 2), a("davi", "Antigo", 20)];
  const semana = painelEmAlta(lista, 7, agora).livros;
  assert.deepEqual(semana.map((l) => [l.livro.titulo, l.gente.length]), [["Emma", 2], ["Duna", 1]]);
  assert.equal(painelEmAlta(lista, 30, agora).livros.length, 3);
});

test("a nota é a mais recente de cada pessoa", () => {
  const lista = [a("ana", "Duna", 3, { nota: 1 }), a("ana", "Duna", 1, { nota: 5 }), a("bia", "Duna", 2, { nota: 4 })];
  assert.equal(painelEmAlta(lista, 7, agora).livros[0].nota, 4.5);
});

test("clube e spoiler ficam de fora; a resenha mais curtida vem primeiro", () => {
  const r = { tipo: "avaliou", texto: "boa" };
  const lista = [
    a("ana", "Duna", 1, r),
    a("bia", "Emma", 2, { ...r, curtidas: [{ autor: "caio" }] }),
    a("caio", "Duna", 1, { ...r, pagina: 30 }),
    a("davi", "Duna", 1, { ...r, texto: "[p:30] morre" }),
    a("eva", "Segredo", 1, { ...r, clube_id: "c" }),
  ];
  const p = painelEmAlta(lista, 7, agora);
  assert.deepEqual(p.resenhas.map((x) => x.autor), ["bia", "ana"]);
  assert.ok(!p.livros.some((l) => l.livro.titulo === "Segredo"));
});
