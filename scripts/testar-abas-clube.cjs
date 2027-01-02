const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { test } = require("node:test");
const raiz = path.join(__dirname, "../src");
const resolver = Module._resolveFilename;
Module._resolveFilename = function (id, ...args) {
  return resolver.call(this, id.startsWith("@/") ? path.join(raiz, id.slice(2)) : id, ...args);
};
for (const ext of [".ts", ".tsx"]) require.extensions[ext] = (modulo, arquivo) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(arquivo, "utf8"), {
    fileName: arquivo, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  modulo._compile(outputText, arquivo);
};
require.extensions[".css"] = (modulo) => { modulo.exports = { __esModule: true, default: new Proxy({}, { get: (_, k) => String(k) }) }; };
let estado, rota, secao;
const e = React.createElement;
const original = Module._load;
Module._load = function (id, ...args) {
  if (id === "next/link") return { __esModule: true, default: ({ children, href, ...props }) => e("a", { href, ...props }, children) };
  if (id === "next/navigation") return { useRouter: () => ({ push() {} }), useSearchParams: () => new URLSearchParams(), usePathname: () => rota, useParams: () => ({ secao }), notFound: () => { throw Error("404"); }, redirect: href => { throw Error("redirect:" + href); } };
  if (id === "@/components/clube/Contexto") return { filaDoRodizio: (r) => { const i = Math.max(0, r.ordem.findIndex((m) => m.usuario_id === (r.lendo ?? r.vez)?.usuario_id)); return [...r.ordem.slice(i), ...r.ordem.slice(0, i)]; }, useClube: () => estado, nomeCurto: n => (n || "").split(" ")[0] };
  if (id === "@/components/clube/Fases") return { FaseEscolher: () => e("p", null, "CONTROLES DA ESCOLHA"), OrdemDoRodizio: () => e("p", null, "ORDEM DO RODIZIO"), DatasDaLeitura: () => null, daquiA: () => "2026-12-29" };
  if (id === "@/components/clube/BuscarLivro") return { BuscarLivro: () => null };
  if (id === "@/components/clube/Sugestoes") return { SugerirLivro: () => e("p", null, "SUGERIR"), SugestoesPorPessoa: () => e("p", null, "PREFERENCIAS") };
  if (id === "@/components/estantes/Biblioteca") return { CapaDoLivro: ({ livro, altura }) => e("span", { "data-capa": livro.id, "data-altura": altura }) };
  if (id === "@/components/clube/LidosSemMim") return { LidosSemMim: () => null };
  if (id === "@/components/clube/JornadaDoClube") return { JornadaDoClube: () => e("section", null, "conquistas do clube") };
  if (id === "@/components/clube/RankingDoClube") return { RankingDoClube: () => e("section", { id: "ranking" }, "ranking do clube") };
  if (id === "@/components/CapaAuto") return { CapaAuto: ({ livro }) => e("span", { "data-capa": livro.id }) };
  if (id === "@/components/PainelContextual") return { PainelContextual: ({ children }) => e("div", null, children) };
  if (id === "@/components/clube/BlocoDaFase") return { BlocoDaFase: () => e("p", null, "LIVRO DA VEZ") };
  if (id === "@/components/ui/Titulo") return { Titulo: ({ children, ...props }) => e("h2", props, children) };
  if (id === "@/components/social/Pessoas") return { Avatar: () => e("span") };
  if (id === "@/components/clube/MembrosDoClube") return { ABRIR_MEMBROS: "membros", emOrdem: l => l, MembrosDoClube: () => null };
  return original.call(this, id, ...args);
};
const { AtalhoEscolhas, EstanteEstamosLendo, EstanteQueremos } = require("../src/components/clube/Escolhas.tsx");
const JornadaPage = require("../src/app/clubes/[id]/jornada/page.tsx").default;
const ConquistasPage = require("../src/app/clubes/[id]/conquistas/page.tsx").default;
const RankingPage = require("../src/app/clubes/[id]/ranking/page.tsx").default;
const EstantePage = require("../src/app/clubes/[id]/estante/page.tsx").default;
const SecaoPage = require("../src/app/clubes/[id]/estante/[secao]/page.tsx").default;
const { PrateleirasDoClube } = require("../src/components/clube/PrateleirasDoClube.tsx");
const { OProximo: EscolhasPage } = require("../src/components/clube/OProximo.tsx");
const EscolhasAntiga = require("../src/app/clubes/[id]/escolhas/page.tsx").default;
const { TopoDoClube } = require("../src/components/clube/Topo.tsx");
const ler = (id, titulo, estado) => ({ id, clube_id: "clube", estado, criado_em: "2026-12-01T12:00:00Z", sugerido_por: "eu", livro: { id, titulo, autor: "Autora" }, votos: [] });
const a = ler("a","Primeiro livro","sugerido"), b = ler("b","Segundo livro","sugerido");
const render = C => renderToStaticMarkup(e(C));
function base() {
  estado = { clube: {id:"clube", nome:"Clube", criado_em:"2026-01-01", metas:{}}, membros: [], livros:[a,b], eu:"eu", souMembro:true, fase:"escolher", jeito:"rodizio", rodizio:{vez:null, lendo:null, ordem:[], escolhas:new Map()}, sugeridos:[a,b], lidos:[], votacao:{aberta:false}, lendo:null };
}
test("estante lista todas as sugestões, e o livro escolhido só muda de seção", () => {
  base();
  assert.match(render(EstanteQueremos), /Primeiro livro/); assert.match(render(EstanteQueremos), /Segundo livro/);
  estado.lendo = {...a, estado:"lendo"}; estado.sugeridos = [b]; estado.fase = "lendo";
  assert.doesNotMatch(render(EstanteQueremos), /Primeiro livro/);
  assert.match(render(EstanteQueremos), /Segundo livro/);
  assert.match(render(EstanteEstamosLendo), /Primeiro livro/);
});
test("cada método tem controles de escolha só depois de terminar a leitura anterior", () => {
  for (const jeito of ["votacao","sorteio","moderacao"]) {
    base(); estado.jeito = jeito;
    assert.match(render(EscolhasPage), /CONTROLES DA ESCOLHA/);
    assert.match(render(AtalhoEscolhas), /\/clubes\/clube\/estante/);
    estado.fase = "lendo"; estado.lendo = {...a,estado:"lendo"};
    assert.doesNotMatch(render(EscolhasPage), /CONTROLES DA ESCOLHA/);
  }
});
test("votação aberta não permite nova sugestão a partir da estante", () => {
  base(); estado.jeito = "votacao"; estado.votacao.aberta = true;
  assert.doesNotMatch(render(EstanteQueremos), /#sugerir/);
  estado.votacao.aberta = false; assert.match(render(EstanteQueremos), /estante#sugerir/);
});
test("no rodízio, o card mostra o próximo de quem está na vez e as outras ideias", () => {
  base();
  const m = (id, nome) => ({ usuario_id: id, papel: "membro", entrou_em: "2026-01-01", pessoa: { nome, usuario: id } });
  const [eu, ravena] = [m("eu", "Ana"), m("rav", "Ravena")];
  const dela = { ...ler("d", "Livro da Ravena", "sugerido"), sugerido_por: "rav", preferencia: 1 }, outra = { ...ler("o", "Outra ideia dela", "sugerido"), sugerido_por: "rav", preferencia: 2 };
  Object.assign(estado, { membros: [eu, ravena], sugeridos: [a, outra, dela], fase: "lendo", lendo: { ...b, estado: "lendo" }, rodizio: { ordem: [eu, ravena], vez: ravena, lendo: eu, escolhas: new Map() } });
  // com uma leitura em andamento, a fila abre nela: qual é o livro e quem escolheu
  const atual = render(EscolhasPage);
  assert.match(atual, /leitura atual do clube.*Segundo livro.*foi você que escolheu.*suas ideias para a próxima vez.*Primeiro livro/);
  Object.assign(estado, { fase: "escolher", lendo: null, rodizio: { ...estado.rodizio, lendo: null } });
  const html = render(EscolhasPage);
  assert.match(html, /aria-selected="true"[^>]*>.*Ravena/);
  assert.match(html, /é a vez dessa escolha.*Livro da Ravena.*Ravena também quer ler.*Outra ideia dela/);
  assert.doesNotMatch(html, /Primeiro livro/);
  assert.match(html, /\+ sugerir livro/);
});
test("quatro abas, clube sem navegação secundária", async () => {
  base(); rota="/clubes/clube/estante";
  let html = render(TopoDoClube);
  assert.match(html,/href="\/clubes\/clube\/estante" aria-current="page"/);
  for (const nome of ["leitura","livros","ranking","conquistas"]) assert.match(html,new RegExp(nome+"<"));
  for (const caminho of ["jornada", "ranking"]) {
    rota="/clubes/clube/"+caminho; html = render(TopoDoClube);
    assert.match(html, /href="\/clubes\/clube\/jornada" aria-current="page"/);
  }
  rota="/clubes/clube/conquistas"; assert.match(render(TopoDoClube), /href="\/clubes\/clube\/conquistas" aria-current="page"/);
  await assert.rejects(() => EscolhasAntiga({ params: Promise.resolve({ id: "clube" }) }), /redirect:\/clubes\/clube\/estante/);
});

test("índice usa os mesmos cartões da estante pessoal, sem misturar seções", () => {
  base();
  estado.lendo = {...a, estado:"lendo"};
  estado.sugeridos = [b];
  estado.lidos = [ler("c", "Livro concluído", "lido")];
  estado.livros = [estado.lendo, b, ...estado.lidos];
  const html = render(EstantePage);
  for (const id of ["lendo","amados","lidos","queremos-ler"]) assert.match(html, new RegExp(`/clubes/clube/estante/${id}`));
  assert.match(html, /grid-cols-2/);
  assert.match(html, /data-capa="a"/);
  assert.match(html, /data-capa="b"/);
  assert.match(html, /data-capa="c"/);
  assert.doesNotMatch(html, /href="\/livro\//);
});
test("prateleiras internas exibem todos os livros e abrem apenas a ficha do clube", () => {
  base();
  const livros = Array.from({length:9}, (_,i) => ler(String(i), "Livro "+i,"lido"));
  const html = renderToStaticMarkup(e(PrateleirasDoClube, {livros}));
  for (const l of livros) assert.match(html, new RegExp(`href="/clubes/clube/livro/${l.id}"`));
  assert.match(html, /Prateleira 3/);
  const semLink = renderToStaticMarkup(e(PrateleirasDoClube, {livros, semLink:true}));
  assert.doesNotMatch(semLink, /href="\/clubes\//); assert.match(semLink, /href="\/livro\//);
});
test("subseções mantêm a aba estante selecionada e voltam ao índice", () => {
  base(); secao="queremos-ler"; rota="/clubes/clube/estante/queremos-ler";
  const html = render(SecaoPage);
  assert.match(html, /href="\/clubes\/clube\/estante"/);
  assert.match(html, /Primeiro livro/);
  assert.match(render(TopoDoClube), /href="\/clubes\/clube\/estante" aria-current="page"/);
});

test("o ranking e as conquistas têm cada um a sua aba, com links antigos preservados", async () => {
  const html = render(JornadaPage);
  assert.doesNotMatch(html, /conquistas do clube/);
  assert.match(render(ConquistasPage), /conquistas do clube/);
  assert.match(html, /id="ranking"/);
  await assert.rejects(() => RankingPage({params: Promise.resolve({id:"clube"})}), /redirect:\/clubes\/clube\/jornada#ranking/);
});

test("regras de pontos mantêm todos os valores e limites", () => {
  const { RegrasDoRanking } = require("../src/components/clube/RegrasDoRanking.tsx");
  const { REGRAS } = require("../src/components/clube/pontos.ts");
  const html = render(RegrasDoRanking);
  for (const grupo of REGRAS) {
    assert.ok(html.includes(grupo.titulo));
    for (const [texto, pontos, limite] of grupo.itens) {
      assert.ok(html.includes(texto));
      assert.ok(html.includes("+" + pontos));
      if (limite) assert.ok(html.includes(limite));
    }
  }
});

test("preferências de todos os membros aparecem numeradas na ordem salva, só o dono pode editar", () => {
  base();
  const { SugestoesPorPessoa } = require("../src/components/clube/Sugestoes.tsx");
  estado.membros = [
    {usuario_id: "outro", pessoa: {nome: "Irla"}},
    {usuario_id: "eu", pessoa: {nome: "Eu"}},
    {usuario_id: "terceiro", pessoa: {nome: "Ravena"}},
  ];
  estado.sugeridos = [
    {...a, sugerido_por:"outro", preferencia:2},
    {...b, sugerido_por:"outro", preferencia:1},
    {...ler("c","Minha primeira","sugerido"), preferencia:1},
    {...ler("d","Minha segunda","sugerido"), preferencia:2},
    {...ler("e","Sugestão única","sugerido"), sugerido_por:"terceiro", preferencia:null},
    {...ler("f","Ainda sem ordem","sugerido"), sugerido_por:"outro", preferencia:null},
  ];
  const html = render(SugestoesPorPessoa);
  const meu = html.match(/<section[^>]*aria-label="sugestões de você"[^>]*>.*?<\/section>/)?.[0];
  const irla = html.match(/<section[^>]*aria-label="sugestões de Irla"[^>]*>.*?<\/section>/)?.[0];
  const ravena = html.match(/<section[^>]*aria-label="sugestões de Ravena"[^>]*>.*?<\/section>/)?.[0];
  assert.ok(meu && irla && ravena);
  assert.match(meu, /1º.*Minha primeira.*2º.*Minha segunda/);
  assert.match(meu, /aria-label="Subir Minha primeira"/);
  assert.match(irla, /ordem de preferência.*1º.*Segundo livro.*2º.*Primeiro livro.*3º.*Ainda sem ordem/);
  assert.doesNotMatch(irla, /aria-label="(?:Subir|Descer|Opções de)/);
  assert.match(ravena, /1º.*Sugestão única/);
  assert.doesNotMatch(ravena, /aria-label="(?:Subir|Descer|Opções de)/);
});
