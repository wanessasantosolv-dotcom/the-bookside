/* Teste de regressão das regras de desafios usando os .ts reais, sem navegador ou rede. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const raiz = path.join(__dirname, "..", "src");
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) {
  if (request.startsWith("@/")) request = path.join(raiz, request.slice(2));
  return resolve.call(this, request, ...args);
};
require.extensions[".ts"] = function (mod, filename) {
  const origem = fs.readFileSync(filename, "utf8");
  mod._compile(
    ts.transpileModule(origem, {
      fileName: filename,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
        jsx: ts.JsxEmit.ReactJSX,
      },
    }).outputText,
    filename,
  );
};
require.extensions[".tsx"] = require.extensions[".ts"];
const {
  calcularProgresso,
  casasDoBingo,
  casasPara,
  livrosParaCasa,
  diaHoje,
  somarDias,
  diasRestantes,
  prazoDoDesafio,
  porQueConta,
} = require("../src/lib/desafios.ts");
const hoje = diaHoje(),
  ontem = somarDias(hoje, -1),
  antes = somarDias(hoje, -10),
  depois = somarDias(hoje, 10);
const base = {
  id: "d",
  titulo: "desafio",
  tipo: "livros",
  meta: 3,
  inicio: antes,
  fim: depois,
  config: {},
  codigo: null,
  clube_id: null,
  criado_por: "a",
  criado_em: antes,
};
const p = {
  desafio_id: "d",
  usuario_id: "a",
  progresso: 0,
  detalhe: {},
  entrou_em: hoje,
  concluido_em: null,
};
const livro = (id, data, extras = {}) => ({
  id,
  titulo: id,
  autor: "autora " + id,
  status: "lido",
  lidoEm: data,
  paginas: 420,
  ...extras,
});
const livros = [
  livro("ontem", ontem),
  livro("hoje", hoje, { nota: 5 }),
  livro("futuro", depois),
];
assert.equal(calcularProgresso(base, livros).progresso, 2);
assert.equal(
  calcularProgresso(
    { ...base, contar_antes_entrada: false, meuParticipante: p },
    livros,
  ).progresso,
  1,
);
assert.equal(
  calcularProgresso({ ...base, config: { lista: ["hoje"] } }, livros).progresso,
  1,
);
assert.equal(
  calcularProgresso({ ...base, config: { lista: ["HOJE"] } }, livros).progresso,
  1,
);
assert.equal(
  calcularProgresso({ ...base, config: { filtro: "autor-novo" } }, [
    livro("a", antes, { autor: "x" }),
    livro("b", hoje, { autor: "x" }),
  ]).progresso,
  1,
);
const casas = casasDoBingo.map((c) => ({ id: c.id, regra: c.id }));
casas[0] = { id: "tijolao", texto: "capa rosa" };
const bingo = {
  ...base,
  tipo: "bingo",
  meta: 9,
  config: { casas, registro: "misto" },
  meuParticipante: p,
};
assert.equal(casasPara(bingo.config)[0].manual, true);
assert.equal(calcularProgresso(bingo, livros).progresso, 0);
assert.equal(
  livrosParaCasa(bingo, "tijolao", livros).some((l) => l.id === "hoje"),
  true,
);
const manual = {
  ...bingo,
  meuParticipante: {
    ...p,
    detalhe: { bingoManual: { tijolao: "hoje", cinco: "hoje" } },
  },
};
assert.equal(calcularProgresso(manual, livros).progresso, 2);
assert.equal(
  calcularProgresso(
    { ...manual, config: { ...manual.config, permitirRepetir: false } },
    livros,
  ).progresso,
  1,
);
assert.equal(
  calcularProgresso(
    {
      ...manual,
      meuParticipante: { ...p, detalhe: { bingoManual: { cinco: "ontem" } } },
    },
    livros,
  ).progresso,
  0,
);
assert.equal(
  calcularProgresso(
    {
      ...base,
      tipo: "paginas",
      fim: ontem,
      meuParticipante: { ...p, progresso: 100 },
    },
    [],
  ).progresso,
  100,
);
assert.equal(prazoDoDesafio({ ...base, inicio: depois }), "agendado");
assert.equal(prazoDoDesafio({ ...base, fim: ontem }), "encerrado");
assert.equal(prazoDoDesafio({ ...base, cancelado_em: hoje }), "cancelado");
assert.equal(diasRestantes(hoje), 0);
assert.equal(diasRestantes(ontem), -1);
assert.match(porQueConta({ ...base, contar_antes_entrada: false }), /entrada/);
console.log(
  "OK regras: período, entrada, lista, novos autores, bingo misto, repetição, prazo e páginas preservadas.",
);

// Renderiza os componentes reais, incluindo compatibilidade com desafios antigos.
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { CapaDesafio, CAPAS_DESAFIO } = require("../src/components/desafios/CapaDesafio.tsx");
const { CompartilharSelo } = require("../src/components/desafios/CompartilharSelo.tsx");
const render = (componente, props) => renderToStaticMarkup(React.createElement(componente, props));
assert.equal(CAPAS_DESAFIO.length, 6);
for (const capa of CAPAS_DESAFIO) {
  assert.match(render(CapaDesafio, {config:{tema:"the-original",capa:capa.id}}),new RegExp(`data-capa-desafio="${capa.id}"`));
}
assert.match(render(CapaDesafio, {config:{capa:"desconhecida"}}),/data-capa-desafio="tema"/);
const conquista = {...base,titulo:"Segredo do desafio",visibilidade:"privado",codigo:"ABC123",meuParticipante:{...p,concluido_em:hoje}};
const privada = render(CompartilharSelo,{d:conquista,fechar:()=>{}});
assert.match(privada,/meu desafio de leitura/);
assert.doesNotMatch(privada,/Segredo do desafio|ABC123/);
const publica=render(CompartilharSelo,{d:{...conquista,visibilidade:"publico"},fechar:()=>{}});
assert.match(publica,/Segredo do desafio/);
assert.doesNotMatch(publica,/ABC123/);
console.log("OK visual: seis capas, compatibilidade, título oculto nos privados e nenhum código na arte.");
