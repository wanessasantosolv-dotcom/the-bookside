// Teste isolado do cartão real, sem conta ou operações no banco.
// node scripts/testar-seguir-carteirinha.cjs [--visual]
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const root = path.resolve(__dirname, "..");
const h = React.createElement;
const vazio = () => null;
const stubs = {
  "@/lib/entrelinhas-store": { useEntrelinhas: f => f({ resultado: null }) },
  "@/lib/titulo-limpo": { tituloLimpo: t => t },
  "@/lib/perfil-store": { usePerfil: f => f({ atualizar: () => {} }) },
  "@/components/marginalia/ResenhaProtegida": { ResenhaProtegida: vazio, ResumoProtegido: vazio },
  "@/components/privacidade/QuemVe": { ControlesFinos: vazio, FolhaQuemVe: vazio, SelinhoQuemVe: vazio },
  "@/lib/caderno": { anosDoCaderno: () => [], cadernoPublico: () => false },
  "@/lib/social": { useMeuId: () => "eu" },
  "@/components/Voltar": { Voltar: vazio },
  "@/components/Aparencia": { useModoEscuro: () => false },
  "@/components/numeros/jornada/Pecas": { juntar: xs => xs.join(", ") },
  "@/components/compartilhar/Painel": { Painel: vazio, ALTURA: {} },
  "@/components/entrelinhas/Carta": { ArteCarta: vazio },
  "@/components/CapaLivro": { CapaLivro: ({ titulo }) => h("span", null, titulo) },
  "@/components/CapaAuto": { CapaAuto: vazio },
  "@/lib/cores": { corDoLivro: () => "#75132c" },
  "@/lib/numeros": { paginasDoLivro: l => l.paginas },
  "@/lib/leituras": { leiturasConcluidas: ls => ls.filter(l => l.status === "lido"), livrosComConclusao: ls => ls.filter(l => l.status === "lido") },
  "@/lib/ocultos": { visiveis: ls => ls },
  "@/lib/genero-seguro": { generosSeguros: xs => xs, generosValidosDoLivro: () => [] },
  "@/lib/generos": { generosDoCatalogo: () => [], generoContaComoGosto: () => true },
  "@/lib/entrelinhas": { ehCarta: () => false },
  "@/lib/supabase": { supabase: null },
  "next/link": ({ href, children, ...props }) => h("a", { href, ...props }, children),
};
const cache = new Map();
function carregar(rel) {
  if (cache.has(rel)) return cache.get(rel);
  const arquivo = path.join(root, rel);
  const src = fs.readFileSync(arquivo, "utf8");
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const mod = { exports: {} };
  cache.set(rel, mod.exports);
  const localRequire = id => {
    if (id in stubs) return stubs[id];
    if (id.endsWith(".module.css")) return new Proxy({}, { get: (_, k) => k === "__esModule" ? false : String(k) });
    if (id === "./CitacaoManual") return { CitacaoManual: vazio };
    if (id === "./Carteirinha") return carregar("src/components/perfil/Carteirinha.tsx");
    if (id === "@/lib/temas") return carregar("src/lib/temas.ts");
    if (id === "@/lib/carteirinha") return carregar("src/lib/carteirinha.ts");
    if (id === "@/components/ui/MenuSecoes") return carregar("src/components/ui/MenuSecoes.tsx");
    if (id.startsWith("@/")) return new Proxy({}, { get: (_, k) => k === "__esModule" ? false : vazio });
    return require(id);
  };
  new Function("require", "module", "exports", js)(localRequire, mod, mod.exports);
  return mod.exports;
}
const { PerfilEditorial } = carregar("src/components/perfil/PerfilEditorial.tsx");
const { BotaoSeguir } = carregar("src/components/social/Pessoas.tsx");
const { coresDaCarteirinha } = carregar("src/lib/carteirinha.ts");
const { TEMAS_APP } = carregar("src/lib/temas.ts");
const p = { nome: "Uma leitora", usuario: "leitora", frase: "mais um capítulo", tema: TEMAS_APP[6].id, foto: null, livros: [{ id: "1", titulo: "Favorito", status: "lido", paginas: 220 }], favoritos: ["1"], gostos: [] };
const paleta = coresDaCarteirinha(p.tema, false).frente;
function render(seguindo, proprio = false, usuario = p.usuario) {
  return renderToStaticMarkup(h(PerfilEditorial, { p: { ...p, usuario }, proprio, numeros: { seguidores: 12, seguindo: 8 }, acoesDela: h(BotaoSeguir, { id: "outra", seguindo, compactoPerfil: paleta }), aba: "jornada", onAba: () => {}, conteudoAba: {} }));
}
{
  const seguir = render(false, false, p.usuario), seguindo = render(true, false, p.usuario), meu = render(false, true, p.usuario);
  for (const markup of [seguir, seguindo]) {
    assert.equal((markup.match(/data-seguir-perfil/g) || []).length, 1);
    const card = markup.slice(markup.indexOf('<section aria-label="carteirinha de'), markup.indexOf("</section>", markup.indexOf('<section aria-label="carteirinha de')));
    assert(card.includes("data-seguir-perfil"));
    assert.match(card, /textosPerfil textosComAcao/);
    assert.match(card, /data-acao-seguir-na-frente="true"/);
    const frente = card.slice(0, card.indexOf("ver a frente da carteirinha"));
    assert(frente.includes("data-seguir-perfil"));
    assert(!markup.includes("data-acao-seguir-perfil"));
    assert(card.includes("@leitora"));
    assert(card.includes("Favorito"));
    assert(card.includes("ver o verso da carteirinha"));
    assert(card.includes("ver a frente da carteirinha"));
    assert(card.includes('href="/u/leitora/seguidores"'));
    assert(card.includes('href="/u/leitora/seguidores?aba=seguindo"'));
  }
  assert.match(seguir, /aria-pressed="false" data-seguir-perfil/);
  assert.match(seguindo, /aria-pressed="true" data-seguir-perfil/);
  assert(!meu.includes("data-seguir-perfil"));
}
assert(!renderToStaticMarkup(h(BotaoSeguir, { id: "eu", seguindo: false, compactoPerfil: paleta })));
const { Frente } = carregar("src/components/perfil/Carteirinha.tsx");
const previa = renderToStaticMarkup(h(Frente, { p: { ...p, favoritos: p.livros }, escuro: false, estatica: true,
  acao: h(BotaoSeguir, { id: "outra", seguindo: false, compactoPerfil: paleta }) }));
assert(!previa.includes("data-seguir-perfil"));

console.log("OK: ação na identidade em qualquer largura, sem duplicações, verso e favoritos preservados.");

if (process.argv.includes("--visual")) (async () => {
  const { chromium } = require("playwright-core");
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    const cssPath = path.join(root, "src/app/globals.css");
    const css = (await require("postcss")([require("@tailwindcss/postcss")({ base: root })]).process(fs.readFileSync(cssPath, "utf8"), { from: cssPath })).css;
    const carta = fs.readFileSync(path.join(root, "src/components/perfil/carteirinha.module.css"), "utf8");
    const page = await browser.newPage();
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      for (const markup of [render(false, false, p.usuario), render(true, false, p.usuario), render(true, false, "usuariocomnomemuitolongo")]) {
        await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}\n${carta}</style>${markup}`);
        const card = page.getByRole("region", { name: "carteirinha de Uma leitora" });
        const btn = page.locator("[data-seguir-perfil]");
        const [c,b] = await Promise.all([card.boundingBox(), btn.boundingBox()]);
        assert(c && b && b.width < 120);
        const identidade = await card.locator(".identidade").boundingBox();
        assert(identidade && b.y >= identidade.y && b.y + b.height <= identidade.y + identidade.height + 1);
        assert(b.x >= c.x && b.x + b.width <= c.x + c.width);
        assert(Math.abs(b.x + b.width - identidade.x - identidade.width) <= 1);
        const nome = await card.locator(".textosComAcao > h1").boundingBox();
        assert(nome && nome.x + nome.width <= b.x + 1);
        for (const div of await card.locator(".textosComAcao > div").all()) {
          const r = await div.boundingBox();
          assert(r && r.y >= b.y + b.height - 1);
        }
        assert(await btn.evaluate(el => {
          const r = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
        }));
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
    }
    console.log("OK visual: 320, 390, 1280 px, botão compacto e clicável na posição apropriada.");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
