const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const { ordenarPrateleiras } = require("../src/lib/prateleiras-descobrir.ts");

assert.equal(ordenarPrateleiras([], ["ficção científica"])[0].id, "ficcao-cientifica");
assert.equal(ordenarPrateleiras([{ generos: ["realismo mágico"], peso: 3 }], ["poesia"])[0].id, "realismo-magico");

const base = `http://127.0.0.1:${process.env.BOOKSIDE_TEST_PORT ?? 4385}`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium" });
  try {
    for (const [width, tema, livros] of [
      [390, "Ficção científica", []],
      [1440, "Realismo mágico", [{ id: "estante", titulo: "Cem anos de solidão", autor: "Gabriel García Márquez", status: "lido", nota: 5, classificacao: { genero: "realismo mágico" } }]],
    ]) {
      const page = await browser.newPage({ viewport: { width, height: 850 } });
      await page.addInitScript((livros) => {
        localStorage.setItem("bookside-perfil", JSON.stringify({ version: 0, state: {
          nome: "Leitora de teste", usuario: "teste", onboardingConcluido: true, tourVisto: true, gostos: ["ficção científica"], livros,
        } }));
      }, livros);
      const consultasTematicas = [];
      await page.route("**/*", async (rota) => {
        const url = new URL(rota.request().url());
        if (url.origin !== base) return rota.abort();
        if (url.pathname.startsWith("/api/descobrir")) consultasTematicas.push(url.pathname);
        if (url.pathname.startsWith("/api/")) return rota.fulfill({ json: {} });
        return rota.continue();
      });
      await page.goto(base + "/descobrir", { waitUntil: "domcontentloaded" });
      const comeco = page.getByRole("region", { name: "Por onde começar" });
      const prateleira = comeco.getByRole("region", { name: tema, exact: true });
      await prateleira.getByRole("listitem").nth(9).waitFor();
      assert.equal(await prateleira.getByRole("listitem").count(), 10);
      if (livros.length) assert.equal(await prateleira.getByRole("link", { name: /^Cem anos de solidão/ }).count(), 0);
      const personalizadas = page.getByRole("region", { name: "Além dos favoritos" });
      assert.equal(await personalizadas.getByRole("listitem").count(), 10);
      await page.getByRole("button", { name: "Ver mais temas" }).click();
      const editoriais = page.locator("#lista-selecoes > section");
      assert.equal(await editoriais.count(), 9);
      for (const editorial of await editoriais.all()) {
        const links = await editorial.getByRole("link").evaluateAll((elementos) => elementos.map((link) => link.href));
        assert.equal(new Set(links).size, 10);
      }
      const selecaoSemanal = page.locator("#d-momento").locator("..");
      assert.equal(await selecaoSemanal.getByText("Seleção da semana", { exact: true }).count(), 1);
      assert.equal(await selecaoSemanal.getByRole("listitem").count(), 10);
      assert.equal(await selecaoSemanal.locator('img[src^="/capas-semana/"]').count(), 10);
      await selecaoSemanal.locator('img[loading="eager"]').first().waitFor();
      await page.waitForFunction(() => {
        const capas = document.querySelectorAll('#d-momento + ul img[loading="eager"]');
        return capas.length === 3 && [...capas].every((img) => img.complete && img.naturalWidth > 0);
      });
      assert.deepEqual(consultasTematicas, []);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await prateleira.getByRole("button", { name: `Ver mais em ${tema}` }).click();
      assert.equal(await page.getByRole("searchbox").inputValue(), tema);
      await page.close();
    }
    console.log("Prateleiras priorizam gostos ou histórico, mostram dez livros por seleção sem esperar a busca temática, excluem livros da estante e abrem a busca");
  } finally {
    await browser.close();
  }
})().catch((erro) => { console.error(erro); process.exitCode = 1; });
