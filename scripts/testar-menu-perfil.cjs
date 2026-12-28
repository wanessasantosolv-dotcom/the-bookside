const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const base = `http://127.0.0.1:${process.env.BOOKSIDE_TEST_PORT ?? 4317}`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.fulfill({ json: {} }));
    await page.addInitScript(() => {
      if (!localStorage.getItem("bookside-perfil")) localStorage.setItem("bookside-perfil", JSON.stringify({ state: {
        nome: "Leitora fictícia", usuario: "leitora.ficticia",
        livros: [{ id: "fixture-local", titulo: "Uma obra", autor: "Autora", status: "lido", lidoEm: "2025-02-04T12:00:00Z", paginas: 200, resenha: "Gostei muito." }],
      }, version: 0 }));
    });
    await page.goto(base + "/perfil");
    const menu = page.getByRole("navigation", { name: "Seções do perfil" });
    await menu.waitFor();
    assert.deepEqual(await menu.getByRole("button").allInnerTexts(), ["perfil", "resenhas", "conquistas"]);
    const active = () => menu.locator('[aria-current="page"]').innerText();
    assert.equal(await active(), "perfil");
    await page.locator("#t-ultimas").waitFor();
    assert.equal(await page.locator("[data-jornada-ano]").count(), 0);
    assert.equal(await page.getByRole("button", { name: "meu caderninho" }).count(), 0);
    await page.getByRole("link", { name: "Abrir meu caderninho" }).first().waitFor();
    await page.locator("#t-resenha").waitFor();
    for (const largura of [320, 390, 1280]) {
      await page.setViewportSize({ width: largura, height: 844 });
      assert(await menu.evaluate(el => el.scrollWidth <= el.clientWidth));
      const buttons = await menu.getByRole("button").all();
      const bounds = await Promise.all(buttons.map(b => b.boundingBox()));
      assert(bounds.every(b => b));
      assert(bounds.every(b => b.y === bounds[0].y));
    }
    for (const aba of ["resenhas", "conquistas", "perfil"]) {
      await menu.getByRole("button", { name: aba, exact: true }).click();
      assert.equal(await active(), aba);
      assert.equal(await page.locator("[data-jornada-ano]").count(), 0);
      assert.equal(await page.locator("#t-ultimas").count(), aba === "perfil" ? 1 : 0);
    }
    await page.goBack();
    await menu.getByRole("button", { name: "conquistas", exact: true }).and(menu.locator('[aria-current="page"]')).waitFor();
    // a jornada saiu do perfil: os endereços antigos levam à tela dela
    await page.goto(base + "/perfil?ano=2025");
    await page.waitForURL("**/numeros**");
    await page.locator("[data-jornada-ano]").waitFor();
    await page.goto(base + "/perfil?aba=caderninho");
    await page.waitForURL("**/caderno");
    assert.deepEqual(errors, []);
    console.log("OK menu de três abas, jornada no endereço próprio, conteúdo separado, caderninho, URLs, histórico e larguras de 320/390/1280px");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
