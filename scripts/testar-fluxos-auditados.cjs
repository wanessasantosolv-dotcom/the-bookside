const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const base = `http://127.0.0.1:${process.env.BOOKSIDE_TEST_PORT ?? 4397}`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium" });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === "/api/livros") {
        return route.fulfill({ json: { items: [{
          id: "edicao", volumeInfo: { title: "Pequenas coisas como estas", authors: ["Claire Keegan"], language: "pt" },
        }] } });
      }
      if (url.origin !== base || url.pathname.startsWith("/api/")) return route.fulfill({ json: { items: [], docs: [] } });
      return route.continue();
    });
    const erros = [];
    page.on("pageerror", (e) => erros.push(e.message));
    const botao = (name) => page.getByRole("button", { name, exact: true });
    const link = (name) => page.getByRole("link", { name, exact: true });
    const passo = (rota) => page.waitForURL(`**/${rota}`);
    await page.goto(base + "/criar-conta");
    await page.getByPlaceholder("voce@email.com").fill("teste@example.invalid");
    await page.getByPlaceholder("mínimo de 8 caracteres").fill("curta");
    await botao("continuar").click();
    await page.getByText("a senha precisa ter pelo menos 8 caracteres.").waitFor();
    assert.equal(await page.getByRole("link", { name: "termos de uso" }).getAttribute("href"), "/termos");
    await page.getByPlaceholder("mínimo de 8 caracteres").fill("senha-ficticia");
    await botao("continuar").click();
    await passo("criar-perfil/nome");
    await page.getByPlaceholder("seu nome").fill("Leitor de Teste");
    await link("continuar").click();
    await passo("criar-perfil/dados");
    assert.equal(await botao("continuar").isDisabled(), true, "sem data de nascimento não continua");
    await page.locator('input[type="date"]').fill("2015-01-01");
    assert.equal(await botao("continuar").isDisabled(), true, "menor de 18 não continua");
    await page.locator('input[type="date"]').fill("1990-05-10");
    await botao("continuar").click();
    await passo("criar-perfil/objetivo");
    for (const [saida, rota] of [["pular", "meta"], ["sem meta por agora", "gostos"], ["pular", "estante"], ["pular", "privacidade"], ["pular", "gente"], ["pular", "cara"], ["escolher depois", "avisos"]]) {
      await link(saida).click();
      await passo(`criar-perfil/${rota}`);
    }
    await link("agora não").click();
    await passo("bem-vinda/abrindo");
    await link("entrar no bookside").click();
    await passo("bem-vinda/como-usar");

    const lerPerfil = () => page.evaluate(() => JSON.parse(localStorage.getItem("bookside-perfil")).state);
    assert.equal((await lerPerfil()).onboardingConcluido, true);
    await page.evaluate(() => {
      const perfil = JSON.parse(localStorage.getItem("bookside-perfil"));
      perfil.state.tourVisto = true;
      perfil.state.livros = [
        { id: "antigo", titulo: "Obra antiga", autor: "Autora", status: "lido", lidoEm: "2024-06-02", nota: 4 },
        { id: "curadoria-pequenas-coisas-como-estas--claire-keegan", titulo: "Pequenas coisas como estas", autor: "Claire Keegan", status: "quero" },
        { id: "outra-ficha", titulo: "Pequenas coisas como estas", autor: "Claire Keegan", status: "quero", anotacao: "Anotação preservada" },
      ];
      perfil.state.favoritos = ["outra-ficha"];
      localStorage.setItem("bookside-perfil", JSON.stringify(perfil));
    });
    await page.goto(base + "/estantes");
    await page.getByText(/Revisar possíveis duplicatas/).click();
    await page.getByRole("button", { name: "Unir fichas" }).click();
    const perfilUnido = await lerPerfil();
    assert.equal(perfilUnido.livros.length, 2);
    assert.equal(perfilUnido.livros[1].anotacao, "Anotação preservada");
    assert.deepEqual(perfilUnido.favoritos, [perfilUnido.livros[1].id]);
    await page.goto(base + "/livro/outra-ficha");
    await page.waitForURL("**/livro/curadoria-pequenas-coisas-como-estas--claire-keegan");

    const q = "&q=Pequenas%20coisas%20como%20estas";
    await page.goto(base + "/buscar?" + q.slice(1));
    await page.getByText("✓ na sua estante").first().waitFor();
    await page.goto(base + "/buscar?estante=lidos" + q);
    await page.getByRole("button", { name: /^\+ / }).first().click();
    await page.getByText("Não lembro", { exact: true }).click();
    await page.getByRole("button", { name: "Registrar leitura", exact: true }).click();
    const depois = await lerPerfil();
    assert.equal(depois.livros.length, 2);
    assert.equal(depois.livros[1].lidoEm, undefined);
    assert.equal(depois.livros[1].status, "lido");

    await page.goto(base + "/inicio?aba=descobrir");
    await page.getByRole("searchbox").waitFor();
    await page.reload();
    await page.getByRole("searchbox").waitFor();
    await page.goto(base + "/perfil?aba=jornada#desafios");
    await passo("desafios");
    await page.goto(base + "/caderno?ano=2024");
    await page.getByRole("heading", { name: "Caderno de leitura de 2024" }).waitFor();
    await page.goto(base + "/clubes");
    await passo("juntos");
    await page.goto(base + "/teste");
    await page.waitForURL("**/nas-entrelinhas");
    assert.deepEqual(erros, []);
    console.log("OK cadastro completo, idade mínima, duplicatas, estante, leitura sem data e links antigos");
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
