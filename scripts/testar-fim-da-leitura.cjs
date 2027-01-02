// a data em que o clube terminou: a da última pessoa a terminar, nunca no futuro nem antes do começo
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const fonte = fs.readFileSync(require("node:path").join(__dirname, "../src/lib/clubes.ts"), "utf8");
const i = fonte.indexOf("export function fimDaLeitura"), j = fonte.indexOf("\n}\n", i) + 3;
const m = { exports: {} };
new Function("exports", ts.transpileModule(fonte.slice(i, j), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(m.exports);
const { fimDaLeitura } = m.exports;
const agora = new Date("2027-01-02T13:00:00");
const l = { id: "a", prazo: "2026-12-18", iniciado_em: "2026-11-15T15:00:00Z" };
const p = (dia, status = "terminei", clube_livro_id = "a") => ({ clube_livro_id, status, atualizado_em: `${dia}T15:00:00Z` });
assert.equal(fimDaLeitura(l, [p("2026-11-30"), p("2026-12-25"), p("2027-01-02", "lendo"), p("2027-01-01", "terminei", "outro")], agora), "2026-12-25");
assert.equal(fimDaLeitura(l, [], agora), "2026-12-18");
assert.equal(fimDaLeitura({ ...l, prazo: "2027-01-31" }, [], agora), "2027-01-02");
assert.equal(fimDaLeitura(l, [p("2026-10-01")], agora), "2026-11-15");
console.log("fim da leitura ok");
