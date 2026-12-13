// Testes sem rede do fluxo do livreiro e dos arquivos da interface.
const ts = require("typescript");
const fs = require("fs");
const path = require("path");
const Module = require("module");
const assert = require("node:assert/strict");
const raiz = path.join(__dirname, "..");
const cache = new Map();
function carregar(nome) {
  if (cache.has(nome)) return cache.get(nome).exports;
  const arquivo = path.join(raiz, "src/lib", nome + ".ts");
  const m = new Module(arquivo, module);
  cache.set(nome, m);
  m.require = (id) => id.startsWith("@/lib/") ? carregar(id.slice(6)) : require(id);
  m._compile(ts.transpileModule(fs.readFileSync(arquivo, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, arquivo);
  return m.exports;
}
const L = carregar("livreiro");
const { chaveTitulo } = carregar("chave-titulo");
const inicial = L.novoRoteiro();
assert.equal(inicial[0].opcoes.length, 9);
for (const o of inicial[0].opcoes) {
  let roteiro = L.seguir(inicial, 0, o);
  assert.equal(roteiro.length, 4);
  const escolhas = [{ rotulo: o.texto, pesos: o.pesos, define: true }];
  for (let passo = 1; passo < roteiro.length; passo++) {
    const pergunta = L.semContradicao(roteiro[passo], L.somar(escolhas));
    assert(pergunta.opcoes.length >= 2);
    const resposta = pergunta.opcoes[0];
    escolhas.push({ rotulo: resposta.texto, pesos: resposta.pesos, define: pergunta.define });
    roteiro = L.seguir(roteiro, passo, resposta);
  }
}
console.log("ok - nove opções iniciais e quatro etapas nos roteiros de perguntas");
const pesquisa = L.lerPedido("fantasia curta");
assert(pesquisa?.pesos.magia > 0 && pesquisa.pesos.curto > 0);
const livros = L.tresLivros({ magia: 8 }, new Set(), undefined, "magia");
assert(livros.length > 0 && livros.length <= 3);
assert(livros.every(l => l.tags.slice(0, 3).includes("magia")));
assert.equal(new Set(livros.map(l => l.autor)).size, livros.length);
const excluidos = new Set(livros.map(l => chaveTitulo(l.titulo)));
const mais = L.tresLivros({ magia: 8 }, excluidos, undefined, "magia");
assert(mais.every(l => !excluidos.has(chaveTitulo(l.titulo))));
console.log("ok - pesquisa escrita, recomendações temáticas e sem duplicatas");
for (const nome of ["ouvindo", "buscando", "lendo", "salvo", "coracao", "chave", "livro", "planeta", "vela", "carta", "folha", "caderno", "estrela"]) {
  const arquivo = fs.readFileSync(path.join(raiz, "public/biblioteca/editorial", nome + ".webp"));
  assert.equal(arquivo.toString("ascii", 8, 12), "WEBP");
  assert(arquivo.length < 100000);
}
console.log("ok - treze ilustrações válidas e otimizadas");
