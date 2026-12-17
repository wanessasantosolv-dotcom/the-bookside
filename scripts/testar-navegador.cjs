const assert = require("node:assert/strict");
// Inicie a build local na porta 4317 e disponibilize playwright-core via NODE_PATH.
const { chromium } = require("playwright-core");
const base = `http://127.0.0.1:${process.env.BOOKSIDE_TEST_PORT ?? 4317}`;
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",args:["--no-sandbox"]});
  try {
    // Páginas públicas e indexação: validar a resposta real da build.
    const publico = await browser.newPage();
    await publico.goto(`${base}/entrar`);
    assert.equal(await publico.title(), "Bookside — seu diário literário");
    assert.equal(await publico.locator('link[rel="canonical"]').getAttribute("href"), "https://the-bookside.vercel.app/entrar");
    for (const seletor of ['meta[name="description"]', 'meta[property="og:title"]', 'meta[property="og:image"]', 'meta[name="twitter:card"]']) {
      assert.ok(await publico.locator(seletor).getAttribute("content"));
    }
    const robots = await publico.request.get(`${base}/robots.txt`);
    assert.equal(robots.status(), 200);
    assert.match(await robots.text(), /Disallow: \/api\//);
    const sitemap = await publico.request.get(`${base}/sitemap.xml`);
    assert.equal(sitemap.status(), 200);
    const xml = await sitemap.text();
    for (const rota of ["entrar", "privacidade", "termos"]) assert.ok(xml.includes(`https://the-bookside.vercel.app/${rota}</loc>`));
    assert.equal((xml.match(/<loc>/g) ?? []).length, 3);
    const desconhecida = await publico.goto(`${base}/pagina-inexistente-teste-bookside`);
    assert.equal(desconhecida.status(), 404);
    await publico.getByText("página não encontrada.", { exact: true }).waitFor();
    await publico.getByRole("link", { name: "voltar ao início" }).waitFor();
    await publico.close();
    console.log("OK SEO público, sitemap, robots e página 404");

    const page = await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
    const erros = [];
    page.on("pageerror", e => erros.push(e.message));
    page.on("console", m => { if (m.type() === "error" && /Maximum update|unique.*key|same key/.test(m.text())) erros.push(m.text()); });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.hostname !== "127.0.0.1") return route.fulfill({json:{docs:[],items:[]}});
      if (url.pathname === "/api/livros") return route.fulfill({json:{items:[{id:"fixture",volumeInfo:{title:"Piranesi",authors:["Susanna Clarke"],language:"pt",pageCount:240}}]}});
      return route.continue();
    });
    await page.addInitScript(() => {
      if (!localStorage.getItem("bookside-perfil")) {
        localStorage.setItem("bookside-perfil",JSON.stringify({state:{
          nome:"leitora fictícia",usuario:"leitora.ficticia",
          livros:[{id:"fixture-local",titulo:"Uma obra",autor:"Autora",status:"lido",lidoEm:"2025-02-04T12:00:00Z",paginas:200,releituras:[{lidoEm:"2025-02-01T12:00:00Z",lidoSoMes:true}]}]
        },version:0}));
      }
    });
    await page.goto(`${base}/descobrir`);
    await page.getByRole("searchbox").fill("Piranesi");
    await page.getByRole("searchbox").press("Enter");
    await page.getByText("Piranesi",{exact:true}).first().waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    console.log("OK descoberta direta no celular (catálogo fictício)");
    // Jornada: ano escolhido, livros sem sobreposição e acesso ao detalhe.
    await page.goto(`${base}/numeros?ano=2025`);
    const resumo = page.locator("[data-jornada-ano]");
    const total = resumo.locator("[data-jornada-total]");
    const detalhesAno = resumo.getByRole("button", { name: "2 livros em 2025. Ver detalhes do ano" });
    await detalhesAno.waitFor();
    await total.filter({hasText:/^você leu 2 livros(?: de \d+)?\.$/}).waitFor();
    assert.equal(await page.getByLabel("Ano da jornada").inputValue(),"2025");
    // No layout em abas, as capas ficam na seção Últimas leituras, fora do card.
    const capas = page.getByRole("list", { name: "Livros lidos no ano" }).locator("li");
    await capas.first().waitFor();
    assert.equal(await capas.count(),2);
    for (const largura of [320,390,1280]) {
      await page.setViewportSize({width:largura,height:844});
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const [a,b] = await Promise.all([capas.nth(0).boundingBox(),capas.nth(1).boundingBox()]);
      assert(a && b && a.x+a.width<=b.x+1);
    }
    await page.setViewportSize({width:390,height:844});
    await detalhesAno.click();
    await page.locator("[data-jornada-aberta]").waitFor();
    await page.getByRole("button",{name:"Voltar para a jornada"}).click();
    await page.locator("[data-jornada-aberta]").waitFor({state:"hidden"});
    assert.equal(await page.getByLabel("Ano da jornada").inputValue(),"2025");
    const atual = String(new Date().getFullYear());
    if (atual !== "2025") {
      await page.getByLabel("Ano da jornada").selectOption(atual);
      await resumo.getByRole("button", {name:`0 livros em ${atual}. Ver detalhes do ano`}).waitFor();
      await total.filter({hasText:/^nenhuma leitura concluída ainda\.$/}).waitFor();
      assert.equal(await page.getByRole("list", {name:"Livros lidos no ano"}).count(),0);
    }
    console.log("OK jornada: capas sem sobreposição, ano e detalhe mantidos");

    await page.goto(`${base}/journal/2025-02`);
    await page.getByRole("button",{name:"compartilhar",exact:true}).first().click();
    const modal=page.getByRole("dialog",{name:"compartilhar a edição"});
    await modal.waitFor();
    const download = page.waitForEvent("download");
    await modal.getByRole("button",{name:"compartilhar imagem",exact:true}).click();
    const arquivo=await download;
    const fs=require("node:fs");
    const bytes=fs.readFileSync(await arquivo.path());
    assert.equal(bytes.subarray(1,4).toString(),"PNG");
    assert(bytes.length > 1000);
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1080, 1920]);
    console.log("OK exportação de PNG do diário no Chromium",bytes.length,"bytes");
    await page.keyboard.press("Escape");
    await modal.waitFor({state:"hidden"});
    await page.goto(`${base}/livro/fixture-local`);
    page.once("dialog", (dialogo) => dialogo.accept());
    await page.getByRole("button", { name: "começar uma releitura" }).click();
    await page.getByRole("button", { name: "terminei", exact: true }).click();
    await page.getByRole("button", { name: "Registrar leitura", exact: true }).click();
    const celebracao = page.getByRole("dialog").filter({ hasText: "Uma obra" });
    await celebracao.waitFor();
    await page.keyboard.press("Escape");
    await celebracao.waitFor({ state: "hidden" });
    const livros = await page.evaluate(() => JSON.parse(localStorage.getItem("bookside-perfil")).state.livros);
    assert.equal(livros.length, 1);
    assert.equal(livros[0].status, "lido");
    assert.equal(livros[0].releituras.length, 2);
    assert.equal(livros[0].releituras[0].lidoSoMes, true);
    console.log("OK releitura registrada, celebração global e histórico preservado");
    // os desafios têm de abrir pelo endereço próprio e pelos antigos, sem ficar indo e voltando
    for (const [endereco, destino] of [["/desafios", "/desafios"], ["/inicio?aba=desafios", "/desafios"], ["/comunidade?aba=desafios", "/desafios"], ["/desafios?codigo=ABC123", "/desafios"]]) {
      await page.goto(`${base}${endereco}`);
      await page.getByRole("heading", { name: "desafios", exact: true }).waitFor();
      await page.waitForTimeout(1500);
      assert.equal(new URL(page.url()).pathname, destino);
    }
    console.log("OK desafios abrem pelo endereço próprio, pelos antigos e pelo convite");
    const cadastro = await browser.newPage();
    await cadastro.goto(`${base}/confirmar-email`);
    await cadastro.getByRole("heading", { name: "seu perfil local" }).waitFor();
    assert.equal(await cadastro.getByRole("button", { name: "reenviar código" }).count(), 0);
    await cadastro.getByRole("button", { name: "continuar", exact: true }).click();
    await cadastro.waitForURL("**/criar-perfil/nome");
    console.log("OK confirmação local explica a falta de Supabase e continua sem código");
    await cadastro.setViewportSize({width:390,height:844});
    await cadastro.goto(`${base}/criar-perfil/estante/buscar`);
    await cadastro.getByRole("searchbox").waitFor();
    assert.equal(await cadastro.getByText("resultados da busca",{exact:true}).count(),0);
    assert.equal(await cadastro.getByRole("button",{name:"adicionar",exact:true}).count(),0);
    assert(await cadastro.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await cadastro.goto(`${base}/bem-vinda/como-usar`);
    for (let i=1;i<=11;i++) {
      await cadastro.getByText(`${i} de 11`,{exact:true}).waitFor();
      assert(await cadastro.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (i<11) await cadastro.getByRole("button",{name:"próximo",exact:true}).click();
    }
    await cadastro.getByRole("button",{name:"voltar",exact:true}).click();
    await cadastro.getByText("10 de 11",{exact:true}).waitFor();
    await cadastro.getByRole("button",{name:"pular passeio"}).click();
    await cadastro.waitForURL("**/inicio");
    console.log("OK busca vazia e onze telas do passeio no celular");
    assert.deepEqual(erros,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
