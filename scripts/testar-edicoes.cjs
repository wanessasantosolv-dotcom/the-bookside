// O mesmo livro em edições diferentes junta as avaliações; volumes e outros livros, não.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const Module = require("node:module");
const resolver = Module._resolveFilename;
Module._resolveFilename = function (pedido, ...resto) { return resolver.call(this, pedido.startsWith("@/") ? path.join(__dirname, "../src", pedido.slice(2)) : pedido, ...resto); };
require.extensions[".ts"] = (mod, arquivo) => mod._compile(ts.transpileModule(fs.readFileSync(arquivo, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, arquivo);
const { edicoesDaObra } = require("../src/lib/edicoes-da-obra.ts");
const junta = (autor, a, b, mais = []) => {
  const l = [a, b, ...mais].map((titulo, i) => ({ id: String(i), titulo, autor: i ? autor : autor.toLowerCase() }));
  const ida = edicoesDaObra(l[0], l).some((x) => x.id === "1"), volta = edicoesDaObra(l[1], l).some((x) => x.id === "0");
  assert.equal(ida, volta, `${a} / ${b}: depende de qual página abre`);
  return ida;
};
for (const [autor, a, b] of [
  ["Elif Shafak", "10 minutos e 38 segundos neste mundo estranho", "10 Minutos E 38 Segundos Neste Mundo Estranho Elif Shafak"],
  ["Elif Shafak", "10 minutos e 38 segundos", "10 minutos e 38 segundos neste mundo estranho"],
  ["José Saramago", "Ensaio sobre a cegueira", "Ensaio sobre a cegueira (Edição de 30 anos)"],
  ["Jeferson Tenório", "O avesso da pele", "O avesso da pele – Vencedor Jabuti 2021"],
  ["Ana Maria Gonçalves", "Um defeito de cor", "Um defeito de cor – Edição especial"],
]) assert.ok(junta(autor, a, b), `deviam juntar: ${a} / ${b}`);
for (const [autor, a, b, mais] of [
  ["Alice Oseman", "Heartstopper", "Heartstopper: Minha pessoa favorita (vol. 2)"],
  ["Anna Todd", "After", "After – Depois da verdade"],
  ["James Dashner", "Maze Runner", "Maze Runner: a cura mortal"],
  ["Ali Hazelwood", "A hipótese do amor", "A hipótese do amor: Capítulo Extra"],
  ["Igor Pires", "Textos cruéis demais para serem lidos rapidamente", "Textos cruéis demais para serem lidos rapidamente – Onde dorme o amor"],
  ["John Milton", "Paraíso Perdido (HQ)", "Paraíso perdido"],
  ["Neil Gaiman", "Coisas frágeis", "Coisas frágeis 2"],
  ["Sarah J. Maas", "Corte de Espinhos e Rosas", "Corte de névoa e fúria (Vol. 2 Corte de espinhos e rosas)"],
  ["autoria desconhecida", "Poemas", "Poemas"],
]) assert.ok(!junta(autor, a, b, mais), `não podiam juntar: ${a} / ${b}`);
const { idiomaConfere } = require("../src/lib/idioma-da-edicao.ts");
for (const [idioma, titulo, certo] of [
  ["en", "10 minutos e 38 segundos neste mundo estranho", undefined],
  ["en", "O peso do pássaro morto: uma história", undefined],
  ["en", "The Forty Rules of Love", "en"], ["en", "No Country for Old Men", "en"], ["en", "Do Androids Dream of Electric Sheep?", "en"], ["en", "Verity", "en"],
  ["pt", "Um defeito de cor", "pt"], ["pt", "Verity", "pt"], ["pt", "The Bastard of Istanbul", undefined],
  ["es", "Cien años de soledad", "es"], ["es", "La casa de los espíritus", "es"], ["fr", "Le Petit Prince", "fr"], [undefined, "Kitchen", undefined],
]) assert.equal(idiomaConfere(idioma, titulo), certo, `${idioma}: ${titulo}`);
console.log("edições ok");
