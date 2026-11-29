# Propostas para o Início do The Bookside

Base do experimento: `eed90c1`, com a estabilização e o Caderno de leitura integrados. O comparador usa o projeto **the-bookside-homolog**, `pjvujkqdgomqtbvbxmlc`, e fica restrito ao Preview das branches `homologação` e `feat/inicio-direcoes-visuais`.

## Diagnóstico

| Área | Observação | Implicação para o redesign |
| --- | --- | --- |
| Início | A citação chega antes do progresso no celular. Cabeçalhos itálicos e divisórias repetidos dão peso semelhante à leitura, à meta e à atividade. No desktop, as colunas dividem conteúdo, mas não diferenciam o tipo de ação. | Dar a primeira posição à leitura e mostrar ações e indicadores conectados ao módulo que os originou. |
| Estantes | Prateleiras e capas têm identidade; a repetição de títulos editoriais e controles em bordô reduz a distinção entre navegação, estado e criação. | Preservar a estante como objeto visual e usar listas de trabalho quando filtros ou edição forem prioritários. |
| Descobrir | A busca e a escolha editorial dividem a mesma tela; o destaque da indicação pode competir com o campo de busca. | Dar à busca e aos filtros uma linguagem de ferramenta. Reservar composição de capas e cor de descoberta para seleção e recomendações. |
| Perfil e Jornada | Visão pública, leitura de números, histórico e experiências especiais convivem na mesma estrutura editorial. | Preservar o perfil como expressão pessoal e usar agrupamentos mais funcionais para métricas e atos de registro. |
| Clubes e comunidade | Capas, nomes, prazos e chamadas têm proporções parecidas nas listas. A identidade particular dos clubes é útil. | Usar o nome e o próximo evento como âncoras, com ações distintas para acessar atividades e organizar leituras. |
| Livro e experiências especiais | Progresso e ficha são tarefas recorrentes. Revista, Caderno e Nas entrelinhas comportam composição mais expressiva. | Distinguir as ferramentas das experiências de coleção. Manter o Caderno existente e dar um acesso no Início. |

## Como as referências entram no experimento

A análise usa as descrições do briefing. As imagens originais das referências não foram disponibilizadas no anexo de texto.

| Referência | Decisão aplicada |
| --- | --- |
| Readly | Atalhos compactos e deslize contido na proposta cromática. Cor para localizar grupos e leitura principal com capa. |
| BookBase | Separação entre navegação, tarefas e informações complementares. A grade usa proporções distintas, com leitura e histórico no espaço principal. |
| Biblioteca com formas orgânicas | Na expressiva, a leitura tem um canto escultórico e a imagem do Caderno entra em recorte orgânico. |
| Rayo | Contraste entre papel neutro, blocos cromáticos e títulos editoriais, com ações curtas e hierarquia consistente. |
| Painel literário | Bordô institucional combinado com mancha azul e contraste de papel. A capa do Caderno vira peça editorial. |
| Livros ilustrados | Reuso da ilustração de caderno, da carta de Nas entrelinhas, das capas do acervo e dos selos de desafios. |

## Direções para comparar

- **Editorial Modular** dá à leitura e aos desafios a trilha mais larga. Rosa, oliva, manteiga e azul separam leitura, meta, desafios e descoberta. O ritmo é de cartões com área adequada para dados e ações.
- **Minimalismo Cromático** compacta a leitura, coloca atalhos cedo, transforma parte dos cartões em seções abertas e usa Manrope também nos títulos funcionais. No desktop, a navegação lateral se torna neutra. No celular, somente a faixa de atalhos tem rolagem horizontal.
- **Editorial Expressivo** põe leitura azul e Caderno ilustrado bordô lado a lado no desktop. No celular, a leitura vem primeiro e o Caderno vem logo abaixo. As formas orgânicas ficam nas peças editoriais, enquanto a atividade continua em lista.

## Padrões compartilhados

- **Cor:** papel e superfícies neutras sustentam a tela. Bordô identifica as ações principais. Oliva identifica a meta, manteiga identifica desafios, azul identifica descoberta e rosa apoia as áreas pessoal e social. O modo escuro usa superfícies próprias. Indicadores exibem texto e números além da cor.
- **Tipografia:** Fraunces dá peso editorial à saudação e às experiências. Manrope e as fontes funcionais já instaladas no app sustentam ações e metadados. Os títulos introduzidos pelo experimento são curtos, em português e sem ponto final.
- **Espaçamento e foco:** 14 px entre módulos no comparador; preenchimento adaptativo entre 14 e 25 px; raio de 8 a 12 px nas direções funcionais e assimetria concentrada na expressiva. Alvos principais com pelo menos 44 px e foco visível.
- **Componentes e dados:** leitura, meta, desafios, clubes, atividades, carta, revista e citações usam as seções existentes. O comparador troca a composição, e as ações continuam usando as mesmas rotas e o mesmo perfil. A leitura principal permite atualizar página e concluir no próprio módulo. Um link abre as demais leituras na estante.
- **Acessibilidade:** navegação e módulos têm nomes visíveis, os estados vazios oferecem próxima ação, títulos longos quebram ou são truncados quando o destino ainda revela o texto completo, e a animação da área experimental respeita redução de movimento.

## Acesso no Preview

Com as variáveis do Supabase de homologação configuradas para esta branch, entre com a conta de teste de homologação e abra **Início → Comparar propostas do Início** ou `/inicio/propostas`. O seletor usa três URLs na mesma rota, com `proposta=editorial`, `proposta=cromatico` e `proposta=expressivo`.

Na Vercel, use apenas o escopo **Preview · homologação** para `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` do projeto **the-bookside-homolog**. O comparador exige um Preview autorizado e bloqueia o carregamento da nuvem quando o domínio do Supabase é diferente do projeto esperado.

O teste local do comparador usa Chromium com `playwright-core` e respostas de autenticação e dados fictícios interceptadas no navegador. O script é `scripts/testar-propostas-inicio.cjs`. Build e servidor de teste precisam usar as mesmas variáveis públicas da branch, com chave fictícia.
