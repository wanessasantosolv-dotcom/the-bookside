const assert = require("node:assert/strict");
const test = require("node:test");
const ts = require("typescript");
const fs = require("node:fs");
require.extensions[".ts"] = (modulo, arquivo) => {
  modulo._compile(ts.transpileModule(fs.readFileSync(arquivo, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, arquivo);
};
const { selecionarSugestoes } = require("../src/lib/sugestoes-cadastro.ts");
const { destinoDoPerfil } = require("../src/lib/onboarding.ts");
test("seleção varia por perfil e prioriza os gêneros escolhidos", () => {
  const suspense = selecionarSugestoes(["suspense"], "ana").slice(0, 6);
  assert(suspense.every(l => l.generos.includes("suspense")));
  const romance = selecionarSugestoes(["romance"], "ana").slice(0, 6);
  assert(romance.every(l => l.generos.includes("romance")));
  assert.notDeepEqual(suspense, romance);
  assert.notDeepEqual(selecionarSugestoes([], "ana").slice(0, 6), selecionarSugestoes([], "beatriz").slice(0, 6));
  assert.deepEqual(selecionarSugestoes([], "ana"), selecionarSugestoes([], "ana"));
});
test("lista diversifica gostos, não repete livros e permite novas rodadas", () => {
  const lista = selecionarSugestoes(["romance", "fantasia"], "ana", ["Torto Arado"]);
  assert(lista[0].generos.includes("romance"));
  assert(lista[1].generos.includes("fantasia"));
  assert.equal(new Set(lista.map(l => l.titulo)).size, lista.length);
  assert(!lista.some(l => l.titulo === "Torto Arado"));
  assert(lista.length > 12);
});
test("retomada do cadastro mantém a etapa de dados obrigatórios", () => {
  const p = { onboardingConcluido: false, nome: "Ana", usuario: "ana", tratamento: null };
  assert.equal(destinoDoPerfil(p), "/criar-perfil/dados");
  assert.equal(destinoDoPerfil({...p, tratamento:"f"}), "/criar-perfil/objetivo");
  assert.equal(destinoDoPerfil({...p, onboardingConcluido:true}), "/inicio");
});
