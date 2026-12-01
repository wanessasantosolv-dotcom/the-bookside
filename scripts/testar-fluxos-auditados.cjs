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
    await page.goto(base + "/criar-conta");
    assert.equal(await page.getByRole("checkbox", { name: /li e aceito/ }).isChecked(), false);
    assert.equal(await page.getByRole("link", { name: "termos de uso" }).getAttribute("href"), "/termos");
    await page.getByPlaceholder("seu@email.com").fill("teste@example.invalid");
    await page.getByPlaceholder("mínimo 8 caracteres").fill("senha-ficticia");
    await page.getByPlaceholder("repita a senha").fill("senha-ficticia");
    await page.getByRole("checkbox", { name: /li e aceito/ }).press("Space");
    await page.getByRole("button", { name: "criar conta", exact: true }).click();
    await page.waitForURL("**/criar-perfil/nome");
    await page.getByPlaceholder("como você quer ser chamada").fill("Leitora de Teste");
    await page.getByRole("link", { name: "continuar", exact: true }).click();
    await page.waitForURL("**/criar-perfil/gostos");
    await page.getByRole("link", { name: "pular e concluir" }).click();
    await page.getByRole("link", { name: "ir para o início" }).click();
    await page.waitForURL("**/inicio");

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
    assert.equal(await page.getByRole("button", { name: "na estante", exact: true }).first().isDisabled(), true);
    await page.goto(base + "/buscar?estante=lidos" + q);
    await page.getByRole("button", { name: "+ estante", exact: true }).first().click();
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
    await page.locator('button[aria-pressed="true"]').filter({ hasText: "Leituras" }).waitFor();
    await page.goto(base + "/caderno?ano=2024");
    await page.getByRole("button", { name: "Abrir Caderno de leitura de 2024" }).waitFor();
    await page.goto(base + "/clubes");
    await page.waitForURL("**/comunidade");
    await page.goto(base + "/teste");
    await page.waitForURL("**/nas-entrelinhas");
    console.log("OK cadastro, consentimento, estante, conclusão sem data, links históricos e navegação");
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
