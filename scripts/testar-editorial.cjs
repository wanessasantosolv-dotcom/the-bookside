const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

const base = `http://127.0.0.1:${process.env.BOOKSIDE_TEST_PORT ?? 4365}`;
const projeto = "pjvujkqdgomqtbvbxmlc";
const usuario = { id: "11111111-1111-4111-8111-111111111111", email: "leitora@example.invalid", aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {} };
const jwt = (dados) => Buffer.from(JSON.stringify(dados)).toString("base64url");
const expira = Math.floor(Date.now() / 1000) + 3600;
const sessao = { user: usuario, expires_at: expira, access_token: `${jwt({ alg: "HS256", typ: "JWT" })}.${jwt({ sub: usuario.id, exp: expira })}.teste`, refresh_token: "ficticio" };
const dados = {
  nome: "Helena", usuario: "helena", onboardingConcluido: true, tourVisto: true, meta: 20,
  livros: [
    { id: "selecao-local", titulo: "A Seleção", autor: "Kiera Cass", status: "lendo", paginaAtual: 55, paginas: 368, classificacao: { genero: "Fantasia", secundarios: ["Suspense", "Mistério", "Aventura", "Romance", "Drama"], tags: [] }, capa: `${base}/ensaio/capa.jpg` },
    { id: "caraval-local", titulo: "Caraval", autor: "Stephanie Garber", status: "lendo", paginaAtual: 37, paginas: 352 },
  ],
};

async function simularSessao(page, perfil, falhar = false) {
  const headers = { "access-control-allow-origin": "*" };
  await page.addInitScript(({ projeto, sessao }) => {
    if (!localStorage.getItem("bookside-perfil")) localStorage.setItem(`sb-${projeto}-auth-token`, JSON.stringify(sessao));
  }, { projeto, sessao });
  await page.route("**/*", async (interceptacao) => {
    const url = new URL(interceptacao.request().url());
    if (url.origin === base) {
      if (url.pathname === "/ensaio/capa.jpg" && process.env.BOOKSIDE_TEST_COVER) {
        return interceptacao.fulfill({ path: process.env.BOOKSIDE_TEST_COVER, contentType: "image/jpeg" });
      }
      return interceptacao.continue();
    }
    if (url.hostname !== `${projeto}.supabase.co`) return interceptacao.abort();
    if (url.pathname === "/auth/v1/user") return interceptacao.fulfill({ headers, json: usuario });
    if (url.pathname === "/rest/v1/perfis") {
      if (interceptacao.request().method() === "PATCH") {
        Object.assign(perfil, interceptacao.request().postDataJSON().dados);
        return interceptacao.fulfill({ headers, json: { id: usuario.id } });
      }
      return interceptacao.fulfill({ headers, json: [{ dados: perfil, atualizado_em: "2026-11-30T09:00:00Z" }] });
    }
    if (falhar && url.pathname === "/rest/v1/desafios") {
      await new Promise((resolve) => setTimeout(resolve, 750));
      return interceptacao.fulfill({ headers, status: 400, json: { message: "indisponível no teste" } });
    }
    return interceptacao.fulfill({ headers, json: [] });
  });
}

async function executar() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(8500);
    const erros = [];
    page.on("pageerror", (e) => erros.push(e.message));
    await simularSessao(page, structuredClone(dados));
    const seletor = page.getByRole("navigation", { name: "Comparar versões do Início" });
    const nomes = ["Versão atual", "Editorial essencial", "Editorial cromático", "Aplicativo premium", "Premium cromático"];
    await page.goto(base + "/inicio");
    await page.getByText("A Seleção", { exact: true }).filter({ visible: true }).first().waitFor();
    assert.equal(await seletor.count(), 0);
    for (const largura of [360, 390, 430, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width: largura, height: 900 });
      await page.goto(base + "/inicio?visual=atual");
      for (const nome of nomes) {
        const opcao = seletor.getByRole("link", { name: nome });
        await opcao.click();
        await page.locator('nav[aria-label="Comparar versões do Início"] [aria-current="page"]').filter({ hasText: nome }).waitFor();
        await page.getByText("A Seleção", { exact: true }).filter({ visible: true }).first().waitFor();
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nome}, ${largura}px`);
        const direcao = await opcao.getAttribute("href");
        if (process.env.BOOKSIDE_TEST_CAPTURES && (largura === 390 || largura === 1440)) {
          await page.screenshot({ path: `${process.env.BOOKSIDE_TEST_CAPTURES}/${direcao.split("=").pop().replace("/inicio", "atual")}-${largura}.png`, fullPage: true });
        }
      }
    }
    await page.setViewportSize({ width: 390, height: 850 });
    const comunidade = page.getByRole("button", { name: "Comunidade", exact: true });
    await comunidade.click();
    assert.equal(await comunidade.getAttribute("aria-pressed"), "true");
    await page.getByRole("heading", { name: "Amigos", exact: true }).waitFor();
    const abrir = page.getByRole("button", { name: "Atualizar progresso" }).first();
    await abrir.click();
    const painel = page.getByRole("dialog", { name: "Atualizar progresso" });
    await painel.getByRole("spinbutton", { name: "Página atual" }).fill("72");
    assert.ok(await painel.evaluate((elemento) => elemento.getBoundingClientRect().bottom >= innerHeight - 2));
    await painel.getByRole("button", { name: "Salvar progresso" }).click();
    await painel.waitFor({ state: "hidden" });
    await page.getByText("Página 72 de 368").waitFor();
    assert.ok(await abrir.evaluate((elemento) => elemento === document.activeElement));
    await seletor.getByRole("link", { name: "Editorial essencial" }).click();
    await page.getByText("Página 72 de 368").waitFor();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("button", { name: "Atualizar progresso" }).first().click();
    assert.ok(await painel.evaluate((elemento) => elemento.getBoundingClientRect().right >= innerWidth - 2));
    await page.keyboard.press("Escape");
    await painel.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Menu da conta" }).click();
    await page.getByRole("radio", { name: "Escuro", exact: true }).click();
    await page.locator('html[data-modo="escuro"]').waitFor();
    await page.keyboard.press("Escape");
    await page.goto(base + "/inicio?visual=mescla");
    await page.locator('html[data-modo="escuro"]').waitFor();
    if (process.env.BOOKSIDE_TEST_CAPTURES) await page.screenshot({ path: `${process.env.BOOKSIDE_TEST_CAPTURES}/mescla-escuro.png`, fullPage: true });

    for (const rota of ["/estantes", "/descobrir", "/comunidade", "/perfil?aba=jornada", "/livro/selecao-local", "/caderno"]) {
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 880 });
        const resposta = await page.goto(base + rota);
        assert.equal(resposta.status(), 200, rota);
        await page.locator("main").waitFor();
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${rota}, ${width}px`);
      }
    }
    await page.goto(base + "/livro/selecao-local");
    const generos = page.getByRole("region", { name: "Gêneros" });
    await generos.getByRole("button", { name: "Editar gêneros" }).waitFor();
    assert.equal(await generos.getByRole("listitem").count(), 4);
    assert.match(await generos.getByRole("listitem").first().textContent(), /fantasia/i);
    await generos.getByRole("button", { name: "Editar gêneros" }).click();
    assert.equal(await generos.getByRole("button", { name: /^Remover / }).count(), 6);
    const manifest = await (await page.request.get(base + "/manifest.webmanifest")).json();
    assert.equal(manifest.display, "standalone");
    assert.equal(manifest.start_url, "/inicio");
    assert.ok(manifest.icons.some(({ purpose }) => purpose === "maskable"));

    const vazia = await browser.newPage();
    vazia.setDefaultTimeout(8500);
    await simularSessao(vazia, { ...structuredClone(dados), livros: [] }, true);
    await vazia.goto(base + "/inicio?visual=essencial");
    await vazia.getByText("Nenhuma leitura em andamento").waitFor();
    await vazia.getByText(/Não foi possível carregar os desafios/).waitFor();
    assert.deepEqual(erros, []);
    console.log("OK: cinco versões em sete larguras, edição e foco, modo escuro, navegação, manifesto, sessão sintética, biblioteca vazia e falha de API");
  } finally {
    await browser.close();
  }
}

executar().catch((erro) => { console.error(erro); process.exitCode = 1; });
