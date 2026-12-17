const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const { test } = require("node:test");

const raiz = path.join(__dirname, "../src");
const memoria = new Map();
global.localStorage = {
  getItem: (k) => memoria.get(k) ?? null,
  setItem: (k, v) => memoria.set(k, String(v)),
  removeItem: (k) => memoria.delete(k),
};
let usuario = null;
const consultas = new Map();
const gravacoes = [];
const supabase = {
  from: () => {
    let id;
    const q = {
      select: () => q,
      eq: (_campo, valor) => { id = valor; return q; },
      order: () => q,
      limit: () => consultas.get(id) ?? Promise.resolve({ data: [] }),
      upsert: (dados) => { gravacoes.push(dados); return Promise.resolve({ data: null }); },
    };
    return q;
  },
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
const { selecionarContaEntrelinhas, useEntrelinhas } = require("../src/lib/entrelinhas-store.ts");
const { VERSAO, PERGUNTAS } = require("../src/lib/entrelinhas.ts");
const esperar = () => new Promise((ok) => setImmediate(ok));
const trocar = async (id) => { usuario = id ? { id } : null; selecionarContaEntrelinhas(id); await esperar(); };
const resultado = (carta, id) => ({ execucaoId: id, carta, afinidade: null, concluidaEm: "2026-12-01T00:00:00Z" });

test("cada login recupera só seu resultado; legado sem dono não é atribuído", async () => {
  localStorage.setItem("bookside-entrelinhas", JSON.stringify({ version: 1, state: { resultado: resultado("W", "legado"), execucao: null } }));
  await trocar("conta-a");
  assert.equal(useEntrelinhas.getState().resultado, null);
  useEntrelinhas.setState({ resultado: resultado("W", "a-privado") });
  useEntrelinhas.getState().iniciar();
  const a = useEntrelinhas.getState().execucao;
  assert.equal(gravacoes.at(-1).usuario_id, "conta-a");
  await trocar("conta-b");
  assert.equal(useEntrelinhas.getState().resultado, null);
  assert.equal(useEntrelinhas.getState().execucao, null);
  useEntrelinhas.setState({ resultado: resultado("C", "b-privado") });
  await trocar(null);
  assert.equal(useEntrelinhas.getState().resultado, null);
  await trocar("conta-a");
  assert.equal(useEntrelinhas.getState().resultado.execucaoId, "a-privado");
  assert.equal(useEntrelinhas.getState().execucao.id, a.id);
  await trocar("conta-b");
  assert.equal(useEntrelinhas.getState().resultado.execucaoId, "b-privado");
  assert.equal(useEntrelinhas.getState().execucao, null);
  assert.equal(JSON.parse(localStorage.getItem("bookside-entrelinhas")).state.resultado.execucaoId, "legado");
});

test("uma resposta atrasada da primeira conta não aparece na segunda", async () => {
  let responder;
  consultas.set("conta-c", new Promise((ok) => { responder = ok; }));
  await trocar("conta-c");
  await trocar("conta-d");
  responder({ data: [{ id: "c-remoto", versao: VERSAO, estado: "concluida", carta: "W", respostas: {}, concluida_em: "2026-12-01" }] });
  await esperar();
  assert.equal(useEntrelinhas.getState().resultado, null);
  assert.equal(useEntrelinhas.getState().execucao, null);
  consultas.set("conta-e", Promise.resolve({ data: [{ id: "e-remoto", versao: VERSAO, estado: "concluida", carta: "C", respostas: Object.fromEntries(PERGUNTAS.map(p => [p.id, p.alternativas[0].id])), concluida_em: "2026-12-01" }] }));
  await trocar("conta-e");
  assert.equal(useEntrelinhas.getState().resultado.execucaoId, "e-remoto");
});
