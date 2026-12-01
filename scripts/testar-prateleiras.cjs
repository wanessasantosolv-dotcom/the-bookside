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
      [1440, "Realismo mágico", [{ id: "estante", titulo: "Livro 1", autor: "Pessoa", status: "lido", nota: 5, classificacao: { genero: "realismo mágico" } }]],
    ]) {
      const page = await browser.newPage({ viewport: { width, height: 850 } });
      await page.addInitScript((livros) => {
        localStorage.setItem("bookside-perfil", JSON.stringify({ version: 0, state: {
          nome: "Leitora de teste", usuario: "teste", onboardingConcluido: true, tourVisto: true, gostos: ["ficção científica"], livros,
        } }));
      }, livros);
      await page.route("**/*", async (rota) => {
        const url = new URL(rota.request().url());
        if (url.origin !== base) return rota.abort();
        if (url.pathname.startsWith("/api/descobrir/prateleira/")) {
          return rota.fulfill({ json: { livros: Array.from({ length: 6 }, (_, indice) => ({
            id: `teste-${indice + 1}`, titulo: `Livro ${indice + 1}`, autor: "Autoria de teste", capa: `${base}/capa-de-teste.svg`,
          })) } });
        }
        if (url.pathname === "/capa-de-teste.svg") return rota.fulfill({
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="150"><rect width="100" height="150" fill="teal"/></svg>',
          contentType: "image/svg+xml",
        });
        if (url.pathname.startsWith("/api/")) return rota.fulfill({ json: {} });
        return rota.continue();
      });
      await page.goto(base + "/descobrir", { waitUntil: "domcontentloaded" });
      const comeco = page.getByRole("region", { name: "Por onde começar" });
      const prateleira = comeco.getByRole("region", { name: tema, exact: true });
      await prateleira.scrollIntoViewIfNeeded();
      await prateleira.getByRole("listitem").nth(4).waitFor();
      assert.equal(await prateleira.getByRole("listitem").count(), 5);
      assert.equal(await prateleira.locator("img").count(), 5);
      if (livros.length) assert.equal(await prateleira.getByRole("link", { name: /^Livro 1(?:\s|$)/ }).count(), 0);
      await page.getByRole("region", { name: "Além dos favoritos" }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await prateleira.getByRole("button", { name: `Ver mais em ${tema}` }).click();
      assert.equal(await page.getByRole("searchbox").inputValue(), tema);
      await page.close();
    }
    console.log("Prateleiras priorizam gostos ou histórico, mostram cinco capas, excluem livros da estante e abrem a busca");
  } finally {
    await browser.close();
  }
})().catch((erro) => { console.error(erro); process.exitCode = 1; });
