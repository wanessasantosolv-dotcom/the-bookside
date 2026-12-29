const assert = require("node:assert/strict");
const test = require("node:test");
const ts = require("typescript");
const fs = require("node:fs");
require.extensions[".ts"] = (modulo, arquivo) => {
  modulo._compile(ts.transpileModule(fs.readFileSync(arquivo, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, arquivo);
};
const { destinoDoPerfil } = require("../src/lib/onboarding.ts");
test("quem não terminou o cadastro volta para o passo que falta", () => {
  assert.equal(destinoDoPerfil({ onboardingConcluido: false }), "/criar-perfil/nome");
  assert.equal(destinoDoPerfil({ onboardingConcluido: true }), "/inicio");
});
test("as telas dos vídeos das boas-vindas existem", () => {
  const fonte = fs.readFileSync("src/components/boasvindas/filmes.ts", "utf8");
  const telas = new Set([...fonte.matchAll(/q\("([a-z]\d+)"/g)].map(m => m[1]));
  for (let i = 0; i < 17; i++) telas.add(`l2${String(i).padStart(2, "0")}`);
  assert(telas.size > 40);
  for (const t of telas) assert(fs.existsSync(`public/boas-vindas/${t}.webp`), t);
  const livros = fs.readFileSync("src/components/boasvindas/livros.ts", "utf8");
  for (const [, arquivo] of livros.matchAll(/\["([a-z0-9-]+--[a-z0-9-]+)"/g)) assert(fs.existsSync(`public/capas-semana/${arquivo}.webp`), arquivo);
});
