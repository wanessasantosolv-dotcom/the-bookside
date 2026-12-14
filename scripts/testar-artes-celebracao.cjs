const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const src = fs.readFileSync(path.join(__dirname, "../src/lib/artes-celebracao.ts"), "utf8");
const compiled = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const mod = { exports: {} };
new Function("exports", "module", compiled)(mod.exports, mod);
const { artesCelebracao, arteDaCelebracao } = mod.exports;
const ids = new Set();
for (const [momento, variantes] of Object.entries(artesCelebracao)) {
  for (const [i, id] of variantes.entries()) {
    ids.add(id);
    const url = arteDaCelebracao(momento, i);
    assert.equal(url, `/celebracoes/granuladas/${String(id).padStart(2, "0")}.webp`);
    const buf = fs.readFileSync(path.join(__dirname, "../public", url));
    assert.equal(buf.subarray(8,12).toString(), "WEBP");
    assert.ok(buf.length > 500);
  }
  assert.equal(arteDaCelebracao(momento, variantes.length), arteDaCelebracao(momento, 0));
}
assert.deepEqual([...ids].sort((a,b) => a-b), Array.from({length:24}, (_,i) => i+1));
console.log("24 artes presentes; categorias e ciclo de variantes verificados.");
