const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

const porta = Number(process.env.BOOKSIDE_TEST_PORT ?? 4335);
const local = `http://127.0.0.1:${porta}`;
const projeto = "pjvujkqdgomqtbvbxmlc";
const supabase = `https://${projeto}.supabase.co`;
const usuario = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "ensaio@example.invalid",
  aud: "authenticated",
  role: "authenticated",
  app_metadata: { provider: "email" },
  user_metadata: {},
};
const livros = [
  { id: "demo-1", titulo: "Uma biblioteca à beira do mar", autor: "Autoria fictícia", status: "lendo", paginas: 256, paginaAtual: 96 },
  { id: "demo-2", titulo: "Um título longo para conferir como a leitura funciona em uma janela pequena", autor: "Autoria fictícia", status: "lendo" },
  { id: "demo-3", titulo: "Ensaio sobre bibliotecas", autor: "Autoria fictícia", status: "lido", lidoEm: new Date().toISOString() },
];
const dados = {
  nome: "Helena",
  usuario: "leitora_teste",
  onboardingConcluido: true,
  tourVisto: true,
  meta: 20,
  livros,
};
const inicio = `${local}/inicio/propostas`;
const jwt = (parte) => Buffer.from(JSON.stringify(parte)).toString("base64url");
const expira = Math.floor(Date.now() / 1000) + 3600;
const sessao = {
  user: usuario,
  access_token: `${jwt({ alg: "HS256", typ: "JWT" })}.${jwt({ sub: usuario.id, exp: expira })}.teste`,
  refresh_token: "local-ficticio",
  expires_at: expira,
  expires_in: 3600,
  token_type: "bearer",
};

async function simularNuvem(page, perfil) {
  const desafio = { id: "desafio-demo", titulo: "Ler três livros", tipo: "livros", meta: 3, inicio: "2026-01-01", fim: "2099-12-31" };
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === local) return route.continue();
    if (url.origin !== supabase) return route.abort();

    const headers = { "access-control-allow-origin": "*" };
    if (url.pathname === "/auth/v1/user") return route.fulfill({ headers, json: usuario });
    if (url.pathname === "/rest/v1/perfis") {
      if (route.request().method() === "PATCH") {
        Object.assign(perfil, route.request().postDataJSON().dados);
        return route.fulfill({ headers, json: { id: usuario.id } });
      }
      return route.fulfill({ headers, json: [{ dados: perfil, atualizado_em: "2026-11-29T12:00:00.000Z" }] });
    }
    if (perfil.livros.length) {
      const tabelas = {
        "/rest/v1/desafios": [desafio],
        "/rest/v1/desafio_participantes": [{ desafio_id: desafio.id, usuario_id: usuario.id, progresso: 1 }],
        "/rest/v1/membros": [{ clube_id: "clube-demo", usuario_id: usuario.id }],
        "/rest/v1/clubes": [{ id: "clube-demo", nome: "Clube de ensaio" }],
      };
      if (tabelas[url.pathname]) return route.fulfill({ headers, json: tabelas[url.pathname] });
    }
    return route.fulfill({ headers, json: [] });
  });
  await page.addInitScript(({ projeto, sessao }) => {
    localStorage.setItem(`sb-${projeto}-auth-token`, JSON.stringify(sessao));
  }, { projeto, sessao });
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const page = await browser.newPage({ colorScheme: "light" });
    const erros = [];
    page.on("pageerror", (erro) => erros.push(erro.message));
    await simularNuvem(page, dados);
    const variantes = ["editorial", "cromatico", "expressivo"];
    const larguras = [390, 430, 820, 1280, 1440];
    for (const largura of larguras) {
      await page.setViewportSize({ width: largura, height: 920 });
      for (const variante of variantes) {
        await page.goto(`${inicio}?proposta=${variante}`);
        await page.getByRole("heading", { name: "Olá, Helena" }).waitFor();
        await page.getByRole("button", { name: "Atualizar progresso" }).waitFor();
        await page.getByText("Ler três livros", { exact: true }).waitFor();
        await page.getByText("Clube de ensaio", { exact: true }).waitFor();
        assert.equal(await page.locator(`[data-proposta="${variante}"]`).count(), 2);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${variante} transbordou em ${largura}px`);
        if (process.env.BOOKSIDE_SCREENSHOT_DIR && (largura === 390 || largura === 1440)) {
          await page.screenshot({ path: `${process.env.BOOKSIDE_SCREENSHOT_DIR}/${variante}-${largura}.png`, fullPage: true });
        }
      }
    }

    await page.getByRole("navigation", { name: "Propostas do Início" }).getByRole("link", { name: "Minimalismo Cromático" }).press("Enter");
    await page.waitForURL("**?proposta=cromatico");
    assert.equal(await page.getByRole("link", { name: "Minimalismo Cromático" }).getAttribute("aria-current"), "page");

    await page.getByRole("button", { name: "Atualizar progresso" }).click();
    await page.getByRole("spinbutton", { name: /página/ }).fill("110");
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await page.getByText("110 de 256 págs.").waitFor();
    await page.getByRole("link", { name: "Editorial Expressivo" }).click();
    await page.getByText("110 de 256 págs.").waitFor();
    assert.equal(await page.getByRole("link", { name: /Caderno de leitura/ }).getAttribute("href"), "/caderno");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.getByRole("button", { name: "trocar para o modo escuro" }).click();
    await page.waitForFunction(() => document.documentElement.dataset.modo === "escuro");
    await page.getByRole("link", { name: "Editorial Modular" }).click();
    await page.getByRole("heading", { name: "Lendo agora" }).waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.getByRole("button", { name: "Atualizar progresso" }).click();
    await page.getByRole("button", { name: "Terminei", exact: true }).click();
    await page.getByRole("dialog").filter({ hasText: "Uma biblioteca à beira do mar" }).waitFor();
    assert.deepEqual(erros, []);

    const vazio = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await simularNuvem(vazio, { ...dados, livros: [] });
    await vazio.goto(inicio);
    await vazio.getByText("Nenhuma leitura em andamento").waitFor();
    assert.equal(await vazio.getByRole("link", { name: "Buscar um livro" }).getAttribute("href"), "/buscar");

    console.log("OK três propostas em cinco larguras, alternância por teclado, progresso, navegação, modo escuro e estante vazia");
  } finally {
    await browser.close();
  }
})().catch((erro) => {
  console.error(erro);
  process.exitCode = 1;
});
