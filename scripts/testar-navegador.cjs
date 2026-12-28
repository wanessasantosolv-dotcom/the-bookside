const assert = require("node:assert/strict");
// Inicie a build local na porta 4317 e disponibilize playwright-core via NODE_PATH.
const { chromium } = require("playwright-core");
const base = `http://127.0.0.1:${process.env.BOOKSIDE_TEST_PORT ?? 4317}`;
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",args:["--no-sandbox"]});
  try {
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
    // O menu principal é independente da área de conteúdo que rola.
    const menu = page.getByRole("navigation", { name: "Principal" });
    await menu.waitFor();
    assert.equal(await menu.locator("xpath=ancestor::main").count(), 0);
    await page.evaluate(() => {
      const espaco = document.createElement("div");
      espaco.id = "teste-menu-rolagem";
      espaco.style.cssText = "height:1500px;flex:none";
      document.querySelector("main").append(espaco);
    });
    const antes = await menu.boundingBox();
    await page.evaluate(() => window.scrollTo(0, 700));
    await page.waitForFunction(() => window.scrollY > 100);
    const depois = await menu.boundingBox();
    assert(antes && depois && Math.abs(antes.y - depois.y) < 1 && Math.abs(antes.x - depois.x) < 1);
    await page.evaluate(() => {
      document.querySelector("#teste-menu-rolagem")?.remove();
      window.scrollTo(0, 0);
    });
    console.log("OK menu fixo durante a rolagem no celular");
    // Jornada: ano escolhido, livros sem sobreposição e acesso ao detalhe.
    await page.goto(`${base}/numeros?ano=2025`);
    const resumo = page.locator("[data-jornada-ano]");
    const total = resumo.locator("[data-jornada-total]");
    const detalhesAno = resumo.getByRole("button", { name: "2 livros em 2025. Ver detalhes do ano" });
    await detalhesAno.waitFor();
    await total.filter({hasText:/^você leu 2 livros\.$/}).waitFor();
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
    await page.getByRole("button", { name: "começar uma releitura" }).click();
    await page.getByRole("button", { name: "começar releitura", exact: true }).click();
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
    await page.getByRole("link", {name:"Como funcionam os desafios?"}).click();
    await page.getByRole("heading", {name:"como funcionam os desafios?"}).waitFor();
    await page.getByText("Como funcionam o ranking e o mural?", {exact:true}).click();
    await page.getByText(/o mural é exclusivo de participantes/).waitFor();
    await page.getByText("Posso mudar o selo depois de criar?", {exact:true}).click();
    await page.getByText(/escolha entre postal, etiqueta e arco/).waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    console.log("OK ajuda dos desafios acessível no modo local, com mural e selos");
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
    await cadastro.getByRole("button",{name:"vamos nessa",exact:true}).click();
    const passeio = cadastro.getByRole("progressbar", {name:"progresso do passeio"});
    await passeio.waitFor();
    const etapas = Number(await passeio.getAttribute("aria-valuemax"));
    assert(Number.isInteger(etapas) && etapas >= 11);
    let viuLivreiro = false;
    for (let i=1;i<=etapas;i++) {
      await cadastro.getByText(`${i} de ${etapas}`,{exact:true}).waitFor();
      assert(await cadastro.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (i === 2) {
        await cadastro.waitForTimeout(1500); // as peças entram animadas
        const topo = await cadastro.locator("[data-foco-demo-topo]").boundingBox();
        const arte = await cadastro.locator("[data-foco-demo-arte]").boundingBox();
        const controles = await cadastro.locator("[data-foco-demo-controles]").boundingBox();
        assert(topo && arte && controles && topo.y + topo.height <= arte.y + 1 && arte.y + arte.height <= controles.y + 1, "o mascote não pode cobrir o título nem o cronômetro");
      }
      if (await cadastro.getByAltText("o livreiro na biblioteca de livros coloridos").count()) viuLivreiro = true;
      if (i<etapas) await cadastro.getByRole("button",{name:"próximo",exact:true}).click();
    }
    assert.ok(viuLivreiro, "o passeio mostra o livreiro");
    await cadastro.getByRole("button",{name:"voltar",exact:true}).click();
    await cadastro.getByText(`${etapas-1} de ${etapas}`,{exact:true}).waitFor();
    await cadastro.getByRole("button",{name:"pular passeio"}).click();
    await cadastro.waitForURL("**/inicio");
    console.log("OK busca vazia e todas as telas do passeio no celular");
    // Livreiro: cenário cobre a viewport, compositor fixo e controles de refinamento.
    await page.goto(`${base}/descobrir/biblioteca`);
    const mundo = page.locator("[data-topo-proprio][data-fase]");
    await mundo.getByRole("heading",{name:"O livreiro"}).waitFor();
    await mundo.locator("#livreiro-opcoes button").first().click();
    await mundo.getByRole("button",{name:"Indicar já"}).click();
    await mundo.getByRole("button",{name:"Quero ler",exact:true}).waitFor();
    await mundo.getByRole("button",{name:"Refinar",exact:false}).click();
    await mundo.getByRole("button",{name:"Mais curto",exact:true}).waitFor({state:"attached"});
    assert.equal(await page.getByRole("navigation",{name:"Principal"}).count(),0);
    for (const largura of [320,390,1280]) {
      await page.setViewportSize({width:largura,height:844});
      const campo = mundo.getByRole("textbox",{name:"Seu pedido ao livreiro"});
      const caixa = await campo.boundingBox();
      assert(caixa && caixa.y + caixa.height <= 845 && caixa.y + caixa.height >= 810);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await mundo.getByRole("button",{name:"Fechar a conversa"}).click();
    const arte = mundo.locator('img[data-ativa="sim"]');
    await page.waitForFunction(() => document.querySelector('img[data-ativa="sim"]')?.naturalWidth > 0);
    for (const largura of [320,390,1280]) {
      await page.setViewportSize({width:largura,height:844});
      const box = await arte.boundingBox();
      assert(box && box.width >= largura-1, "o cenário ocupa a largura toda");
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await mundo.getByRole("button",{name:"Voltar à conversa"}).click();
    await mundo.getByRole("textbox",{name:"Seu pedido ao livreiro"}).waitFor();
    console.log("OK livreiro imersivo: composição, refinamento, capas e cenário na largura toda");
    assert.deepEqual(erros,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
