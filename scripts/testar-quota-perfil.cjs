const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const { chromium } = require("playwright-core");
const http = require("node:http");
const js = ts.transpileModule(fs.readFileSync("src/lib/perfil-storage.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
(async () => {
  const server = http.createServer((req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.end("<html><body></body></html>");
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    await page.addInitScript({ content: "var exports = {};\n" + js + "\nwindow.adapter = exports.armazenamentoPerfil; window.modulo = exports;" });
    const url = "http://127.0.0.1:" + server.address().port;
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.setItem("bookside-perfil-dono", "conta-a");
      localStorage.setItem("bookside-perfil", JSON.stringify({state:{nome:"antes",aparencia:"escuro"}}));
      localStorage.setItem("dados-nao-descartaveis", "x".repeat(4 * 1024 * 1024));
      // Confirma que a gravação antiga realmente excede a quota do Chromium.
      const valor = JSON.stringify({state:{nome:"depois",aparencia:"escuro",livros:[{id:"a",anotacao:"a".repeat(6*1024*1024)}]}});
      let quota = false;
      try { localStorage.setItem("bookside-perfil", valor); } catch(e) { quota = e.name === "QuotaExceededError"; }
      if (!quota) throw Error("não reproduziu quota real");
      window.adapter.setItem("bookside-perfil", valor);
    });
    await page.waitForFunction(() => !!JSON.parse(localStorage.getItem("bookside-perfil")).indexedDB);
    await page.reload();
    assert.equal(await page.evaluate(async () => JSON.parse(await window.adapter.getItem("bookside-perfil")).state.livros[0].anotacao.length), 6*1024*1024);
    assert.equal(await page.evaluate(() => localStorage.getItem("dados-nao-descartaveis").length), 4*1024*1024);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("bookside-perfil")).state.aparencia), "escuro");
    // Não hidrata a cópia de uma conta diferente.
    await page.evaluate(() => localStorage.setItem("bookside-perfil-dono", "conta-b"));
    assert.equal(await page.evaluate(() => window.adapter.getItem("bookside-perfil")), null);
    // Reset pequeno substitui a referência; novas sessões não herdam o perfil anterior.
    await page.evaluate(() => window.adapter.setItem("bookside-perfil", JSON.stringify({state:{nome:"outra"}})));
    await page.reload();
    assert.equal(await page.evaluate(async () => JSON.parse(await window.adapter.getItem("bookside-perfil")).state.nome), "outra");
    // IndexedDB bloqueado + quota real: não lança e mantém o último valor válido.
    await page.evaluate(() => {
      Object.defineProperty(window, "indexedDB", {get(){throw Error("bloqueado")}});
      window.adapter.setItem("bookside-perfil", JSON.stringify({state:{nome:"x".repeat(6*1024*1024)}}));
    });
    await page.waitForFunction(() => window.modulo.falhaArmazenamentoPerfil());
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("bookside-perfil")).state.nome), "outra");
    console.log("OK: quota real, persistência após recarregar, isolamento de contas, preservação de dados e fallback bloqueado.");
  } finally { await browser.close(); server.close(); }
})().catch(e => {console.error(e); process.exit(1);});
