const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const Module = require("module");
const ts = require("typescript");

const raiz = require("path").join(__dirname, "../src/");
const resolver = Module._resolveFilename;
Module._resolveFilename = function (pedido, ...resto) {
  return resolver.call(this, pedido.startsWith("@/") ? raiz + pedido.slice(2) : pedido, ...resto);
};
for (const ext of [".ts", ".tsx"])
  require.extensions[ext] = (modulo, arquivo) => {
    const { outputText } = ts.transpileModule(fs.readFileSync(arquivo, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX },
    });
    modulo._compile(outputText, arquivo);
  };
const guardado = {};
global.localStorage = { getItem: (k) => guardado[k] ?? null, setItem: (k, v) => (guardado[k] = v), removeItem: (k) => delete guardado[k] };


const { calcularSelosLiterarios, montarSeries, classificarSeries, agruparSeries, atualizarRegistro, serieDe, SERIES_NO_PERFIL_ALHEIO } = require("../src/lib/conquistas.ts");
const { mesclarPerfis } = require("../src/lib/mesclar.ts");

const livro = (i, extra = {}) => ({ id: "l" + i, titulo: "Livro " + i, autor: "Autora " + i, status: "lido", paginas: 300, lidoEm: "2026-03-10T12:00:00Z", ...extra });
const lidos = (n) => Array.from({ length: n }, (_, i) => livro(i));
const calcular = (livros, meta = null) => calcularSelosLiterarios({ livros, meta });
const agora = new Date("2026-12-09T12:00:00Z");
const registrar = (antes, livros, porAcao = true, quando = agora) => atualizarRegistro(antes, calcular(livros), porAcao, true, quando);

test("selos do mesmo assunto formam uma série só, sem ids repetidos", () => {
  const selos = calcular(lidos(12), 20);
  assert.equal(new Set(selos.map((s) => s.id)).size, selos.length);
  const series = montarSeries(selos);
  assert.equal(new Set(series.map((s) => s.id)).size, series.length);
  const livros = series.find((s) => s.id === "lidos");
  assert.equal(livros.ganhos, 3);
  assert.equal(livros.nome, "Dez vidas");
  assert.equal(serieDe("calhamaco"), "tijolo");
  assert.equal(serieDe("meta-extra-2026"), "meta-2026");
  assert.ok(SERIES_NO_PERFIL_ALHEIO.every((s) => series.some((x) => x.id.startsWith(s)) || s === "foco" || s === "sequencia"));
});

test("o que já foi registrado continua ganho, mesmo sem os livros", () => {
  const antes = { calhamaco: { id: "calhamaco", nome: "O calhamaço", categoria: "Uma vida entre livros", alvo: 1, valor: 1, livros: [], registradoEm: "2025-01-01T00:00:00Z" } };
  const r = registrar(antes, []);
  assert.equal(r.selos.calhamaco.retiradoEm, undefined);
  assert.equal(montarSeries(calcular([]), r.selos).find((s) => s.id === "tijolo").ganhos, 1);
});

test("só comemora o que chega por uma ação da pessoa", () => {
  assert.equal(registrar({}, lidos(1), false).novos.length, 0);
  assert.ok(registrar({}, lidos(1), true).novos.some((s) => s.id === "lidos-1"));
});

test("marcar e desfazer no mesmo dia retira o selo; depois de um dia, fica", () => {
  const { selos } = registrar({}, lidos(1));
  const desfeito = registrar(selos, [], true, new Date("2026-12-09T20:00:00Z"));
  assert.ok(desfeito.selos["lidos-1"].retiradoEm);
  assert.equal(montarSeries(calcular([]), desfeito.selos).find((s) => s.id === "lidos").ganhos, 0);
  assert.equal(registrar(selos, [], true, new Date("2026-12-11T12:00:00Z")).selos["lidos-1"].retiradoEm, undefined);
  assert.equal(registrar(selos, [], false).selos["lidos-1"].retiradoEm, undefined);
  const deNovo = registrar(desfeito.selos, lidos(1), true, new Date("2026-12-09T21:00:00Z"));
  assert.equal(deNovo.selos["lidos-1"].retiradoEm, undefined);
});

test("a junção com a nuvem não traz de volta um selo retirado", () => {
  const { selos } = registrar({}, lidos(1));
  const retirado = registrar(selos, [], true, new Date("2026-12-09T13:00:00Z")).selos;
  const juntar = (remoto, local) => mesclarPerfis({ selosLiterarios: remoto }, { selosLiterarios: local }, new Set(), []).selosLiterarios["lidos-1"];
  assert.ok(juntar(selos, retirado).retiradoEm);
  assert.ok(juntar(retirado, selos).retiradoEm);
});


test("níveis pendentes de séries já desbloqueadas têm contagem explícita", () => {
  const serie = montarSeries(calcular(lidos(12))).find(s => s.id === "lidos");
  assert.equal(serie.categoria, "Uma vida entre livros");
  assert.equal(serie.ganhos, 3);
  assert.equal(serie.proxima.indice, 4);
  assert.equal(serie.proxima.valor, 12);
  assert.equal(serie.proxima.alvo, 25);
  assert.equal(serie.proxima.contagem, "12 de 25 livros");
  assert.equal(serie.proxima.falta, "faltam 13 livros");
  assert.equal(serie.niveis[0].ganho, true);
  assert.equal(serie.niveis[3].ganho, false);
});

test("classificação separa próximos, em andamento, não iniciados e completos sem repetir selos", () => {
  const series = montarSeries(calcular(lidos(12), 20));
  const { proximas, emAndamento, aConquistar, completas } = classificarSeries(series);
  const todos = [...proximas, ...emAndamento, ...aConquistar, ...completas];
  assert.equal(todos.length, series.filter(s => !s.segredo || s.ganhos).length);
  assert.equal(new Set(todos.map(s => s.id)).size, todos.length);
  assert.ok(proximas.length <= 3);
  assert.ok(proximas.every((s,i) => s.proxima && s.progresso > 0 && (!i || proximas[i-1].progresso >= s.progresso)));
  assert.ok([...proximas, ...emAndamento].some(s => s.id === "lidos"));
  assert.ok(aConquistar.every(s => s.proxima && s.ganhos === 0 && !s.progresso));
  assert.ok(completas.every(s => !s.proxima && s.ganhos === s.niveis.length));
  assert.ok(!todos.some(s => s.segredo && !s.ganhos));
  const grupos = agruparSeries(todos);
  assert.equal(grupos.flatMap(g => g.itens).length, todos.length);
  assert.ok(grupos.every(g => g.itens.every(s => s.categoria === g.categoria)));
});

test("zero progresso continua visível e critérios de objetivo único não inventam números", () => {
  const series = montarSeries(calcular([]));
  const livros = series.find(s => s.id === "lidos");
  const clube = series.find(s => s.id === "primeiro-clube");
  assert.equal(livros.proxima.valor, 0);
  assert.equal(clube.proxima.contagem, "");
  assert.equal(clube.proxima.como, "entrar num clube do livro");
  assert.ok(classificarSeries(series).aConquistar.includes(clube));
});


test("Tijolão explica o tamanho do próximo livro, não páginas soltas", () => {
  const serie = montarSeries(calcular([livro(1, { paginas: 499 })])).find(s => s.id === "tijolo");
  assert.equal(serie.proxima.alvo, 500);
  assert.equal(serie.proxima.contagem, "Maior livro concluído: 499 páginas");
  assert.equal(serie.proxima.falta, "Termine um livro de 500 páginas ou mais");
  const ganho = montarSeries(calcular([livro(1, { paginas: 500 })])).find(s => s.id === "tijolo");
  assert.equal(ganho.ganhos, 1);
  assert.equal(ganho.proxima.alvo, 600);
});

test("o livro de 999 páginas explica o recorde mas não conta para o nível de 1000", () => {
  const short = livro(1, { paginas: 501 });
  const long = livro(2, { paginas: 999 });
  const tie = livro(3, { paginas: 999 });
  const unfinished = livro(4, { paginas: 1500, status: "lendo", lidoEm: undefined });
  const serie = montarSeries(calcular([short, long, tie, unfinished])).find(s => s.id === "tijolo");
  assert.equal(serie.proxima.alvo, 1000);
  assert.equal(serie.proxima.valor, 999);
  assert.deepEqual(serie.recordistas.map(l => [l.id, l.paginas]), [[long.id, 999], [tie.id, 999]]);
  assert.equal(serie.recordistas[0].origemPaginas, "estante");
  assert.deepEqual(serie.niveis.find(n => n.alvo === 500).livros.map(l => l.id), [long.id, tie.id, short.id]);
  assert.deepEqual(serie.niveis.find(n => n.alvo === 800).livros.map(l => l.id), [long.id, tie.id]);
  assert.deepEqual(serie.niveis.find(n => n.alvo === 1000).livros, []);
});

test("recorde abaixo de 500 páginas também identifica o livro, sem ganhar selo", () => {
  const serie = montarSeries(calcular([livro(1, { paginas: 400 })])).find(s => s.id === "tijolo");
  assert.equal(serie.ganhos, 0);
  assert.equal(serie.recordistas[0].paginas, 400);
  assert.deepEqual(serie.niveis[0].livros, []);
});

test("a lista de fontes preserva contribuições por releitura e por páginas", () => {
  const l = livro(1, { paginas: 200, releituras: [{ lidoEm: "2025-03-01" }] });
  const series = montarSeries(calcular([l]));
  assert.equal(series.find(s => s.id === "lidos").niveis[1].livros[0].detalhe, "2 leituras contabilizadas");
  assert.equal(series.find(s => s.id === "paginas").niveis[0].livros[0].detalhe, "400 páginas contabilizadas");
  assert.equal(series.find(s => s.id === "releituras").niveis[0].livros[0].detalhe, "1 releitura");
});

test("a maior sequência mostra apenas livros com registros nos dias do recorde", () => {
  const a = livro(1, { diasLeitura: ["2026-03-01", "2026-03-02"] });
  const b = livro(2, { diasLeitura: ["2026-03-03"] });
  const c = livro(3, { lidoEm: "2026-04-05", diasLeitura: ["2026-04-01"] });
  const serie = montarSeries(calcular([a,b,c])).find(s => s.id === "sequencia");
  assert.deepEqual(serie.niveis[0].livros.map(l => l.id), [a.id,b.id]);
});

test("co-read identifica livros das leituras conjuntas, incluindo repetição", () => {
  const a = livro(1);
  const serie = montarSeries(calcularSelosLiterarios({ livros: [], meta: null, juntas: 2, livrosJuntos: [a,a] })).find(s => s.id === "juntas");
  assert.equal(serie.niveis[1].livros[0].detalhe, "2 leituras contabilizadas");
});

test("páginas inválidas não envenenam o recorde e a soma", () => {
  const selos = calcular([livro(1,{paginas:999}),livro(2,{paginas:NaN}),livro(3,{paginas:Infinity}),livro(4,{paginas:-15}),livro(5,{paginas:22.5})]);
  assert.equal(selos.find(s=>s.id==="tijolo-1000").valor,999);
  assert.equal(selos.find(s=>s.id==="paginas-1000").valor,999);
});

test("obras concluídas continuam contando enquanto são relidas", () => {
  const a = livro(1,{autor:"Ana  Silva", paginas:120, status:"lendo", lidoEm:undefined, releituras:[{lidoEm:"2025-01-02"}], autoriaGenero:"feminina"});
  const b = livro(2,{autor:"ana silva",paginas:130});
  const selos = calcular([a,b]);
  assert.equal(selos.find(s=>s.id==="pequenos-gigantes").valor,2);
  assert.equal(selos.find(s=>s.id==="autor-coracao").valor,2);
  assert.equal(selos.find(s=>s.id==="mulheres-5").valor,1);
});

test("nomes e códigos equivalentes de países não duplicam a contagem", () => {
  const selos=calcular([livro(1,{autoriaPais:{nome:"Brasil",codigo:"BR"}}),livro(2,{autoriaPais:{nome:"Brazil"}}),livro(3,{autoriaPais:{nome:"Nigéria"}})]);
  assert.equal(selos.find(s=>s.id==="paises-5").valor,2);
  assert.equal(selos.find(s=>s.id==="brasileiros").valor,2);
  assert.equal(selos.find(s=>s.id==="africa").valor,1);
  assert.equal(selos.find(s=>s.id==="continentes").valor,2);
});

test("camaleão mostra todos os formatos que faltam", () => {
  const s=montarSeries(calcular([livro(1,{formato:"fisico"}),livro(2,{formato:"fisico"})])).find(s=>s.id==="todos-formatos");
  assert.equal(s.proxima.contagem,"Papel 2/1 · e-book 0/1 · áudio 0/1");
  assert.equal(s.proxima.falta,"Faltam: 1 em e-book · 1 em áudio");
});

test("foco e áudio exibem minutos restantes, não arredondam para uma hora", () => {
  const selos=montarSeries(calcular([livro(1,{sessoes:[{minutos:599,em:"2026-03-01"},{minutos:-99}],formato:"audio",minutosOuvidos:599})]));
  for(const id of ["foco","horas-audio"]) {
    const s=selos.find(s=>s.id===id);
    assert.equal(s.proxima.contagem,"9 h 59 min de 10 h");
    assert.equal(s.proxima.falta,"Falta 1 min");
  }
});

test("datas inválidas e registros posteriores à conclusão não criam sequência", () => {
  const selos=calcular([livro(1,{lidoEm:"2026-03-01",diasLeitura:["2026-02-30","2026-03-01","2026-03-02"],sessoes:[{em:"2026-03-02",minutos:5}]})]);
  assert.equal(selos.find(s=>s.id==="sequencia-3").valor,1);
});

test("maratonas exigem datas conhecidas e duração válida", () => {
  const selos=calcular([livro(1,{iniciadoEm:"2026-03-08"}),livro(2,{iniciadoEm:"2026-03-10",lidoSoMes:true}),livro(3,{iniciadoEm:"2026-03-11"})]);
  assert.equal(selos.find(s=>s.id==="maratona-3").valor,1);
  assert.deepEqual(selos.find(s=>s.id==="maratona-3").livros.map(l=>l.id),["l1"]);
});

test("reencontro exige um ano entre leituras consecutivas, não a leitura mais antiga", () => {
  const a=livro(1,{iniciadoEm:"2026-03-01",releituras:[{lidoEm:"2025-01-01"},{iniciadoEm:"2025-03-01",lidoEm:"2025-04-01"}]});
  const b=livro(2,{iniciadoEm:"2026-03-01",releituras:[{lidoEm:"2024-01-01",lidoSoAno:true}]});
  assert.equal(calcular([a,b]).find(s=>s.id==="reencontro").valor,0);
});

test("estante exige espera contínua e conclusão depois de começar", () => {
  const a=livro(1,{historicoStatus:[{para:"quero",em:"2023-01-01"},{de:"quero",para:"lendo",em:"2023-02-01"},{de:"lendo",para:"lido",em:"2023-03-01"},{de:"lido",para:"lendo",em:"2026-02-01"},{de:"lendo",para:"lido",em:"2026-03-01"}]});
  const b=livro(2,{historicoStatus:[{para:"quero",em:"2023-01-01"},{de:"quero",para:"lendo",em:"2026-02-01"},{de:"lendo",para:"lido",em:"2026-03-01"}]});
  assert.deepEqual(calcular([a,b]).find(s=>s.id==="saiu-estante").livros.map(l=>l.id),["l2"]);
});

test("trechos em branco e notas fora da escala não contam", () => {
  const selos=calcular([livro(1,{trechos:[{texto:"  "},{texto:"Frase"}],fichaEm:"2026-01-01",resenha:"Ok",nota:9})]);
  assert.equal(selos.find(s=>s.id==="trechos-1").valor,1);
  assert.equal(selos.find(s=>s.id==="fichas-1").valor,0);
});

test("subgêneros da taxonomia contam na categoria correta, ficção geral não simula diversidade", () => {
  const selos=calcular([livro(1,{genero:"fantasia épica"}),livro(2,{genero:"policial"}),livro(3,{genero:"ficção geral"})]);
  assert.equal(selos.find(s=>s.id==="fantasia").valor,1);
  assert.equal(selos.find(s=>s.id==="suspense").valor,1);
  assert.equal(selos.find(s=>s.id==="generos-5").valor,2);
});

test("meta por ano não usa o alvo do ano seguinte e preserva a meta histórica", () => {
  const ano=new Date().getFullYear();
  const perfil={favoritos:[],estantesProprias:[],bookside:null,gostos:[],metasPorAno:{[ano-1]:10,[ano+1]:40},metaAno:ano};
  const selos=calcularSelosLiterarios({livros:[],meta:27,perfil});
  assert.equal(selos.find(s=>s.id==="meta-"+ano).alvo,27);
  assert.equal(selos.find(s=>s.id==="meta-"+(ano-1)).alvo,10);
  assert.equal(selos.find(s=>s.id==="meta-"+(ano+1)),undefined);
  const id="meta-"+ano;
  const guardado={...selos.find(s=>s.id===id),alvo:20,valor:20,registradoEm:new Date().toISOString()};
  const nivel=montarSeries(selos,{[id]:guardado}).find(s=>s.id===id).niveis[0];
  assert.equal(nivel.alvo,20);
  assert.equal(nivel.historico,true);
});

test("carta literária atual salva no perfil desbloqueia Meu Bookside", () => {
  const selos=calcularSelosLiterarios({livros:[],meta:null,perfil:{favoritos:[],estantesProprias:[],gostos:[],bookside:null,cartaLiteraria:{carta:"decifradora",em:"2026-01-01"}}});
  assert.equal(selos.find(s=>s.id==="meu-bookside").valor,1);
});

test("citação manual guardada conta uma vez, sem duplicar o mesmo trecho importado", () => {
  const a=livro(1,{citacao:"Uma frase"});
  const b=livro(2,{citacao:"outra frase",trechos:[{texto:"Outra frase"}]});
  const s=calcular([a,b]).find(s=>s.id==="trechos-1");
  assert.equal(s.valor,2);
  assert.equal(s.livros.length,2);
});

test("todas as categorias produzem valores finitos, fontes válidas e critérios explícitos", () => {
  const a=livro(1,{paginas:999,nota:5,formato:"fisico",genero:"fantasia",autoriaPais:{nome:"Brasil"},autoriaGenero:"feminina",trechos:[{texto:"x"}],sessoes:[{em:"2026-03-09",minutos:45}],diasLeitura:["2026-03-09","2026-03-10"]});
  const perfil={favoritos:[a.id],estantesProprias:[{publica:true}],gostos:["romance"],bookside:null};
  const selos=calcularSelosLiterarios({livros:[a],meta:27,perfil,social:{clubes:1,criados:1,coreads:1},juntas:1,livrosJuntos:[a]});
  assert.ok(selos.length>70);
  assert.equal(new Set(selos.map(s=>s.id)).size,selos.length);
  assert.equal(new Set(selos.map(s=>s.categoria)).size,9);
  for(const s of selos){
    assert.ok(Number.isFinite(s.valor)&&s.valor>=0,s.id);
    assert.ok(s.alvo>0,s.id);
    assert.ok(s.livros.every(l=>l.id===a.id),s.id);
  }
  for(const s of montarSeries(selos)) for(const n of s.niveis) {
    assert.ok(n.como && n.como!=="continue lendo para descobrir",n.id);
    assert.ok(n.valor>=0&&n.valor<=n.alvo,n.id);
  }
});

test("cards dispensados da mesma conta não ressurgem ao juntar dois aparelhos", () => {
  const campos = ["descubraFechados", "nome"];
  const remoto = { descubraFechados: ["foco", "jornada"], nome: "na nuvem" };
  const local = { descubraFechados: ["caderno", "foco"], nome: "neste aparelho" };
  for (const mudados of [[], ["descubraFechados"]]) {
    const resultado = mesclarPerfis(remoto, local, new Set(mudados), campos);
    assert.deepEqual(resultado.descubraFechados, ["caderno", "foco", "jornada"]);
    assert.equal(resultado.nome, "na nuvem");
  }
  assert.deepEqual(mesclarPerfis({}, local, new Set(), campos).descubraFechados, ["caderno", "foco"]);
  assert.deepEqual(mesclarPerfis(remoto, {}, new Set(), campos).descubraFechados, ["foco", "jornada"]);
  assert.deepEqual(mesclarPerfis({descubraFechados: "inválido"}, {descubraFechados: [null, "foco", 8]}, new Set(), campos).descubraFechados, ["foco"]);
});
