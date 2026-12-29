// Medição de uso em lotes e prazo da IA.
// node scripts/testar-segundo-plano.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const { test, mock, beforeEach } = require("node:test");

const raiz = path.join(__dirname, "../src");
const memoria = new Map();
global.localStorage = { getItem: (k) => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, String(v)), removeItem: (k) => memoria.delete(k) };
global.window = new EventTarget();
Object.defineProperty(global, "navigator", { value: { userAgent: "Android", maxTouchPoints: 1, onLine: true }, configurable: true });

let usuario = { id: "a" };
let envios = [];
let responder = () => ({ error: null });
const supabase = {
  from: (tabela) => ({ insert: (linhas) => { envios.push({ tabela, linhas }); return Promise.resolve(responder(linhas)); } }),
};
const load = Module._load;
Module._load = function (id, ...args) {
  if (id === "@/lib/supabase") return { supabase };
  if (id === "@/lib/nuvem") return { useNuvem: { getState: () => ({ usuario }) } };
  return load.call(this, id.startsWith("@/") ? path.join(raiz, id.slice(2)) : id, ...args);
};
require.extensions[".ts"] = (modulo, arquivo) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(arquivo, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  modulo._compile(outputText, arquivo);
};
const { registrarAnalytics, enviarAnalyticsPendente, mudarAnalytics } = require("../src/lib/analytics.ts");
const { prazoDaIA } = require("../src/lib/prazo-ia.ts");
const esperar = () => new Promise((ok) => setImmediate(ok));

beforeEach(() => { usuario = { id: "a" }; enviarAnalyticsPendente(); envios = []; memoria.clear(); responder = () => ({ error: null }); });

test("os eventos esperam e seguem juntos em dois minutos", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  registrarAnalytics("a", "s", "page_view", "inicio");
  registrarAnalytics("a", "s", "active_time", "inicio", 30);
  mock.timers.tick(119_000);
  assert.equal(envios.length, 0);
  mock.timers.tick(1_000);
  assert.equal(envios.length, 1);
  assert.deepEqual(envios[0].linhas.map((l) => [l.evento, l.segundos]), [["page_view", 0], ["active_time", 30]]);
  mock.timers.reset();
});

test("25 eventos não esperam o relógio", () => {
  for (let i = 0; i < 25; i++) registrarAnalytics("a", "s", "page_view", "inicio");
  assert.equal(envios.length, 1);
  assert.equal(envios[0].linhas.length, 25);
});

test("trocar de conta ou desligar a medição descarta o que esperava", () => {
  registrarAnalytics("a", "s", "page_view", "inicio");
  usuario = { id: "b" };
  enviarAnalyticsPendente();
  assert.equal(envios.length, 0);
  registrarAnalytics("b", "s", "page_view", "inicio");
  mudarAnalytics("b", false);
  mudarAnalytics("b", true);
  enviarAnalyticsPendente();
  assert.equal(envios.length, 0);
});

test("uma linha recusada não derruba as outras do lote", async () => {
  responder = (l) => (Array.isArray(l) ? { error: { code: "23514" } } : { error: null });
  registrarAnalytics("a", "s", "page_view", "inicio");
  registrarAnalytics("a", "s", "page_view", "livro");
  enviarAnalyticsPendente();
  await esperar();
  assert.deepEqual(envios.slice(1).map((e) => e.linhas.tela), ["inicio", "livro"]);
});

test("o Gemini sempre deixa dez segundos para a reserva", () => {
  assert.ok(prazoDaIA().gemini());
  assert.ok(prazoDaIA(Date.now() - 14_000).gemini());
  assert.equal(prazoDaIA(Date.now() - 16_000).gemini(), null);
  assert.equal(prazoDaIA(Date.now() - 16_000).reserva().aborted, false);
});
