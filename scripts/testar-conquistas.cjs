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


const { calcularSelosLiterarios, montarSeries, atualizarRegistro, serieDe, SERIES_NO_PERFIL_ALHEIO } = require("../src/lib/conquistas.ts");
const { mesclarPerfis } = require("../src/lib/mesclar.ts");

const livro = (i, extra = {}) => ({ id: "l" + i, titulo: "Livro " + i, autor: "Autora " + i, status: "lido", paginas: 300, lidoEm: "2026-03-10T12:00:00Z", ...extra });
const lidos = (n) => Array.from({ length: n }, (_, i) => livro(i));
const calcular = (livros, meta = null) => calcularSelosLiterarios({ livros, meta });
const agora = new Date("2026-12-09T12:00:00Z");
const registrar = (antes, livros, porAcao = true, quando = agora) => atualizarRegistro(antes, calcular(livros), porAcao, true, quando);

test("selos do mesmo assunto formam uma série só, sem ids repetidos", () => {
  const selos = calcular(lidos(12), 20);
  assert.equal(new Set(selos.map((s) => s.id)).size, selos.length);
  const series = montarSeries(selos);
  assert.equal(new Set(series.map((s) => s.id)).size, series.length);
  const livros = series.find((s) => s.id === "lidos");
  assert.equal(livros.ganhos, 3);
  assert.equal(livros.nome, "Dez vidas");
  assert.equal(serieDe("calhamaco"), "tijolo");
  assert.equal(serieDe("meta-extra-2026"), "meta-2026");
  assert.ok(SERIES_NO_PERFIL_ALHEIO.every((s) => series.some((x) => x.id.startsWith(s)) || s === "foco" || s === "sequencia"));
});

test("o que já foi registrado continua ganho, mesmo sem os livros", () => {
  const antes = { calhamaco: { id: "calhamaco", nome: "O calhamaço", categoria: "Uma vida entre livros", alvo: 1, valor: 1, livros: [], registradoEm: "2025-01-01T00:00:00Z" } };
  const r = registrar(antes, []);
  assert.equal(r.selos.calhamaco.retiradoEm, undefined);
  assert.equal(montarSeries(calcular([]), r.selos).find((s) => s.id === "tijolo").ganhos, 1);
});

test("só comemora o que chega por uma ação da pessoa", () => {
  assert.equal(registrar({}, lidos(1), false).novos.length, 0);
  assert.ok(registrar({}, lidos(1), true).novos.some((s) => s.id === "lidos-1"));
});

test("marcar e desfazer no mesmo dia retira o selo; depois de um dia, fica", () => {
  const { selos } = registrar({}, lidos(1));
  const desfeito = registrar(selos, [], true, new Date("2026-12-09T20:00:00Z"));
  assert.ok(desfeito.selos["lidos-1"].retiradoEm);
  assert.equal(montarSeries(calcular([]), desfeito.selos).find((s) => s.id === "lidos").ganhos, 0);
  assert.equal(registrar(selos, [], true, new Date("2026-12-11T12:00:00Z")).selos["lidos-1"].retiradoEm, undefined);
  assert.equal(registrar(selos, [], false).selos["lidos-1"].retiradoEm, undefined);
  const deNovo = registrar(desfeito.selos, lidos(1), true, new Date("2026-12-09T21:00:00Z"));
  assert.equal(deNovo.selos["lidos-1"].retiradoEm, undefined);
});

test("a junção com a nuvem não traz de volta um selo retirado", () => {
  const { selos } = registrar({}, lidos(1));
  const retirado = registrar(selos, [], true, new Date("2026-12-09T13:00:00Z")).selos;
  const juntar = (remoto, local) => mesclarPerfis({ selosLiterarios: remoto }, { selosLiterarios: local }, new Set(), []).selosLiterarios["lidos-1"];
  assert.ok(juntar(selos, retirado).retiradoEm);
  assert.ok(juntar(retirado, selos).retiradoEm);
});
