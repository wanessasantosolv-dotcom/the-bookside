const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

const base = `http://127.0.0.1:${process.env.BOOKSIDE_TEST_PORT ?? 4380}`;
const pt = "Quatro amigos passam os verões em uma ilha particular, até que um acidente muda para sempre a história da família.";
const estrangeira = "Un grupo de cuatro amigos, los Mentirosos, cuya amistad se vuelve destructiva. Una rebelión. Un accidente. Un secreto. ENGLISH DESCRIPTION A beautiful and distinguished family. A private island.";

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium" });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 850 } });
    let concluirCatalogo;
    const catalogo = new Promise((resolve) => { concluirCatalogo = resolve; });
    let catalogoLiberado = false;
    let buscaPt = false;
    await page.addInitScript(({ estrangeira }) => {
      localStorage.setItem("bookside-perfil", JSON.stringify({ version: 0, state: {
        nome: "Leitora de teste", usuario: "teste", onboardingConcluido: true, tourVisto: true,
        livros: [{ id: "mentirosos-teste", titulo: "Mentirosos", autor: "E. Lockhart", status: "quero", sinopse: estrangeira }],
      } }));
    }, { estrangeira });
    await page.route("**/*", async (rota) => {
      const url = new URL(rota.request().url());
      if (url.origin !== base) return rota.abort();
      if (url.pathname === "/api/livros") {
        const consulta = url.searchParams.get("q") ?? "";
        if (consulta.includes('intitle:"Mentirosos"') && url.searchParams.get("lang") === "pt") {
          buscaPt = true;
          return rota.fulfill({ json: { items: [
            { id: "homonimo", volumeInfo: { title: "Mentirosos", authors: ["Outra autoria"], language: "pt", description: "Uma história de outra autora sobre uma cidade que descobre um segredo completamente diferente." } },
            { id: "mentirosos-pt", volumeInfo: { title: "Mentirosos", authors: ["E. Lockhart"], language: "pt", description: pt } },
          ] } });
        }
        await catalogo;
        return rota.fulfill({ json: { items: [] } }).catch(() => {});
      }
      if (url.pathname.startsWith("/api/")) {
        await catalogo;
        return rota.fulfill({ json: {} }).catch(() => {});
      }
      return rota.continue();
    });
    try {
      await page.goto(base + "/descobrir", { waitUntil: "domcontentloaded" });
      await page.getByRole("searchbox").waitFor();
      await page.getByRole("button", { name: "Dispensar recomendação" }).waitFor({ timeout: 5000 });
      assert.equal(catalogoLiberado, false);
      console.log("Descobrir mostrou busca e recomendação da reserva antes de as APIs responderem");
    } finally {
      catalogoLiberado = true;
      concluirCatalogo();
    }
    await page.goto(base + "/livro/mentirosos-teste");
    await page.getByText(pt, { exact: true }).waitFor();
    assert.equal(buscaPt, true);
    assert.equal(await page.getByText(/Un grupo de cuatro amigos|ENGLISH DESCRIPTION|Outra autoria/).count(), 0);
    console.log("Ficha buscou sinopse em português e descartou descrição estrangeira e obra homônima");
  } finally {
    await browser.close();
  }
})().catch((erro) => { console.error(erro); process.exitCode = 1; });
