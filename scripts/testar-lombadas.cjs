const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const { edicoesDaProva, isbn13, medidasFisicas } = require("../src/lib/lombadas.ts");

const origem = process.env.BOOKSIDE_TEST_URL ?? "http://127.0.0.1:4355";
const rota = "/estantes/lombadas";
const selecao = "A Seleção, Kiera Cass";

async function testar() {
  assert.deepEqual(edicoesDaProva.map((edicao) => isbn13(edicao.isbn)), ["9788565765015", "9788581638560"]);
  assert.equal(isbn13("978-85-65765-01-5"), "9788565765015");
  assert.equal(isbn13("9788565765014"), null);
  assert.ok(medidasFisicas(edicoesDaProva[0]).espessuraMm > medidasFisicas(edicoesDaProva[1]).espessuraMm);

  const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium" });
  try {
    const pagina = await navegador.newPage();
    const projeto = "pjvujkqdgomqtbvbxmlc";
    const nuvem = `https://${projeto}.supabase.co`;
    const usuario = { id: "11111111-1111-4111-8111-111111111111", email: "ensaio@example.invalid", role: "authenticated", app_metadata: {}, user_metadata: {} };
    const expira = Math.floor(Date.now() / 1000) + 3600;
    const jwt = (dados) => Buffer.from(JSON.stringify(dados)).toString("base64url");
    const sessao = { user: usuario, expires_at: expira, access_token: `${jwt({ alg: "HS256", typ: "JWT" })}.${jwt({ sub: usuario.id, exp: expira })}.teste`, refresh_token: "ficticio" };
    const perfil = { nome: "Leitora de teste", usuario: "ensaio", onboardingConcluido: true, tourVisto: true, livros: [{ id: "romance-de-teste", titulo: "Romance de teste", autor: "Autoria fictícia", status: "lido" }] };
    await pagina.addInitScript(({ projeto, sessao }) => {
      localStorage.setItem(`sb-${projeto}-auth-token`, JSON.stringify(sessao));
    }, { projeto, sessao });

    const externas = [];
    const erros = [];
    pagina.on("pageerror", (erro) => erros.push(erro.message));
    let simularFalha = false;
    await pagina.route("**/*", (rotaRede) => {
      const url = rotaRede.request().url();
      if (url.startsWith(origem + "/")) return rotaRede.continue();
      if (url.startsWith(nuvem + "/")) {
        const headers = { "access-control-allow-origin": "*" };
        const caminho = new URL(url).pathname;
        if (caminho === "/auth/v1/user") return rotaRede.fulfill({ headers, json: usuario });
        if (caminho === "/rest/v1/perfis") return rotaRede.fulfill({ headers, json: [{ dados: perfil, atualizado_em: "2026-11-29T12:00:00Z" }] });
        return rotaRede.fulfill({ headers, json: [] });
      }
      externas.push(url);
      const capa = edicoesDaProva.find((edicao) => edicao.capa?.url === url);
      if (capa && !simularFalha) {
        const caminho = capa.isbn === "9788565765015" ? process.env.BOOKSIDE_CAPA_SELECAO : process.env.BOOKSIDE_CAPA_CARAVAL;
        if (caminho) return rotaRede.fulfill({ path: caminho, contentType: "image/jpeg" });
        return rotaRede.continue();
      }
      return rotaRede.abort();
    });

    for (const largura of [390, 430, 820, 1440]) {
      await pagina.setViewportSize({ width: largura, height: 1000 });
      assert.equal((await pagina.goto(origem + rota)).status(), 200);
      await pagina.getByRole("heading", { name: "Lombadas experimentais", exact: true }).waitFor();
      const capas = pagina.locator('img[referrerpolicy="no-referrer"]');
      assert.ok(await capas.first().evaluate((img) => img.decode().then(() => img.naturalWidth > 0)));
      const prateleira = pagina.getByTestId("prateleira");
      const lombada = prateleira.getByRole("img", { name: selecao });
      assert.equal(await prateleira.getByRole("img").count(), 2);
      const medidas = await lombada.boundingBox();
      assert.ok(medidas.width / medidas.height < 0.14);
      assert.equal(await pagina.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      for (const metodo of ["atual", "ia", "hibrida"]) {
        await pagina.getByLabel("Método").selectOption(metodo);
        const atual = await lombada.boundingBox();
        assert.equal(atual.height, medidas.height);
        assert.equal(atual.width, medidas.width);
      }
      const ia = pagina.locator('img[src$="selecao-ia.webp"]').first();
      await ia.waitFor();
      assert.ok(await ia.evaluate((img) => img.decode().then(() => img.naturalWidth > 0)));
      const contorno = await prateleira.getByText("A Seleção", { exact: true }).boundingBox();
      assert.ok(contorno.y >= medidas.y && contorno.y + contorno.height <= medidas.y + medidas.height);
      await pagina.getByLabel("Livros").selectOption("9788565765015");
      assert.equal(await prateleira.getByRole("img").count(), 1);
      await pagina.getByLabel("Método").selectOption("original");
      await prateleira.getByText(/Original autorizada indisponível/).waitFor();
      await pagina.getByLabel("Livros").selectOption("");
      await pagina.getByLabel("Método").selectOption("hibrida");
      const repeticao = await lombada.boundingBox();
      assert.deepEqual(repeticao, medidas);
      if (largura === 390 || largura === 1440) {
        await pagina.screenshot({ path: `/tmp/bookside-lombadas-${largura}.png`, fullPage: true });
      }
    }

    await pagina.evaluate(() => { document.documentElement.dataset.modo = "escuro"; });
    assert.equal(await pagina.locator("html").getAttribute("data-modo"), "escuro");
    await pagina.screenshot({ path: "/tmp/bookside-lombadas-escuro.png", fullPage: true });
    simularFalha = true;
    await pagina.reload();
    await pagina.getByText("Capa indisponível", { exact: true }).first().waitFor();
    await pagina.getByTestId("prateleira").getByText("A Seleção", { exact: true }).waitFor();
    await pagina.getByRole("link", { name: "← Estantes", exact: true }).click();
    await pagina.getByRole("link", { name: "Comparar lombadas experimentais" }).click();
    await pagina.waitForURL(`**${rota}`);
    await pagina.goto(origem + "/estantes/lidos");
    await pagina.getByRole("heading", { name: "lidos", exact: true }).waitFor();
    for (const nome of ["Grade", "Pilha de capas", "Lista", "Prateleiras"]) {
      const modo = pagina.getByRole("radio", { name: nome, exact: true });
      await modo.click();
      assert.equal(await modo.getAttribute("aria-checked"), "true");
    }
    await pagina.getByRole("button", { name: /mostrando capas/ }).click();
    await pagina.getByRole("button", { name: /mostrando lombadas/ }).waitFor();
    assert.equal(externas.some((url) => /api\.groq|generativelanguage|openai/.test(url)), false);
    assert.deepEqual(erros, []);
    console.log("OK: duas edições, quatro larguras, troca de método, medidas, texto, WebP, contingência, tema escuro e retorno pela estante");
  } finally {
    await navegador.close();
  }
}

testar().catch((erro) => { console.error(erro); process.exitCode = 1; });
