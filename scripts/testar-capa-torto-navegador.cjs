const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const path = require("node:path");
const base = "http://127.0.0.1:" + (process.env.BOOKSIDE_TEST_PORT ?? 4317);
const url = "https://books.google.com/books/content?id=edicao-teste";
const fixture = path.join(__dirname, "../public/capas-semana/torto-arado--itamar-vieira-junior.webp");
// O arquivo serve somente como resposta de imagem sintética, não como substituição da edição.
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", args:["--no-sandbox"]});
  try {
    for (const [width, origemRapida] of [[390, true], [1280, true], [390, false], [1280, false]]) {
      const page = await browser.newPage({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390});
      let liberarProxy;
      const espera = new Promise(resolve => { liberarProxy=resolve; });
      const proxy = "/api/imagem?url=" + encodeURIComponent(url);
      let pediuDireta = false, pediuProxy = false;
      await page.route("**/*", async r => {
        const u = r.request().url();
        if (u === url) {
          pediuDireta = true;
          return origemRapida ? r.fulfill({path:fixture,contentType:"image/webp"}) : r.abort();
        }
        if (u === base + proxy) {
          pediuProxy = true;
          if (origemRapida) await espera;
          return r.fulfill({path:fixture,contentType:"image/webp"}).catch(() => {});
        }
        return new URL(u).origin === base ? r.continue() : r.abort();
      });
      await page.addInitScript(({url}) => {
        localStorage.setItem("bookside-perfil",JSON.stringify({version:0,state:{
          email:"capa@example.invalid",nome:"Teste",usuario:"teste",onboardingConcluido:true,tourVisto:true,
          livros:[{id:"teste-arado",titulo:"Torto Arado",autor:"Itamar Vieira Júnior",status:"lendo",capa:url,capaEscolhida:true,paginas:274,paginaAtual:30}]
        }}));
      },{url});
      try {
        await page.goto(base+"/inicio",{waitUntil:"domcontentloaded"});
        const img=page.locator('a[aria-label="abrir Torto Arado"] img').first();
        await img.waitFor({timeout:20000});
        await page.waitForFunction(({src}) => {
          const img=document.querySelector('a[aria-label="abrir Torto Arado"] img');
          return img?.getAttribute("src")===src && img.naturalWidth>0 && img.classList.contains("opacity-100");
        },{src:origemRapida ? url : proxy},{timeout:10000});
        assert(pediuDireta); assert(pediuProxy);
        const livro=await page.evaluate(()=>JSON.parse(localStorage.getItem("bookside-perfil")).state.livros.find(l=>l.id==="teste-arado"));
        assert.equal(livro.capa,url); assert.equal(livro.paginaAtual,30);
        console.log("OK",width,origemRapida?"origem rápida com proxy travado":"proxy com origem bloqueada","— capa e progresso preservados");
      } finally { liberarProxy(); await page.close(); }
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
