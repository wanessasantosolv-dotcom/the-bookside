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

const { usePerfil } = require("../src/lib/perfil-store.ts");
const { leiturasConcluidas, concluidasNoAno } = require("../src/lib/leituras.ts");

const base = { id: "a", titulo: "A", autor: "B" };
const livro = () => usePerfil.getState().livros[0];
const editar = (dados) => usePerfil.getState().editarLivro(base, dados);
const lidoEm2025 = () => {
  usePerfil.setState({ livros: [] });
  editar({ status: "lido", iniciadoEm: "2025-03-01T15:00:00Z", lidoEm: "2025-03-20T15:00:00Z", nota: 4, paginas: 200, paginaAtual: 200 });
};

test("voltar a ler um livro lido guarda a leitura anterior", () => {
  lidoEm2025();
  editar({ status: "lendo", iniciadoEm: livro().iniciadoEm });
  assert.equal(livro().releituras.length, 1);
  assert.equal(livro().releituras[0].lidoEm, "2025-03-20T15:00:00Z");
  assert.equal(livro().releituras[0].nota, 4);
  assert.equal(livro().lidoEm, undefined);
  assert.equal(livro().paginaAtual, 0);
  assert.notEqual(livro().iniciadoEm, "2025-03-01T15:00:00Z");
  editar({ paginaAtual: 20 });
  assert.equal(livro().diasLeitura.length, 1);
  editar({ status: "lido", lidoEm: "2026-12-09T15:00:00Z" });
  assert.equal(leiturasConcluidas(usePerfil.getState().livros).length, 2);
  assert.equal(concluidasNoAno(usePerfil.getState().livros, 2025).length, 1);
});

test("passar por 'quero ler' antes de reler também não apaga a conclusão", () => {
  lidoEm2025();
  editar({ status: "quero" });
  editar({ status: "lendo" });
  assert.equal(livro().releituras.length, 1);
});

test("corrigir um 'lido' marcado sem querer não cria releitura", () => {
  lidoEm2025();
  editar({ status: "lendo", releituras: [], lidoEm: undefined });
  assert.equal(livro().releituras.length, 0);
  assert.equal(leiturasConcluidas(usePerfil.getState().livros).length, 0);
});

test("livro que já tinha voltado para lendo guarda a conclusão antiga ao terminar", () => {
  usePerfil.setState({ livros: [{ ...base, status: "lendo", lidoEm: "2025-03-20T15:00:00Z" }] });
  editar({ status: "lido", lidoEm: "2026-12-09T15:00:00Z" });
  assert.equal(livro().releituras.length, 1);
});

test("retomar um abandonado tira a marca de abandono", () => {
  usePerfil.setState({ livros: [] });
  editar({ status: "abandonado", reacao: "abandonei", paradoEm: "2026-11-01T12:00:00Z" });
  editar({ status: "lendo" });
  assert.equal(livro().reacao, undefined);
  assert.equal(livro().paradoEm, undefined);
  assert.equal(livro().releituras, undefined);
});

const { terminoEmDuvida, respostaDoTermino } = require("../src/lib/termino-duvida.ts");
const paradoComData = { ...base, status: "pausado", lidoEm: "2026-11-20T15:00:00Z" };

test("retomar um pausado com data de término pergunta, e o não apaga a conclusão", () => {
  usePerfil.setState({ livros: [paradoComData] });
  const duvida = terminoEmDuvida(livro(), { status: "lendo" });
  assert.equal(duvida.onde, "anterior");
  editar({ status: "lendo" });
  assert.equal(concluidasNoAno(usePerfil.getState().livros, 2026).length, 1);
  editar(respostaDoTermino(livro(), duvida, false));
  assert.equal(concluidasNoAno(usePerfil.getState().livros, 2026).length, 0);
});

test("tirar de lido pergunta: não descarta a data, sim guarda no histórico", () => {
  for (const [terminou, total] of [[false, 0], [true, 1]]) {
    usePerfil.setState({ livros: [{ ...base, status: "lido", lidoEm: "2026-11-20T15:00:00Z" }] });
    const duvida = terminoEmDuvida(livro(), { status: "pausado" });
    editar({ status: "pausado" });
    editar(respostaDoTermino(livro(), duvida, terminou));
    assert.equal(livro().lidoEm, undefined);
    assert.equal(concluidasNoAno(usePerfil.getState().livros, 2026).length, total);
    assert.equal(terminoEmDuvida(livro(), { status: "lendo" }), null);
  }
});

test("releitura de um lido e livro sem data não perguntam", () => {
  assert.equal(terminoEmDuvida({ ...paradoComData, status: "lido" }, { status: "lendo" }), null);
  assert.equal(terminoEmDuvida({ ...base, status: "pausado" }, { status: "lendo" }), null);
});

const { livrosComConclusao } = require("../src/lib/leituras.ts");
const { livrosDaEstante, ESTANTES_FIXAS, infoDoLivro, numerosDoPerfil } = require("../src/lib/estantes.ts");
const lidos = ESTANTES_FIXAS.find(e => e.status === "lido");

test("obra salva por outra edição abre o registro real, sem duplicar", () => {
  lidoEm2025();
  const outra = { ...base, id:"google-outra-edicao", titulo:"A", cor:"#711427" };
  assert.equal(infoDoLivro(outra.id, [livro()], outra).id, base.id);
  usePerfil.getState().editarLivro(outra, {status:"quero"});
  assert.equal(usePerfil.getState().livros.length, 1);
  assert(livro().idsAlternativos.includes(outra.id));
  assert.equal(infoDoLivro(outra.id, [livro()]).status, "quero");
});

test("planejar, iniciar e cancelar releitura mantém conclusão, capa, ficha e estante", () => {
  lidoEm2025();
  editar({capa:"capa", resenha:"Minha ficha", amei:true, formato:"fisico"});
  editar({status:"quero"});
  assert.equal(livro().releituras.length, 1);
  assert.equal(livro().iniciadoEm, undefined);
  assert.equal(livrosDaEstante(lidos,[livro()]).length, 1);
  assert.equal(livrosDaEstante(lidos,[livro()])[0].nota, 4);
  assert.equal(numerosDoPerfil({livros:[livro()],meta:null}).lidos,1);
  editar({status:"lendo"});
  assert(livro().iniciadoEm);
  assert.equal(livro().paginaAtual,0);
  assert.equal(livro().releituras.length,1);
  editar({paginaAtual:23, formato:"ebook"});
  assert.equal(livrosDaEstante(lidos,[livro()])[0].lidoEm,"2025-03-20T15:00:00Z");
  usePerfil.getState().cancelarReleitura(base.id);
  assert.equal(livro().status,"lido");
  assert.equal(livro().nota,4);
  assert.equal(livro().paginaAtual,200);
  assert.equal(livro().formato,"fisico");
  assert.equal(livro().resenha,"Minha ficha");
  assert.equal(livro().amei,true);
  assert.equal(livro().capa,"capa");
  assert.equal(livro().releituras.length,0);
  assert.equal(leiturasConcluidas([livro()]).length,1);
});

test("histórico de releituras sem datas e com anos distintos permanece pesquisável, sem duplicar capas", () => {
  const anterior = {...base, status:"lendo", releituras:[{nota:3},{lidoEm:"2024-02-03",nota:4},{lidoEm:"2025-03-04",nota:5}]};
  assert.equal(livrosComConclusao([anterior]).length,1);
  assert.equal(livrosComConclusao([anterior],"2024")[0].nota,4);
  assert.equal(livrosComConclusao([anterior],"2025")[0].nota,5);
  assert.equal(livrosComConclusao([anterior],"sem-data")[0].nota,3);
  usePerfil.setState({livros:[anterior]});
  usePerfil.getState().cancelarReleitura(base.id);
  assert.equal(livro().status,"lido");
  assert.equal(livro().lidoEm,"2025-03-04");
  assert.equal(livro().releituras.length,2);
  assert.equal(leiturasConcluidas([livro()]).length,3);
});

test("um lido sem data pode ser planejado e restaurado sem inventar datas", () => {
  usePerfil.setState({livros:[{...base,status:"lido",nota:5}]});
  editar({status:"quero"});
  assert.equal(livro().releituras.length,1);
  usePerfil.getState().cancelarReleitura(base.id);
  assert.equal(livro().status,"lido");
  assert.equal(livro().lidoEm,undefined);
  assert.equal(livro().nota,5);
});

test("metadados bibliográficos não copiam dados do leitor, nem de caches antigos", () => {
  const { dadosBibliograficos } = require("../src/lib/dados-bibliograficos.ts");
  const { infoDoLivro } = require("../src/lib/estantes.ts");
  const { lembrarLivros, livroLembrado } = require("../src/lib/catalogo.ts");
  global.sessionStorage = global.localStorage;
  const alheio = { id: "alheio", titulo: "Obra alheia", autor: "Autora", cor: "#711427", isbn:"9781234567897", status: "lido", nota: 5, paginaAtual: 100, lidoEm:"2025-05-02", releituras:[{nota: 5}], trechos:[{texto:"privado"}], resenha:"alheia", amei:true, estantes:["privada"] };
  const seguro = dadosBibliograficos(alheio);
  assert.equal(seguro.isbn, alheio.isbn);
  for (const k of ["status","nota","paginaAtual","lidoEm","releituras","trechos","resenha","amei","estantes"]) assert(!(k in seguro), k);
  lembrarLivros([alheio]);
  assert.equal(livroLembrado("alheio").nota, undefined);
  sessionStorage.setItem("bookside-catalogo", JSON.stringify({alheio}));
  assert.equal(livroLembrado("alheio").lidoEm, undefined);
  const info = infoDoLivro("alheio", [], alheio);
  assert.equal(info.status, undefined);
  assert.equal(info.releituras, undefined);
  const proprio = {...seguro,status:"lido",nota:3,lidoEm:"2024-02-01"};
  assert.equal(infoDoLivro("alheio",[proprio],alheio).nota,3);
});

test("edições de ISBNs diferentes guardam históricos independentes", () => {
  const { livroNaEstante } = require("../src/lib/identidade-livro.ts");
  const { unirFichas } = require("../src/lib/duplicatas-livros.ts");
  const a = { id:"ed-a",titulo:"Edição",autor:"Autoria",isbn:"9781234567897",status:"lido",nota:5,lidoEm:"2025-03-01" };
  const b = { id:"ed-b",titulo:a.titulo,autor:a.autor,isbn:"9781234567804" };
  usePerfil.setState({livros:[a]});
  assert.equal(livroNaEstante([a],b),undefined);
  usePerfil.getState().editarLivro(b,{status:"quero"});
  const livros = usePerfil.getState().livros;
  assert.equal(livros.length,2);
  assert.equal(livros.find(l=>l.id===a.id).nota,5);
  assert.equal(livros.find(l=>l.id===b.id).nota,undefined);
  assert.equal(unirFichas(a,b),undefined);
});

test("guardar explicitamente edição de um exemplar legado sem ISBN não altera a ficha antiga", () => {
  const a = {id:"antigo",titulo:"História",autor:"Autoria",status:"lido",nota:4};
  const b = {id:"nova-edicao",titulo:a.titulo,autor:a.autor,isbn:"9781234567897"};
  usePerfil.setState({livros:[a]});
  usePerfil.getState().editarLivro(b,{status:"quero",edicaoSeparada:true});
  assert.equal(usePerfil.getState().livros.length,2);
  assert.equal(usePerfil.getState().livros.find(l=>l.id===a.id).nota,4);
  assert.equal(usePerfil.getState().livros.find(l=>l.id===b.id).edicaoSeparada,true);
});
