const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ler = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
test("o carregamento compartilhado tem as variantes de página, painel e linha", () => {
  const s = ler("src/components/ui/EstadoVisual.tsx");
  assert.match(s, /const amplo = tela \|\| painel/);
  assert.match(s, /role="status" aria-live="polite"/);
  assert.match(s, /motion-safe:animate-pulse/);
  assert.match(s, /<MarcaEstado/);
});
test("as telas e blocos auditados adotam o componente oficial", () => {
  for (const p of ["src/components/Animacao.tsx","src/app/co-read/page.tsx","src/app/co-read/[id]/page.tsx","src/app/caderno/page.tsx","src/app/co-read/novo/page.tsx","src/app/desafios/[id]/page.tsx","src/app/livro/[id]/page.tsx","src/app/perfil/favoritos/page.tsx","src/components/TrocarCapa.tsx","src/components/OpinioesDoLivro.tsx","src/components/clube/BuscarLivro.tsx","src/components/clube/RankingDoClube.tsx","src/components/clube/JornadaDoClube.tsx","src/components/clube/Contexto.tsx","src/components/comunidade/ConversaPublicacao.tsx","src/components/descobrir/PeloClima.tsx","src/components/feed/Publicar.tsx","src/components/inicio/InicioComparador.tsx","src/components/inicio/InicioColecao.tsx","src/components/numeros/jornada/Detalhes.tsx","src/app/perfil/page.tsx","src/components/inicio/novo/Inicio.tsx","src/app/estantes/kindle/page.tsx","src/app/estantes/[id]/adicionar/page.tsx","src/app/estantes/page.tsx","src/app/estantes/[id]/page.tsx","src/app/perfil/editar/page.tsx","src/app/livro/[id]/avaliar/page.tsx","src/app/livro/[id]/progresso/page.tsx","src/components/configuracoes/Configuracoes.tsx","src/app/teste/resultado/page.tsx","src/app/teste/salvar/page.tsx","src/app/teste/dna/page.tsx","src/app/teste/livros/page.tsx","src/app/teste/frase/page.tsx","src/components/entrelinhas/Oraculo.tsx","src/app/nas-entrelinhas/page.tsx","src/app/foco/page.tsx","src/app/atividade/[id]/page.tsx","src/app/desafios/novo/page.tsx","src/app/story/page.tsx","src/components/descoberta/Busca.tsx","src/components/AjustarFoto.tsx"]) {
    const s = ler(p);
    assert.match(s, /<Carregamento\b/, p);
    assert.match(s, /@\/components\/ui\/EstadoVisual/, p);
  }
});
test("o carregamento antigo de Ler junto não é mais texto solto", () => {
  for (const p of ["src/app/co-read/page.tsx", "src/app/co-read/[id]/page.tsx"]) {
    const s = ler(p);
    assert.doesNotMatch(s, /<p[^>]*>abrindo (?:a leitura|as leituras)…<\/p>/);
    assert.match(s, /<Carregamento painel texto="abrindo/);
  }
});
