# Editorial Contemporâneo

A homologação apresenta cinco estados em `/inicio`. Abra `?visual=atual` para exibir o comparador, ou abra `?visual=essencial`, `?visual=cromatico` `?visual=premium` e `?visual=mescla`. Sem parâmetro, o Início mantém a estrutura da versão atual e aplica superfícies neutras e cantos menores, com a citação diária em Descobrir.

## Diagnóstico e critérios

| Área | O que foi observado | Decisão desta rodada |
| --- | --- | --- |
| Início | O painel azul de leitura, os selos em amarelo e o convite ilustrado tinham peso visual semelhante. Os cartões sociais tinham moldura própria em cima da moldura dos itens | Leitura prioritária, arte das capas, listas divididas e hierarquia por tipo de conteúdo. Meta, clubes, desafios, revista e carta usam os componentes e os dados existentes |
| Navegação | A navegação lateral já havia sido integrada ao papel. Em larguras de tablet o conteúdo e o menu inferior continuavam limitados a 430 px | Manter as cinco áreas, coluna lateral de 194 px no desktop, até 720 px no tablet, barra inferior alinhada e indicador ativo com texto, peso e traço |
| Edição | O formulário de progresso no próprio carrossel deslocava o conteúdo. A ação de finalizar estava imediatamente disponível ao lado de salvar | Painel lateral no desktop e folha inferior no mobile. Escape, fechamento explícito, confirmação para concluir e devolução de foco. O registro continua sendo realizado pelo mesmo helper |
| Descobrir | A produção avançou na busca, na recomendação e na redistribuição da citação | Integrar a revisão publicada. Conservar navegação e resultados já existentes |
| Estantes e livro | O livro é a unidade de interação. Estantes têm prateleira, pilha, grade e lista | Preservar essas formas de navegação e a ficha. A mudança desta rodada é compartilhada pelo shell |
| Comunidade e clubes | Havia propostas de clube em desenvolvimento e fluxos publicados de avaliação com modelos próprios | Preservar o comparador de comunidade na homologação, os modelos de ficha e o atalho de reaproveitar a resenha pessoal |
| Perfil, Jornada e Caderno | Perfil tem temas próprios, Jornada combina metas, histórico e calendário, e o Caderno é uma experiência de edição extensa | Integrar melhorias já publicadas e manter o fluxo de edição em página própria. Não redesenhar as telas internas até a escolha visual |
| Carregamento | O Início ficava vazio antes de hidratar. Nos clubes, uma falha podia ficar visualmente igual à ausência de atividade | Estado textual durante hidratação. Na proposta, separar carregamento, falha de consulta e ausência de registros. Conservar dados anteriores nas atualizações pelo cache existente |
| PWA | Manifesto standalone, ícones adaptáveis, metadados Apple e safe areas já existiam. A orientação estava travada em retrato. Não há service worker próprio | Permitir rotação, manter nomes, ícones e rotas internas. Continuar usando o fluxo de atualização do navegador e da Vercel sem cache de páginas autenticadas |

## Composições para avaliação

- **Editorial essencial.** A capa dá cor à leitura sem fundo colorido. No desktop, leitura e amigos ocupam a coluna principal, enquanto meta e clubes ocupam a coluna de apoio. No celular, a composição flui como uma lista editorial.
- **Editorial cromático.** Um único campo verde profundo sustenta a leitura, com papel nas áreas adjacentes. Meta adjacente em desktop e imediatamente abaixo no mobile. Amigos e clubes voltam a superfícies neutras.
- **Aplicativo premium.** Leitura compacta sempre disponível. O controle contextual mostra Minha leitura ou Comunidade. Meta, desafios e experiências ficam juntos, e amigos e clubes compõem o segundo recorte.

- **Premium cromático.** A leitura compacta e as seções Minha leitura e Comunidade recebem a superfície verde-floresta e a ação clara do Editorial cromático. A cor se concentra na leitura.

As propostas se conectam à biblioteca, ao feed, aos desafios e aos clubes já existentes. O controle de comparação não salva registros. O progresso e a conclusão conservam a sincronização e o cálculo existentes. O acesso à revista continua condicionado à janela editorial existente.

## Sistema visual

- **Institucional** usa o bordô, o creme, a ameixa e o wordmark que já estão no repositório. Rosa, azul, chartreuse, manteiga e oliva permanecem disponíveis para os contextos oficiais.
- **Funcional** usa papel, divisórias, tipos sans e alvos de 44 px nos novos controles. Bordas finas definem grupos. Ações principais têm preenchimento, ações secundárias ficam em linha ou no painel. Texto claro e onde necessário o próprio rótulo dá significado aos estados.
- **Editorial** usa serifa na entrada e nos títulos dos livros, com texto funcional nas ações e nos dados. A versão principal concentra vinho nas ações, azul vivo na descoberta e no progresso, e amarelo dourado nos destaques dos desafios. Os fundos principais continuam neutros. Verde floresta é reservado ao campo de leitura da proposta cromática. Capas, contraste e proporção comandam a composição.
- **Experiências especiais** mantêm revista, selos e cartas no contexto em que têm função. Nenhuma ilustração nova substitui os assets oficiais.
- **Movimento** respeita a preferência por movimento reduzido e evita efeitos em listas funcionais. A folha inferior e o painel lateral usam o mesmo diálogo nativo e as cores do modo ativo.
- **Acessibilidade** cobre rótulos, estados selecionados, navegação por teclado, controle de foco, idioma, zoom e áreas de toque. Uma auditoria completa WCAG 2.2 AA com tecnologias assistivas continua pendente.
- **Aplicativo instalado** mantém a mesma URL inicial e a sessão do app. Sem service worker dedicado, o app não promete consulta offline ao Supabase. A biblioteca guarda dados pelo mecanismo existente. Não foi adicionado cache de respostas pessoais. Testar instalação, teclado virtual e atualização em iOS e Android reais permanece pendente.

## Verificação

Os testes existentes de descoberta, Entrelinhas e estabilização são executados com Node. `scripts/testar-editorial.cjs` compara as cinco versões em 360, 390, 430, 768, 1024, 1440 e 1920 px com Chromium e sessão sintética. Para reproduzir, rode um build com Vercel Preview, ref homologação, URL do Supabase de homologação e chave fictícia. A suíte intercepta todas as chamadas externas durante o teste e não acessa bancos reais. Use Playwright Core via `NODE_PATH` e informe o caminho do Chromium em `CHROMIUM_PATH` se necessário. `BOOKSIDE_TEST_CAPTURES` permite salvar comparações em uma pasta local.

A validação em navegador local não comprova email de autenticação, sincronização entre dispositivos nem comportamento físico do PWA. A escolha de uma proposta e a aplicação estrutural às demais páginas acontecem após a avaliação na homologação.
