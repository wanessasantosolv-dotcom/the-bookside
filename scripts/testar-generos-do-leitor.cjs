const test = require("node:test");
const assert = require("node:assert/strict");
const jiti = require("jiti").createJiti(__filename, { alias: { "@": require("node:path").join(__dirname, "../src") } });
(async () => {
  const { generoDoLeitor, generosValidosDoLivro } = await jiti.import("../src/lib/genero-seguro.ts");
  test("o gênero digitado pela pessoa vale mesmo fora da lista", () => {
    assert.equal(generoDoLeitor(" Ficção de cura "), "ficção de cura");
    const livro = { classificacao: { genero: "ficção literária", secundarios: ["realismo mágico", "ficção de cura"] } };
    assert.deepEqual(generosValidosDoLivro(livro), ["ficção literária", "realismo mágico", "ficção de cura"]);
    assert.deepEqual(generosValidosDoLivro({ genero: "fantasia", classificacao: { genero: "ficção de cura", secundarios: [] } }), ["ficção de cura"]);
  });
  test("etiqueta de catálogo e gênero desconhecido do catálogo continuam de fora", () => {
    assert.equal(generoDoLeitor("nyt:trade_fiction=2020-01-01"), undefined);
    assert.deepEqual(generosValidosDoLivro({ categorias: ["assunto qualquer do catálogo"] }), []);
  });
})();
