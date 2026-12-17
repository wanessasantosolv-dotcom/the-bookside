const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const { test } = require("node:test");
const ts = require("typescript");

const raiz = path.join(__dirname, "../src");
const resolver = Module._resolveFilename;
Module._resolveFilename = function (id, ...args) {
  return resolver.call(this, id.startsWith("@/") ? path.join(raiz, id.slice(2)) : id, ...args);
};
require.extensions[".ts"] = (modulo, arquivo) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(arquivo, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  modulo._compile(outputText, arquivo);
};

const { POST } = require("../src/app/api/descobrir/route.ts");
const { executarDescoberta } = require("../src/lib/descoberta-servidor.ts");
const { calcularNumeros, diasDeLeitura } = require("../src/lib/numeros.ts");
const { lidosNoAno } = require("../src/lib/estantes.ts");
const { diasDeLeituraNoAno, anosComLeitura } = require("../src/lib/jornada.ts");
const { livrosDoMes } = require("../src/lib/journal.ts");
const { calcularProgresso } = require("../src/lib/desafios.ts");
const { useCelebracao, celebrar } = require("../src/lib/celebrar.ts");

const livro = { id: "obra", titulo: "Uma obra", autor: "Autora", paginas: 200, status: "lido" };
const leitura = {
  ...livro,
  iniciadoEm: "2025-02-03T12:00:00Z",
  lidoEm: "2025-02-04T12:00:00Z",
  releituras: [
    { lidoEm: "2024-01-01T12:00:00Z", lidoSoAno: true, nota: 3 },
    { lidoEm: "2025-02-01T12:00:00Z", lidoSoMes: true, nota: 4 },
  ],
};

test("meta, números, Jornada e diário preservam o histórico e sua precisão", () => {
  assert.equal(lidosNoAno([leitura], 2024), 1);
  assert.equal(lidosNoAno([leitura], 2025), 2);
  assert.equal(lidosNoAno([leitura, leitura], 2025), 2);
  assert.equal(lidosNoAno([{ ...leitura, status: "lendo" }], 2025), 1);
  assert.equal(calcularNumeros([leitura], 3, 2025, new Date(2026, 0, 1)).lidos.length, 2);
  assert.deepEqual(anosComLeitura([leitura], new Date(2026, 0, 1)), [2026, 2025, 2024]);
  assert.equal(diasDeLeituraNoAno([leitura], 2025, new Date(2026, 0, 1)), 2);
  assert.equal(livrosDoMes([leitura], "2024-01").length, 0);
  assert.equal(livrosDoMes([leitura], "2025-02").length, 2);
  assert.equal(diasDeLeitura({ ...leitura, lidoSoMes: true }), null);
});

test("desafio de período só recebe datas parciais que cabem por inteiro", () => {
  const progresso = (inicio, fim) => calcularProgresso({ tipo: "livros", inicio, fim }, [leitura]).progresso;
  assert.equal(progresso("2025-02-01", "2025-02-28"), 2);
  assert.equal(progresso("2025-02-01", "2025-02-04"), 1);
  assert.equal(progresso("2024-01-01", "2024-01-31"), 0);
  assert.equal(progresso("2024-01-01", "2024-12-31"), 1);
});

test("celebração mantém a ordem e ignora notificações duplicadas", () => {
  const a = { tipo: "livro", livroId: "a", titulo: "A" };
  const b = { tipo: "livro", livroId: "b", titulo: "B" };
  celebrar(a);
  celebrar(a);
  celebrar(b);
  assert.equal(useCelebracao.getState().atual.livroId, "a");
  assert.equal(useCelebracao.getState().pendentes.length, 1);
  useCelebracao.getState().fechar();
  assert.equal(useCelebracao.getState().atual.livroId, "b");
  useCelebracao.getState().fechar();
  assert.equal(useCelebracao.getState().atual, null);
});

test("descoberta rejeita corpo inválido após autenticação, e ignora sementes inválidas", async (t) => {
  const condicoes = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"];
  const ambiente = condicoes.map((nome) => process.env[nome]);
  process.env[condicoes[0]] = "https://supabase.example";
  process.env[condicoes[1]] = "chave-ficticia";
  t.after(() => condicoes.forEach((nome, i) => {
    if (ambiente[i] === undefined) delete process.env[nome];
    else process.env[nome] = ambiente[i];
  }));
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "https://supabase.example/auth/v1/user");
    return Response.json({ id: "conta-ficticia" });
  });
  assert.equal((await POST(new Request("http://localhost/api/descobrir"))).status, 401);
  const req = new Request("http://localhost/api/descobrir", {
    method: "POST", headers: { authorization: "Bearer ficticio" }, body: "null",
  });
  assert.equal((await POST(req)).status, 400);
  assert.deepEqual((await executarDescoberta({ sementes: [null, "inválida"] })).resultados, []);
});

test("a rota mantém evidências e isola o cache por conta e exclusões", async (t) => {
  const variaveis = {
    NEXT_PUBLIC_SUPABASE_URL: "https://supabase.example",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "ficticia",
    GEMINI_API_KEY: "ficticia",
    GEMINI_MODEL: "modelo-ficticio",
  };
  const anteriores = Object.keys(variaveis).map((nome) => [nome, process.env[nome]]);
  Object.assign(process.env, variaveis);
  t.after(() => anteriores.forEach(([nome, valor]) => {
    if (valor === undefined) delete process.env[nome];
    else process.env[nome] = valor;
  }));

  let pesquisas = 0;
  const limites = [];
  t.mock.method(globalThis, "fetch", async (entrada, opcoes) => {
    const host = new URL(entrada).hostname;
    if (host === "supabase.example") {
      const url = new URL(entrada);
      const conta = opcoes.headers.Authorization.split(" ")[1];
      if (url.pathname === "/auth/v1/user") return Response.json({ id: conta });
      assert.equal(url.pathname, "/rest/v1/rpc/consumir_limite_descoberta");
      assert.equal(opcoes.method, "POST");
      assert.equal(opcoes.headers.apikey, "ficticia");
      limites.push(conta);
      return Response.json(true);
    }
    if (host === "www.googleapis.com") return Response.json({ items: [{
      id: "piranesi", volumeInfo: {
        title: "Piranesi", authors: ["Susanna Clarke"], language: "pt",
        imageLinks: { thumbnail: "https://capas.example/piranesi.png" },
      },
    }] });
    assert.equal(host, "generativelanguage.googleapis.com");
    const corpo = JSON.parse(opcoes.body);
    if (corpo.tools) {
      pesquisas++;
      return Response.json({ candidates: [{
        content: { parts: [{ text: "Piranesi é uma recomendação." }] },
        groundingMetadata: {
          groundingChunks: [{}, { web: { title: "Revista Literária", uri: "https://revista.example/piranesi" } }],
          groundingSupports: [{ segment: { text: "Lemos Piranesi." }, groundingChunkIndices: [1] }],
        },
      }] });
    }
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ livros: [
      null, { titulo: "Piranesi", autor: "Susanna Clarke", paginas: [0] },
      { titulo: "Inventado", autor: "Autora Fictícia", paginas: [1] },
    ] }) }] } }] });
  });
  const buscar = async (conta, excluir = []) => {
    const r = await POST(new Request("http://localhost/api/descobrir", {
      method: "POST", headers: { authorization: `Bearer ${conta}` },
      body: JSON.stringify({ consulta: "literatura", excluir }),
    }));
    assert.equal(r.status, 200);
    return r.json();
  };
  const primeira = await buscar("conta-a");
  assert.equal(primeira.resultados.length, 1);
  assert.equal(primeira.resultados[0].livro.titulo, "Piranesi");
  assert.equal(primeira.resultados[0].fontes[0].url, "https://revista.example/piranesi");
  await buscar("conta-a");
  assert.equal(pesquisas, 1);
  await buscar("conta-b");
  assert.equal(pesquisas, 2);
  assert.deepEqual((await buscar("conta-a", ["Piranesi"])).resultados, []);
  assert.equal(pesquisas, 3);
  assert.deepEqual(limites, ["conta-a", "conta-b", "conta-a"]);
});

test("descoberta limita o corpo e falha de forma segura se o controle de cota estiver indisponível", async (t) => {
  const variaveis = { NEXT_PUBLIC_SUPABASE_URL: "https://supabase.example", NEXT_PUBLIC_SUPABASE_ANON_KEY: "ficticia" };
  const anteriores = Object.keys(variaveis).map((nome) => [nome, process.env[nome]]);
  Object.assign(process.env, variaveis);
  t.after(() => anteriores.forEach(([nome, valor]) => {
    if (valor === undefined) delete process.env[nome];
    else process.env[nome] = valor;
  }));
  let chamadas = 0;
  let cota = Response.json(false);
  t.mock.method(globalThis, "fetch", async (entrada, opcoes) => {
    const url = new URL(entrada);
    assert.equal(url.hostname, "supabase.example", "nenhuma chamada externa antes da cota");
    if (url.pathname === "/auth/v1/user") return Response.json({ id: "conta-cota-teste" });
    assert.equal(url.pathname, "/rest/v1/rpc/consumir_limite_descoberta");
    assert.equal(opcoes.headers.Authorization, "Bearer teste");
    chamadas++;
    return cota;
  });
  const enviar = (body, headers = {}) => POST(new Request("http://localhost/api/descobrir", {
    method: "POST", headers: { authorization: "Bearer teste", ...headers }, body,
  }));
  assert.equal((await enviar(JSON.stringify({ consulta: "x".repeat(65536) }))).status, 413);
  assert.equal((await enviar("{}", { "content-length": "65537" })).status, 413);
  assert.equal((await enviar("[]")).status, 400);
  assert.equal(chamadas, 0);
  assert.equal((await enviar('{"consulta":"romance"}')).status, 429);
  cota = Response.json(false);
  assert.equal((await enviar('{"consulta":"romance","rapida":true}')).status, 429);
  cota = Response.json({ erro: "rpc indisponível" }, { status: 500 });
  assert.equal((await enviar('{"consulta":"romance"}')).status, 503);
  cota = Response.json({ resultado: true });
  assert.equal((await enviar('{"consulta":"romance"}')).status, 503);
  assert.equal(chamadas, 4);
});

test("proxy de capas valida cada destino, rejeita SVG e limita tamanho", async (t) => {
  const { NextRequest } = require("next/server");
  const { GET } = require("../src/app/api/imagem/route.ts");
  const req = (url) => new NextRequest("http://localhost/api/imagem?url=" + encodeURIComponent(url));
  let chamadas = [];
  let respostas = [];
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    chamadas.push(String(url));
    assert.equal(opts.redirect, "manual");
    return respostas.shift();
  });
  assert.equal((await GET(req("https://site-nao-permitido.example/capa.png"))).status, 400);
  assert.equal((await GET(req("https://books.google.com:444/capa.png"))).status, 400);
  assert.equal((await GET(req("https://usuario@books.google.com/capa.png"))).status, 400);
  assert.equal(chamadas.length, 0);

  respostas = [new Response(null, { status: 302, headers: { location: "https://site-nao-permitido.example/capa.png" } })];
  assert.equal((await GET(req("https://books.google.com/capa.png"))).status, 400);
  assert.equal(chamadas.length, 1);

  respostas = [new Response(null, { status: 302, headers: { location: "https://covers.openlibrary.org/capa.png" } }),
    new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "content-type": "image/png" } })];
  const imagem = await GET(req("https://books.google.com/capa.png"));
  assert.equal(imagem.status, 200);
  assert.equal(imagem.headers.get("x-content-type-options"), "nosniff");
  assert.equal(imagem.headers.get("content-type"), "image/png");
  assert.ok(imagem.headers.get("content-security-policy").includes("sandbox"));
  assert.deepEqual(chamadas.slice(-2), ["https://books.google.com/capa.png", "https://covers.openlibrary.org/capa.png"]);

  respostas = [new Response("<svg/>", { headers: { "content-type": "image/svg+xml" } })];
  assert.equal((await GET(req("https://books.google.com/capa.svg"))).status, 404);
  respostas = [new Response(new Uint8Array([1]), { headers: { "content-type": "image/png", "content-length": String(11 * 1024 * 1024) } })];
  assert.equal((await GET(req("https://books.google.com/capa.png"))).status, 413);
});

test("a sincronização isola rascunhos e não grava quando a leitura remota falha", async (t) => {
  const moduloSupabase = require("../src/lib/supabase.ts");
  const { usePerfil } = require("../src/lib/perfil-store.ts");
  const chaves = new Map([
    ["bookside-perfil-dono", "conta-a"],
    ["bookside-perfil-pendente", JSON.stringify({ usuario: "conta-a", em: "2025-01-01", campos: ["nome"] })],
  ]);
  const storage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (chave) => chaves.get(chave) ?? null,
    setItem: (chave, valor) => chaves.set(chave, valor),
    removeItem: (chave) => chaves.delete(chave),
  } });
  t.after(() => {
    if (storage) Object.defineProperty(globalThis, "localStorage", storage);
    else delete globalThis.localStorage;
  });

  const original = moduloSupabase.supabase;
  t.after(() => { moduloSupabase.supabase = original; });
  let falhar = false;
  let tentativas = 0;
  moduloSupabase.supabase = {
    from: () => ({
      select: () => ({
        eq: (_campo, id) => ({
          maybeSingle: async () => falhar ? { error: { code: "offline" } } : {
            data: { dados: { nome: id }, atualizado_em: "2025-02-01T00:00:00Z" },
          },
        }),
      }),
      update: () => { tentativas++; throw Error("gravação inesperada"); },
    }),
  };
  const { carregarPerfil, salvarPerfil, useNuvem } = require("../src/lib/nuvem.ts");
  usePerfil.setState({ nome: "rascunho da conta A" });
  await carregarPerfil({ id: "conta-b" });
  assert.equal(usePerfil.getState().nome, "conta-b");
  assert.equal(JSON.parse(chaves.get("bookside-perfil-anterior-conta-a")).dados.nome, "rascunho da conta A");
  assert.equal(chaves.get("bookside-perfil-dono"), "conta-b");
  falhar = true;
  await salvarPerfil("conta-b");
  assert.equal(tentativas, 0);
  assert.equal(useNuvem.getState().estado, "erro");
});

const { baralho, sortearCarta } = require("../src/lib/cartas-clube.ts");
const { organiza, modoDe, vezDe, conviteVencido, media } = require("../src/lib/clubes.ts");

test("clubes: as 16 cartas não se repetem e uma rodada esgotada termina", () => {
  assert.equal(baralho.length, 16);
  const usadas = [];
  for (let i = 0; i < baralho.length; i++) {
    const n = sortearCarta(usadas, i % 2 ? .999999 : 0);
    assert.ok(Number.isInteger(n) && n >= 0 && n < baralho.length);
    assert.ok(!usadas.includes(n));
    usadas.push(n);
  }
  assert.equal(new Set(usadas).size, baralho.length);
  assert.equal(sortearCarta(usadas, .5), null);
  assert.equal(sortearCarta([], 0), 0);
});

test("clubes: papéis de organização e modo de escolha padrão", () => {
  for (const papel of ["moderadora", "organizadora"]) assert.equal(organiza(papel), true);
  for (const papel of ["membro", null, undefined]) assert.equal(organiza(papel), false);
  assert.equal(modoDe({ escolha: null }), "fila");
  for (const escolha of ["fila", "votacao", "rodizio", "moderadora", "sorteio"]) {
    assert.equal(modoDe({ escolha }), escolha);
  }
});

test("clubes: rodízio ignora sugestões e volta ao primeiro membro", () => {
  const membros = ["a", "b", "c"].map(usuario_id => ({ usuario_id }));
  const livro = (sugerido_por, estado, criado_em) => ({ sugerido_por, estado, criado_em, iniciado_em: null });
  assert.equal(vezDe([], []), null);
  assert.equal(vezDe([], membros).usuario_id, "a");
  const livros = [livro("a", "lido", "2026-01-01"), livro("b", "lendo", "2026-02-01"), livro("c", "sugerido", "2026-03-01")];
  assert.equal(vezDe(livros, membros).usuario_id, "c");
  assert.equal(vezDe([...livros, livro("c", "lido", "2026-04-01")], membros).usuario_id, "a");
  assert.equal(vezDe([livro("ex-membro", "lido", "2026-04-01")], membros).usuario_id, "a");
});

test("clubes: validade dos convites e avaliações ausentes", () => {
  assert.equal(conviteVencido({ codigo_expira_em: null }), false);
  assert.equal(conviteVencido({ codigo_expira_em: new Date(Date.now() - 60000).toISOString() }), true);
  assert.equal(conviteVencido({ codigo_expira_em: new Date(Date.now() + 60000).toISOString() }), false);
  assert.equal(media([null, undefined, 0]), null);
  assert.equal(media([4, null, 0, 5]), 4.5);
});


test("catálogo: título em português encontra o original mesmo com muitos resultados", async (t) => {
  const { buscaDoApp, traducoesDoTitulo } = require("../src/lib/catalogo.ts");
  assert.deepEqual(await traducoesDoTitulo("Um Teto Todo Seu"), [{ titulo: "A Room of One's Own", autor: "Virginia Woolf" }]);
  const volume = (id, title, authors, language, thumbnail) => ({ id, volumeInfo: { title, authors, language, imageLinks: thumbnail ? { thumbnail } : undefined }});
  const buscadas = [];
  t.mock.method(globalThis, "fetch", async (entrada) => {
    const url = new URL(entrada, "https://bookside.example");
    if (url.hostname === "openlibrary.org") return Response.json({ docs: [] });
    assert.equal(url.pathname, "/api/livros");
    const q = url.searchParams.get("q");
    buscadas.push(q);
    if (q.includes("A Room of One's Own")) return Response.json({ items: [
      volume("errado", "A Room of One's Own", ["Outra Autora"], "en", "https://capas.example/errada.jpg"),
      volume("original", "A Room of One's Own", ["Virginia Woolf"], "en", "https://capas.example/original.jpg"),
    ] });
    return Response.json({ items: [
      volume("pt", "Um Teto Todo Seu", ["Virginia Woolf"], "pt"),
      volume("pt-capa", "Um Teto Todo Seu", ["Virginia Woolf"], "pt", "https://capas.example/pt.jpg"),
      ...[1,2,3,4].map(i => volume("outro"+i, "Outro livro "+i, ["Outra Autora"], "pt")),
    ] });
  });
  const livros = await buscaDoApp("Um Teto Todo Seu");
  assert.equal(livros[0].id, "gb-pt-capa");
  assert.equal(livros[1].id, "gb-original");
  assert(!livros.some(l => l.id === "gb-errado"));
  assert(buscadas.some(q => q.includes("A Room of One's Own")));
});

test("catálogo: as traduções também são descobertas por apelidos do Wikidata", async (t) => {
  const { traducoesDoTitulo } = require("../src/lib/catalogo.ts");
  t.mock.method(globalThis, "fetch", async (entrada) => {
    const url = new URL(entrada);
    assert.equal(url.hostname, "www.wikidata.org");
    if (url.searchParams.get("action") === "wbsearchentities") return Response.json({search:[{id:"Q1"}]});
    if (url.searchParams.get("ids") === "Q1") return Response.json({entities:{Q1:{
      labels:{pt:{value:"Título alternativo"},en:{value:"Original title"}},
      aliases:{pt:[{value:"Título pesquisado"}]},
      claims:{P50:[{mainsnak:{datavalue:{value:{id:"Q2"}}}}]},
    }}});
    return Response.json({entities:{Q2:{labels:{en:{value:"Example Author"}}}}});
  });
  const alternativas = await traducoesDoTitulo("Título pesquisado");
  assert.deepEqual(alternativas[0], {titulo:"Original title",autor:"Example Author"});
});

test("catálogo: aceita capas claras em proporções válidas e rejeita imagens minúsculas", async (t) => {
  const { pareceCapa } = require("../src/lib/catalogo.ts");
  const original = globalThis.Image;
  t.after(() => { if (original === undefined) delete globalThis.Image; else globalThis.Image = original; });
  globalThis.Image = class {
    set src(url) {
      this.naturalWidth = url.includes("minima") ? 1 : 100;
      this.naturalHeight = url.includes("minima") ? 1 : 125;
      queueMicrotask(() => this.onload());
    }
  };
  assert(await pareceCapa("https://capas.example/clara.jpg"));
  assert.equal(await pareceCapa("https://capas.example/minima.jpg"), false);
});


test("analytics: opt-in de configuração, corpo fechado, autenticação e cota obrigatórios", async (t) => {
  const { POST: analytics } = require("../src/app/api/analytics/route.ts");
  const variaveis = {
    NEXT_PUBLIC_ANALYTICS_ENABLED: "false", GA_MEASUREMENT_ID: "G-TESTE",
    GA_API_SECRET: "segredo-ficticio", NEXT_PUBLIC_SUPABASE_URL: "https://supabase.example",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "chave-ficticia", VERCEL_ENV: "production",
    NEXT_PUBLIC_VERCEL_ENV: "production",
  };
  const anteriores = Object.keys(variaveis).map(nome => [nome, process.env[nome]]);
  Object.assign(process.env, variaveis);
  t.after(() => anteriores.forEach(([nome, valor]) => {
    if (valor === undefined) delete process.env[nome];
    else process.env[nome] = valor;
  }));
  const chamadas = [];
  let cota = true, falhaCota = false;
  t.mock.method(globalThis, "fetch", async (entrada, opts) => {
    const url = String(entrada);
    chamadas.push(url);
    if (url.endsWith("/auth/v1/user")) return Response.json({ id: "conta-privada", email: "privado@example.org" });
    if (url.endsWith("/rpc/consumir_limite_analytics")) return falhaCota ? new Response(null, {status: 500}) : Response.json(cota);
    assert.match(url, /^https:\/\/www\.google-analytics\.com\/mp\/collect\?/);
    assert.equal(opts.headers.Authorization, undefined);
    assert.deepEqual(JSON.parse(opts.body), {
      client_id: "12345.98765",
      consent: { ad_user_data: "DENIED", ad_personalization: "DENIED" },
      events: [{name: "login"}],
    });
    return new Response(null, {status: 204});
  });
  const evento = { evento: "login", cliente: "12345.98765" };
  const req = (corpo = evento, auth = "Bearer ficticio", origin = "https://bookside.example") => new Request("https://bookside.example/api/analytics", {
    method: "POST", headers: { origin, authorization: auth, "content-type": "application/json" }, body: JSON.stringify(corpo),
  });
  assert.equal((await analytics(req())).status, 404);
  process.env.NEXT_PUBLIC_ANALYTICS_ENABLED = "true";
  process.env.VERCEL_ENV = "preview";
  assert.equal((await analytics(req())).status, 404);
  process.env.VERCEL_ENV = "production";
  assert.equal((await analytics(req(evento, "", "https://outro.example"))).status, 403);
  assert.equal((await analytics(req(evento, ""))).status, 401);
  assert.equal((await analytics(req({...evento, email: "privado@example.org"}))).status, 400);
  assert.equal((await analytics(req({...evento, cliente: "a".repeat(600)}))).status, 413);
  assert.equal(chamadas.length, 0);
  cota = false;
  assert.equal((await analytics(req())).status, 429);
  assert.equal(chamadas.length, 2);
  falhaCota = true;
  assert.equal((await analytics(req())).status, 503);
  assert.equal(chamadas.length, 4);
  falhaCota = false; cota = true;
  assert.equal((await analytics(req())).status, 204);
  assert.equal(chamadas.length, 7);
});


test("analytics: consentimento não presumido, recusa remove o identificador", (t) => {
  const { lerConsentimento, alterarConsentimento, chaveConsentimento, clienteValido, eventoValido } = require("../src/lib/analytics-consent.ts");
  const dados = new Map([["bookside-analytics-client-v1", "123.456"]]);
  const anterior = globalThis.window;
  globalThis.window = {
    localStorage: { getItem: k => dados.get(k) ?? null, setItem: (k,v) => dados.set(k,v), removeItem: k => dados.delete(k) },
    dispatchEvent: () => {},
  };
  t.after(() => { if (anterior === undefined) delete globalThis.window; else globalThis.window = anterior; });
  assert.equal(lerConsentimento(), null);
  alterarConsentimento("aceito");
  assert.equal(lerConsentimento(), "aceito");
  assert.equal(dados.get(chaveConsentimento), "aceito");
  alterarConsentimento("recusado");
  assert.equal(lerConsentimento(), "recusado");
  assert.equal(dados.has("bookside-analytics-client-v1"), false);
  assert.equal(clienteValido("123.456"), true);
  assert.equal(clienteValido("nome@email.example"), false);
  assert.equal(eventoValido("sign_up"), true);
  assert.equal(eventoValido("texto_livre"), false);
});
