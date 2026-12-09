const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const { test } = require("node:test");
const ts = require("typescript");

const raiz = path.join(__dirname, "../src");
const resolver = Module._resolveFilename;
Module._resolveFilename = function (id, ...args) {
  return resolver.call(this, id.startsWith("@/") ? path.join(raiz, id.slice(2)) : id, ...args);
};
require.extensions[".ts"] = (modulo, arquivo) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(arquivo, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  modulo._compile(outputText, arquivo);
};

const { completarFicha, conflitosFicha, usarFichaDoClube, projetarFicha } = require("../src/lib/ficha-unificada.ts");
const { fichaVazia } = require("../src/components/ficha/valores.ts");
const { mesmaObra } = require("../src/lib/mesma-obra.ts");
const ficha = { nota: 3.5, notas: { plot: 3.5, personagens: 4.5, escrita: 4, final: 3 }, texto: "Minha avaliação do clube", personagem: "Leila", citacao: "Meu trecho", spoiler: true };
const vinculo = { l: { id: "clube-livro", encerrado_em: "2026-11-07", livro: { id: "edicao-pt", titulo: "10 minutos e 38 segundos neste mundo estranho", autor: "Elif Shafak" } }, ficha };
test("edições diferentes da mesma obra convergem e avaliação antiga preenche lacunas", () => {
  assert.ok(mesmaObra(vinculo.l.livro, {id: "edicao-en", titulo: vinculo.l.livro.titulo, autor: "elif shafak"}));
  const v = completarFicha({...fichaVazia, nota: 3.5, notas: { plot: 3.5 }}, [vinculo], false);
  assert.equal(v.texto, ficha.texto);
  assert.equal(v.personagem, "Leila");
  assert.equal(v.trechos[0].texto, ficha.citacao);
  assert.deepEqual(v.notas, ficha.notas);
  assert.equal(v.spoiler, true);
});
test("conflitos de avaliação são detectados, e a edição única não recupera campos removidos", () => {
  const v = {...fichaVazia, nota: 4, texto: "Minha outra opinião"};
  assert.ok(conflitosFicha(v, ficha));
  assert.equal(usarFichaDoClube(v, ficha).texto, ficha.texto);
  assert.equal(completarFicha(fichaVazia, [vinculo], true).texto, "");
});
test("a mesma ficha alimenta o clube sem publicar texto nem detalhes privados", () => {
  const v = completarFicha(fichaVazia, [vinculo], false);
  const respostas = [{ pergunta: "Pergunta?", resposta: "Sim" }];
  const privada = projetarFicha(v, false, true, respostas);
  assert.equal(privada.nota, 3.5);
  assert.equal(privada.texto, null);
  assert.equal(privada.citacao, ficha.citacao);
  assert.equal(privada.spoiler, false);
  assert.deepEqual(privada.respostas, respostas);
  const editada = projetarFicha({...v, nota: 4, texto: "Editada"}, true, false, respostas);
  assert.equal(editada.nota, 4);
  assert.equal(editada.texto, "Editada");
  assert.equal(editada.citacao, null);
});
test("salvar ficha única atualiza a projeção em cada clube, preservando as respostas", async (t) => {
  const { sincronizarFicha } = require("../src/lib/ficha-unificada.ts");
  const clubes = require("../src/lib/clubes.ts");
  const social = require("../src/lib/social.ts");
  const chamadas = [];
  t.mock.method(social, "meuId", () => "leitora");
  t.mock.method(clubes, "salvarFicha", async (l, f, existia) => chamadas.push({ id: l.id, ...f, existia }));
  const outro = { ...vinculo, l: { ...vinculo.l, id: "outro-clube" }, ficha: undefined };
  const v = completarFicha(fichaVazia, [vinculo], false);
  await sincronizarFicha({...v, nota: 4.5}, [vinculo, outro], {"clube-livro": true, [outro.l.id]: true}, {"clube-livro": true}, {"clube-livro": true}, {"clube-livro": [{pergunta: "Gostou?", resposta: "Sim"}]}, "leitora");
  assert.equal(chamadas.length, 2);
  assert.equal(chamadas[0].nota, 4.5);
  assert.equal(chamadas[1].nota, 4.5);
  assert.equal(chamadas[0].texto, ficha.texto);
  assert.equal(chamadas[1].texto, null);
  assert.equal(chamadas[0].existia, true);
  assert.equal(chamadas[1].existia, false);
  assert.equal(chamadas[0].respostas[0].resposta, "Sim");
});

test("com o clube desligado a ficha sai de lá e nada é enviado", async (t) => {
  const { sincronizarFicha, mostrarNoClube } = require("../src/lib/ficha-unificada.ts");
  const clubes = require("../src/lib/clubes.ts");
  const social = require("../src/lib/social.ts");
  const chamadas = [];
  t.mock.method(social, "meuId", () => "leitora");
  t.mock.method(clubes, "salvarFicha", async () => chamadas.push("salvar"));
  t.mock.method(clubes, "apagarFicha", async () => chamadas.push("apagar"));
  await sincronizarFicha({ ...fichaVazia, nota: 5 }, [vinculo], { "clube-livro": false }, {}, {}, {}, "leitora");
  await sincronizarFicha({ ...fichaVazia, nota: 5 }, [{ ...vinculo, ficha: undefined }], { "clube-livro": false }, {}, {}, {}, "leitora");
  assert.deepEqual(chamadas, ["apagar"]);
  // sem escolha guardada: ligado na leitura atual, desligado no livro que o clube já encerrou
  assert.equal(mostrarNoClube({ l: { id: "a", estado: "lendo" } }), true);
  assert.equal(mostrarNoClube({ l: { id: "a", estado: "lido" } }), false);
});

test("resenha apagada de propósito não volta do clube", () => {
  assert.equal(completarFicha(fichaVazia, [vinculo], false, true).texto, "");
  assert.equal(completarFicha(fichaVazia, [vinculo], false, true).personagem, "Leila");
});
