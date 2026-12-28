const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const versao = require("../src/data/nas-entrelinhas-v2.json").versao;
const base = `http://127.0.0.1:${process.env.BOOKSIDE_TEST_PORT ?? 4317}`;
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    for (const width of [390, 1280]) {
      const page = await browser.newPage({viewport:{width,height:844}, isMobile:width===390, hasTouch:width===390, reducedMotion:"reduce"});
      const erros = [];
      page.on("pageerror", e => erros.push(e.message));
      await page.route("**/*", r => new URL(r.request().url()).origin !== base ? r.abort() : r.continue());
      await page.addInitScript(({versao}) => {
        if (!localStorage.getItem("bookside-perfil")) localStorage.setItem("bookside-perfil", JSON.stringify({version:0,state:{
          email:"backlog@example.invalid", nome:"Teste", usuario:"teste", onboardingConcluido:true,tourVisto:true,
          livros:[{id:"backlog-a",titulo:"Livro de 2025",autor:"Autoria teste",status:"lido",nota:4,lidoEm:"2025-05-06",trechos:[{texto:"Trecho original",pagina:12,em:"2025-05-04",origem:"kindle",nota:"Manter"}]},
            {id:"backlog-b",titulo:"Livro de 2024",autor:"Autoria teste",status:"lido",nota:5,lidoEm:"2024-05-06"}],
          caderno:{nome:"Caderno teste",ordem:{"2025":["rosto","journal:teste"]},paginas:{"2025":[{id:"journal:teste",modelo:"frases",titulo:"Minhas frases",texto:"Frase longa ".repeat(39),livros:[]}]}}
        }}));
        if (!localStorage.getItem("bookside-entrelinhas")) localStorage.setItem("bookside-entrelinhas", JSON.stringify({version:1,state:{execucao:{id:"teste",versao,ordem:{},respostas:{},indice:9,fase:"revelacao",carta:"R",iniciadaEm:"2026-12-01T12:00:00Z"},resultado:null}}));
      },{versao});
      await page.goto(base+"/nas-entrelinhas");
      const virar = page.getByRole("button",{name:"Virar a carta"});
      await virar.click({timeout:20000});
      await page.getByText("no seu baralho",{exact:true}).waitFor();
      await page.waitForTimeout(300);
      const dupla = page.locator('a[href^="/nas-entrelinhas?carta="]').first();
      const destino = await dupla.getAttribute("href");
      if(width===390) await dupla.tap(); else await dupla.click();
      await page.waitForURL("**"+destino);
      await page.getByText("carta literária",{exact:true}).waitFor();
      await page.getByRole("link",{name:"ver minha carta",exact:true}).click();
      await page.getByText("no seu baralho",{exact:true}).waitFor();
      console.log(`OK ${width}px — abrir outra carta imediatamente após revelar e voltar à própria`);

      await page.goto(base+"/estantes/lidos");
      const filtro = page.getByRole("combobox",{name:"Filtrar livros"});
      await filtro.selectOption("2025");
      await page.waitForURL("**/estantes/lidos?filtro=2025");
      await page.locator('a[href="/livro/backlog-a"]').first().click();
      await page.waitForURL("**/livro/backlog-a");
      await page.getByRole("region",{name:"sua leitura"}).waitFor();
      await page.locator("a[data-voltar]:visible").first().click();
      await page.waitForURL("**/estantes/lidos?filtro=2025");
      await filtro.waitFor();
      await page.waitForFunction(() => document.querySelector('[aria-label="Filtrar livros"]')?.value === "2025");
      assert.equal(await filtro.inputValue(),"2025");
      assert.equal(await page.locator('a[href="/livro/backlog-b"]').count(),0);
      console.log(`OK ${width}px — filtro anual preservado ao voltar do livro`);

      await page.goto(base+"/livro/backlog-a");
      await page.getByRole("tab",{name:"minha leitura"}).click();
      await page.getByRole("button",{name:/1 trecho/}).click();
      await page.getByRole("button",{name:"editar",exact:true}).click();
      await page.getByRole("textbox",{name:"editar trecho"}).fill("Trecho revisado");
      await page.getByRole("button",{name:"salvar alterações"}).click();
      await page.getByRole("listitem").getByText("“Trecho revisado”",{exact:true}).waitFor();
      const trecho = await page.evaluate(() => JSON.parse(localStorage.getItem("bookside-perfil")).state.livros.find(l=>l.id==="backlog-a").trechos[0]);
      assert.equal(trecho.origem,"kindle"); assert.equal(trecho.nota,"Manter"); assert.equal(trecho.pagina,12);
      console.log(`OK ${width}px — editar citação sem apagar metadados`);

      // A sessão reaberta depois da navegação mantém o mesmo instante de início.
      await page.evaluate(() => {
        const perfil = JSON.parse(localStorage.getItem("bookside-perfil"));
        perfil.state.livros.push({id:"foco-a",titulo:"Livro em foco",autor:"Autoria teste",status:"lendo",paginas:200,paginaAtual:1});
        localStorage.setItem("bookside-perfil",JSON.stringify(perfil));
      });
      await page.goto(base+"/foco");
      await page.getByRole("button",{name:"começar a ler",exact:true}).click();
      const chave = "bookside-foco:"+encodeURIComponent("backlog@example.invalid");
      const inicio = await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).desde,chave);
      assert(inicio>0);
      await page.goto(base+"/inicio");
      await page.waitForTimeout(1300);
      await page.goto(base+"/foco");
      await page.getByRole("button",{name:"Pausar",exact:true}).waitFor();
      assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).desde,chave),inicio);
      await page.getByRole("button",{name:"Pausar",exact:true}).click();
      const pausada=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),chave);
      assert.equal(pausada.desde,null); assert(pausada.acumulado>=1300);
      console.log(`OK ${width}px — foco continua entre páginas e pausa manual funciona`);

      await page.goto(base+"/caderno?ano=2025");
      await page.getByRole("button",{name:"Abrir o caderno"}).first().click();
      await page.getByRole("button",{name:"Próxima folha"}).waitFor();
      assert.equal(await page.locator('[class*="fechado"]').count(),0);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(erros,[]);
      console.log(`OK ${width}px — capa abre sem travar e sem overflow horizontal`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode=1});
