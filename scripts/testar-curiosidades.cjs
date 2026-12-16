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
const dados = new Map();
global.localStorage = { getItem: (k) => dados.get(k) ?? null, setItem: (k, v) => dados.set(k, v) };
const { curiosidadeDoDia, numeroDiaLocal, guardarCuriosidade, lerHistoricoCuriosidades } = require("../src/lib/curiosidade-do-dia.ts");
const livro = { titulo: "Frankenstein", autor: "Mary Shelley" };
const item = (texto, livro = null) => ({ texto, livro, fonte: "fonte", link: null });
const curada = item("Primeiro fato", livro.titulo);
const geral = item("Outro fato");
const wiki = { texto: "Bastidores da publicação", link: "https://pt.wikipedia.org/wiki/Frankenstein" };
const vazio = async () => [];
const registro = (dia, escolha) => ({ dia, escolha, contexto: "leituras" });

test("o dia muda à meia-noite local de Fortaleza, não à meia-noite UTC", () => {
  const anterior = process.env.TZ;
  try {
    process.env.TZ = "America/Fortaleza";
    const noite = numeroDiaLocal(new Date("2026-12-14T02:59:59Z"));
    assert.equal(noite, numeroDiaLocal(new Date("2026-12-14T00:01:00Z")));
    assert.equal(numeroDiaLocal(new Date("2026-12-14T03:00:00Z")), noite + 1);
  } finally { if (anterior === undefined) delete process.env.TZ; else process.env.TZ = anterior; }
});
test("prioriza o livro atual e procura bastidores novos quando o fato curado já foi exibido", async () => {
  const primeiro = await curiosidadeDoDia(20, [livro], [curada, geral], async () => { throw Error("não precisava pesquisar"); }, vazio);
  assert.equal(primeiro.texto, curada.texto);
  const segundo = await curiosidadeDoDia(21, [livro], [curada, geral], async () => [wiki], vazio, [registro(20, primeiro)]);
  assert.equal(segundo.texto, wiki.texto);
  assert.equal(segundo.rotulo, `sobre ${livro.titulo}`);
  const terceiro = await curiosidadeDoDia(22, [livro], [curada, geral], async () => [wiki], vazio, [registro(20, primeiro), registro(21, segundo)]);
  assert.equal(terceiro.texto, geral.texto);
});
test("rotação geral muda em dois dias consecutivos e não repete os textos antes de esgotar o conjunto", async () => {
  const itens = [item("A"), item("B"), item("C")];
  const historico = [];
  for (let dia = 20; dia <= 23; dia++) {
    const escolha = await curiosidadeDoDia(dia, [], itens, vazio, vazio, historico);
    if (dia < 23) assert(!historico.some((r) => r.escolha.texto === escolha.texto));
    else assert.equal(escolha.texto, historico[0].escolha.texto);
    historico.push(registro(dia, escolha));
  }
});
test("sem fato novo da leitura, prioriza outro livro da mesma autora na biblioteca", async () => {
  const outro = { titulo: "O último homem", autor: livro.autor };
  const outraCurada = item("Da mesma autora", outro.titulo);
  const escolha = await curiosidadeDoDia(21, [livro], [curada, geral, outraCurada], vazio, vazio, [registro(20, {...curada, rotulo: "sobre Frankenstein"})], [livro, outro]);
  assert.equal(escolha.texto, outraCurada.texto);
});
test("guarda a escolha diária e separa histórico por conta; duplicatas do mesmo dia não crescem", () => {
  const escolha = {...curada, rotulo: "sobre Frankenstein"};
  guardarCuriosidade("conta-a", registro(20, escolha));
  guardarCuriosidade("conta-a", registro(20, escolha));
  assert.deepEqual(lerHistoricoCuriosidades("conta-a"), [registro(20, escolha)]);
  assert.deepEqual(lerHistoricoCuriosidades("conta-b"), []);
});
test("uma fonte indisponível não impede o fato geral", async () => {
  const falha = async () => { throw Error("offline"); };
  assert.equal((await curiosidadeDoDia(20, [livro], [geral], falha, falha)).texto, geral.texto);
});
test("não há resultado quando nenhuma fonte contém fatos", async () => {
  assert.equal(await curiosidadeDoDia(20, [livro], [], vazio, vazio), null);
});
test("cache da Wikipédia distingue autor e expira os vazios após um dia", async () => {
  const { curiosidadesDoLivro } = require("../src/lib/curiosidade-do-livro.ts");
  const chave = (autor) => `bookside:curiosidade:wiki:v2:${JSON.stringify(["mesmo titulo", autor])}`;
  dados.set(chave("autora a"), JSON.stringify({ em: Date.now(), itens: [wiki] }));
  dados.set(chave("autora b"), JSON.stringify({ em: Date.now() - 2 * 86_400_000, itens: [] }));
  const fetchOriginal = global.fetch;
  let chamadas = 0;
  global.fetch = async () => { chamadas++; return { ok: true, json: async () => ({ query: { search: [] } }) }; };
  try {
    assert.deepEqual(await curiosidadesDoLivro("Mesmo título", "Autora A"), [wiki]);
    assert.equal(chamadas, 0);
    assert.deepEqual(await curiosidadesDoLivro("Mesmo título", "Autora B"), []);
    assert.equal(chamadas, 1);
    assert.deepEqual(await curiosidadesDoLivro("Mesmo título", "Autora B"), []);
    assert.equal(chamadas, 1);
  } finally { global.fetch = fetchOriginal; }
});
test("lendo dois livros, cada um tem a sua vez; sem novidades dos lidos, as mais legais de qualquer livro", async () => {
  const outro = { titulo: "Orgulho e Preconceito", autor: "Jane Austen" };
  const a = item("Fato do Frankenstein", "Frankenstein"), b = item("Fato do Orgulho e Preconceito", "Orgulho e Preconceito");
  const d0 = await curiosidadeDoDia(40, [livro, outro], [a, b], vazio, vazio);
  const d1 = await curiosidadeDoDia(41, [livro, outro], [a, b], vazio, vazio);
  assert.notEqual(d0.texto, d1.texto);
});
test("as mais legais de qualquer livro entram quando os livros lidos não têm novidade", async () => {
  const legal = item("Em 1937, 808 exemplares de Capitães da Areia foram queimados em praça pública, em Salvador.", "Capitães da Areia");
  const comum = item("Fato comum sobre outro livro", "Dom Casmurro");
  const escolha = await curiosidadeDoDia(30, [livro], [comum, legal], vazio, vazio);
  assert.equal(escolha.texto, legal.texto);
  const seguinte = await curiosidadeDoDia(31, [livro], [comum, legal], vazio, vazio, [registro(30, escolha)]);
  assert.notEqual(seguinte.texto, legal.texto);
});
