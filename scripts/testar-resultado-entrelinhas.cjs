// Regressão de resultado e do desenho do PNG, sem banco ou navegador.
// A medida de fonte neste teste é aproximada; o render no app usa measureText real.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const raiz = path.resolve(__dirname, "..");
const cache = new Map();
const h = React.createElement;
const stubs = {
  "next/link": ({ href, children, ...props }) => h("a", { href, ...props }, children),
  "@/components/entrelinhas/Baralho": { Baralho: () => h("div", null, "carta-original"), movimentoReduzido: () => false },
  "@/components/entrelinhas/Recomendacoes": { Recomendacoes: () => h("div", null, "recomendações") },
  "@/components/entrelinhas/CompartilharResultado": { CompartilharResultado: () => null },
  "@/lib/desafios": {},
  "@/lib/entrelinhas-store": { useEntrelinhas: f => f({ resultado: { carta: "R" } }) },
  "@/lib/perfil-store": { usePerfil: f => f({ tratamento: "f", atualizar: () => {}, cartaLiteraria: null }) },
  "@/lib/social": { useMeuId: () => "eu" },
};
function load(rel) {
  if (cache.has(rel)) return cache.get(rel);
  const mod = { exports: {} };
  cache.set(rel, mod.exports);
  const js = ts.transpileModule(fs.readFileSync(path.join(raiz, rel), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const req = id => {
    if (id in stubs) return stubs[id];
    if (id.endsWith(".module.css")) return new Proxy({}, { get: (_, k) => k === "__esModule" ? false : String(k) });
    if (id.startsWith("@/")) return load("src/" + id.slice(2) + ".ts");
    if (id.endsWith(".json")) return require(path.resolve(raiz, path.dirname(rel), id));
    return require(id);
  };
  new Function("require", "module", "exports", js)(req, mod, mod.exports);
  return mod.exports;
}
const E = load("src/lib/entrelinhas.ts");
const C = load("src/lib/entrelinhas-conteudo.ts");
const { ResultadoCarta } = load("src/components/entrelinhas/Resultado.tsx");
const { desenharPeca } = load("src/components/entrelinhas/compartilhar.ts");
const noop = () => {};
for (const carta of E.CARTAS) {
  const dupla = C.duplaDaCarta(carta);
  assert.notEqual(dupla, carta);
  assert.notEqual(dupla, C.OPOSTA[carta]);
  const markup = renderToStaticMarkup(h(ResultadoCarta, { carta, afinidade: null, execucaoId: "teste", refazer: noop }));
  assert(markup.includes("carta-original"));
  for (const p of C.partesDoGrifo(carta)) if (p.texto) assert(markup.includes(p.texto), p.texto);
  assert.equal((markup.match(/<mark/g) || []).length, C.partesDoGrifo(carta).filter(x => x.grifo).length);
  assert(!markup.includes("<details"));
  assert(markup.includes(C.DESAFIO_DA_CARTA[carta].titulo));
  assert(markup.includes(C.FICHA[carta][1]));
  assert(markup.includes(E.nomeDaCarta(dupla, "f")));
  assert.equal(C.curadoriaDaCarta(carta).length, 3);
  const consulta = renderToStaticMarkup(h(ResultadoCarta, { carta, afinidade: null, execucaoId: "", refazer: noop, consulta: true }));
  assert(!consulta.includes("guardar no perfil"));
  assert(!consulta.includes("começar desafio"));
  assert(!consulta.includes("recomendações"));
  const antes = renderToStaticMarkup(h(ResultadoCarta, { carta, afinidade: null, execucaoId: "teste", refazer: noop, revelar: true }));
  assert(!antes.includes(C.DESAFIO_DA_CARTA[carta].titulo));
  assert(!antes.includes("guardar no perfil"));

  for (const forma of ["f", "m"]) for (const [formato, altura, area] of [["stories",1920,[938,1080,1502,1692]],["vertical",1350,[670,775,1055,1197]],["quadrado",1080,[495,581,818,943]]]) for (const comCapas of [false, true]) {
    const escritos = [], regras = [], imagens = [];
    const ctx = { font: "500 30px Manrope", textAlign: "left", fillRect: noop, drawImage(...args) { imagens.push(args); }, beginPath: noop, moveTo(x,y) { if (x === 58 || x === 72 || x === 82) regras.push(y); }, lineTo: noop, stroke: noop, fill: noop, closePath: noop, measureText(t) {
      const s = +(this.font.match(/(\d+(?:\.\d+)?)px/) || [0,30])[1];
      return { width: [...t].reduce((w,c) => w + (c===" "?.28:/[ilI.,:!]/.test(c)?.29:/[MW@]/.test(c)?.84:.53)*s, 0) };
    }, fillText(t,x,y,max) { escritos.push({ t,x,y,max, align: this.textAlign, w: this.measureText(t).width, font: this.font }); } };
    const capas = comCapas ? Array.from({ length: 3 }, () => ({ naturalWidth: 200, naturalHeight: 300 })) : [];
    desenharPeca(ctx,carta,formato,forma,dupla,{},{width:1200,height:272},{sans:"Manrope"},capas);
    assert.equal(imagens.length, comCapas ? 6 : 3, "deve desenhar a carta e a marca, e as 3 capas quando disponíveis");
    assert(escritos.every(x => x.font.includes("Manrope") && !x.font.includes("italic")), "a composição 3B usa Manrope sem itálico");
    const todos = escritos.map(x=>x.t).join(" ");
    assert(todos.includes(E.nomeDaCarta(carta, forma)));
    assert(todos.includes(E.nomeDaCarta(carta, forma).toLocaleLowerCase("pt-BR")));
    assert(todos.includes(E.nomeDaCarta(dupla, forma)));
    assert(todos.includes(C.DESAFIO_DA_CARTA[carta].titulo));
    assert(todos.includes(C.DESAFIO_DA_CARTA[carta].texto));
    for (const b of C.curadoriaDaCarta(carta)) assert(todos.includes(b.titulo));
    assert(!todos.includes("teste"));
    for (const x of escritos) {
      assert(x.y > 0 && x.y < altura, JSON.stringify(x));
      assert(x.align === "right" ? x.x - x.w >= 0 : x.x + Math.min(x.w, x.max ?? x.w) <= 1080, JSON.stringify(x));
    }
    const tituloLivros = escritos.find(x=>x.t==="livros que combinam comigo");
    const tituloDesafio = escritos.find(x=>x.t==="meu desafio de leitura");
    const livros = escritos.slice(escritos.indexOf(tituloLivros) + 1, escritos.indexOf(tituloDesafio));
    assert(livros.every(x => x.y < area[2]), "títulos e autores não devem invadir o desafio");
    const rodape = escritos.find(x=>x.t==="descubra a sua carta");
    assert(tituloLivros.y < area[2] && tituloDesafio.y < area[3] && rodape.y < altura);
    for (const b of C.curadoriaDaCarta(carta)) assert(livros.map(x => x.t).join(" ").includes(b.titulo));
    const linhaD = escritos.find(x=>x.t.includes(C.DESAFIO_DA_CARTA[carta].texto.split(" ").slice(0,4).join(" ")));
    assert(linhaD.y < area[3]);
  }
}
console.log("OK: oito resultados, consultas e revelação; 96 PNGs (8 cartas, 3 formatos, 2 tratamentos, com e sem capas) testados com contexto simulado.");
