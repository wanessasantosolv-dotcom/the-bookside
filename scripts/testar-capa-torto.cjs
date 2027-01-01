const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const Module = require("node:module");
let estados = [], indice = 0, efeitos = [];
const ReactSimulado = {
  useState(valor) {
    const i = indice++;
    if (!(i in estados)) estados[i] = valor;
    return [estados[i], v => { estados[i] = typeof v === "function" ? v(estados[i]) : v; }];
  },
  useEffect(efeito) { efeitos.push(efeito); }
};
const resolver = Module._resolveFilename;
Module._resolveFilename = function(pedido,...resto) {
  return resolver.call(this,pedido.startsWith("@/") ? path.join(__dirname,"../src",pedido.slice(2)) : pedido,...resto);
};
const load = Module._load;
Module._load = function(pedido,...resto) {
  if (pedido === "react") return ReactSimulado;
  if (pedido === "react/jsx-runtime") return {jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};
  return load.call(this,pedido,...resto);
};
for (const ext of [".ts",".tsx"]) require.extensions[ext] = (mod,arquivo) => mod._compile(ts.transpileModule(fs.readFileSync(arquivo,"utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}
}).outputText,arquivo);
let imagem;
global.Image = class { constructor(){ imagem=this; this.naturalWidth=200; this.naturalHeight=300; } };
let {CapaLivro,urlCapaCache} = require("../src/components/CapaLivro.tsx");
const capa = "https://books.google.com/books/content?id=edicao-original";
const proxy=urlCapaCache(capa);
const props={titulo:"Torto Arado",cor:"#711427",capa,carregarLogo:true,tentarDiretaEmParalelo:true};
const render = (p=props) => { indice=0; efeitos=[]; return CapaLivro(p).props.children[0]; };
// cada cenário começa sem nenhuma capa já aberta na visita
const reset=()=>{estados=[];imagem=undefined;for(const k of Object.keys(require.cache)) if(/CapaLivro|capas-prontas/.test(k)) delete require.cache[k]; ({CapaLivro}=require("../src/components/CapaLivro.tsx"));};
const evento={currentTarget:{naturalWidth:200,naturalHeight:300}};
reset();
assert.equal(render().props.src,proxy);
efeitos[0](); assert.equal(imagem.src,capa);
imagem.onload();
assert.equal(render().props.src,capa);
assert(render().props.className.includes("opacity-100"));
reset();
const primeira=render(); efeitos[0]();
primeira.props.onLoad(evento); imagem.onload();
assert.equal(render().props.src,proxy);
assert(render().props.className.includes("opacity-100"));
reset();
const imagemProxy=render(); efeitos[0](); imagem.naturalWidth=1; imagem.naturalHeight=1; imagem.onload();
assert.equal(render().props.src,proxy);
imagemProxy.props.onError(); assert.equal(render().props.src,capa);
reset();
const outro={...props,titulo:"Outro livro",tentarDiretaEmParalelo:false};
assert.equal(render(outro).props.src,proxy);
efeitos[0](); assert.equal(imagem,undefined);
reset();
const local={...props,capa:"/capa.webp"};
assert.equal(render(local).props.src,"/capa.webp");
efeitos[0](); assert.equal(imagem,undefined);
console.log("OK: origem mais rápida, proxy mais rápido, imagem inválida, fallback, outros livros e capa local.");
