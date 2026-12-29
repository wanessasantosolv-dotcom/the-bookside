const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const base = `http://127.0.0.1:${process.env.BOOKSIDE_TEST_PORT ?? 4317}`;
const titulo = "Uma obra de teste";
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",args:["--no-sandbox"]});
  try {
    for (const largura of [390,1280]) {
      const page = await browser.newPage({viewport:{width:largura,height:844}});
      const erros = [];
      page.on("pageerror", e => erros.push(e.message));
      await page.route("**/*", async route => {
        const url = new URL(route.request().url());
        if (url.hostname !== "127.0.0.1") return route.fulfill({json:{docs:[],items:[]}});
        return route.continue();
      });
      await page.addInitScript(({titulo}) => {
        if (!localStorage.getItem("bookside-perfil")) {
          localStorage.setItem("bookside-perfil",JSON.stringify({state:{
            nome:"leitora fictícia",usuario:"leitora.ficticia",onboardingConcluido:true,tourVisto:true,
            livros:[{id:"fixture-local",titulo,autor:"Autora de teste",status:"lido",iniciadoEm:"2025-01-01T12:00:00Z",lidoEm:"2025-02-04T12:00:00Z",paginas:200,paginaAtual:200,nota:4,formato:"fisico",resenha:"Ficha fictícia",amei:true}]
          },version:0}));
        }
        sessionStorage.setItem("bookside-catalogo",JSON.stringify({"fixture-catalogo":{id:"fixture-catalogo",titulo,autor:"Autora de teste",paginas:200,cor:"#711427"}}));
      },{titulo});
      const livro = () => page.evaluate(() => JSON.parse(localStorage.getItem("bookside-perfil")).state.livros[0]);
      await page.goto(`${base}/livro/fixture-catalogo`);
      const capitulo = page.getByRole("region",{name:"sua leitura"});
      await capitulo.getByRole("button",{name:"reler",exact:true}).waitFor();
      await page.waitForURL("**/livro/fixture-local");
      // A ficha da outra edição reconhece o estado salvo. Planejar releitura não apaga conclusão.
      await page.getByRole("button",{name:"status: lido. trocar"}).filter({visible:true}).click();
      await page.getByRole("menuitemradio",{name:"quero reler"}).click();
      await page.getByRole("button",{name:"sim, quero reler"}).click();
      await capitulo.getByText("releitura na sua lista").waitFor();
      assert.equal((await livro()).releituras.length,1);
      await capitulo.getByRole("button",{name:"começar a releitura",exact:true}).click();
      await page.getByRole("button",{name:"status: lendo agora. trocar"}).getByText("relendo").waitFor();
      assert.equal((await livro()).paginaAtual,0);
      assert.equal((await livro()).status,"lendo");
      await page.goto(`${base}/estantes/lidos`);
      await page.locator("header dl dd").first().filter({ hasText: /^1$/ }).waitFor();
      const capa = page.locator('a[href="/livro/fixture-local"]');
      await capa.first().waitFor();
      await page.goto(`${base}/estantes/lendo`);
      await page.locator('a[href="/livro/fixture-local"]').first().waitFor();
      await page.goto(`${base}/livro/fixture-local`);
      await page.getByRole("button",{name:"status: lendo agora. trocar"}).getByText("relendo").waitFor();
      await page.getByRole("tab",{name:"minha leitura"}).click();
      await page.getByRole("region",{name:"dados da leitura"}).getByRole("button",{name:"cancelar releitura",exact:true}).click();
      await page.getByRole("dialog").or(page.getByRole("alertdialog")).getByRole("button",{name:"cancelar releitura",exact:true}).click();
      await capitulo.getByRole("button",{name:"reler",exact:true}).waitFor();
      const final = await livro();
      assert.equal(final.status,"lido");
      assert.equal(final.lidoEm,"2025-02-04T12:00:00Z");
      assert.equal(final.paginaAtual,200);
      assert.equal(final.nota,4);
      assert.equal(final.resenha,"Ficha fictícia");
      assert.equal(final.amei,true);
      assert.equal(final.releituras.length,0);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      // Não comemora como nova leitura concluída ao restaurar.
      await page.waitForTimeout(800);
      assert.equal(await page.getByRole("dialog").count(),0);
      assert.deepEqual(erros,[]);
      await page.close();
      console.log(`OK ${largura}px — edição alternativa, planejar, iniciar, presença nas duas estantes e cancelar sem perda`);
    }
  } finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1});
