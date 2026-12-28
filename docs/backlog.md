# Backlog do the bookside

Arquivo único de acompanhamento. Atualizar ao fim de cada área.

## Como trabalhamos
Uma área por vez: investigar → propor → **esperar aprovação** → implementar → validar. Publicar (push na `main`) só com autorização. Journal em pausa.

## Áreas
| # | Área | Prior. | Situação | Pendências | Compl. | Depende de | Pronto quando |
|---|---|---|---|---|---|---|---|
| 1 | Dados, segurança e Supabase | P2 | Aguardando validação | confirmar a parte "entre os leitores" das cartas; reescrever 4 testes antigos | Baixa | consulta no banco | cartas aparecendo no resultado |
| 2 | Fichas pessoal e do clube | P1 | Aguardando validação | testar na conta real, em clube de verdade | Média | 1 | salvar, editar e reabrir nos dois lados sem perda |
| 3 | Leitura, biblioteca e status | P1 | Aguardando validação | testar releitura e clube na conta real | Média | — | status coerentes em todas as telas |
| 4 | Navegação e início | P1 | Redesenho publicado; menus do computador publicados | testar na conta real (reações segurando, listas, juntos); rodar `supabase/curiosidades-2026-12-10.sql`; desenhar desafios; a rota `/api/tendencias` voltou vazia em produção (suspeita: cota do Google Books) | Média | — | um só acesso por destino |
| 5 | Descobrir e estantes públicas | P1 | Aguardando validação | testar com duas contas reais | Média | 1 | fluxos testados com duas contas |
| 6 | Conquistas | P1 | Aguardando validação | testar na conta real; o dia de leitura continua registrado quando se desfaz um “já li” | Média/alta | 3 | um sistema só, regras testadas |
| 7 | Perfil e aparência | P2 | Aguardando validação | testar no iPhone (virar carteirinha e salvar imagem), edição de favoritos e segundo aparelho; no “automático” a estante do visitante segue a cor do tema e a sua não | Baixa/média | — | persistência e Safari conferidos |
| 8 | Temas dos clubes | P2 | Não analisada | seis temas distintos e completos | Média | — | temas aplicados em todas as telas |
| 9 | Compartilhar e stories | P2 | Aguardando validação | testar no iPhone (compartilhar e salvar imagem, principalmente em conquistas e nas entrelinhas); convite do clube não analisado | Média | — | testado no iPhone |
| 10 | Personalidade literária | P2 | Aguardando validação | testar na conta real o desafio da carta e a carta de outra pessoa; compartilhar no iPhone | Baixa | — | oito cartas conferidas |
| 11 | Animações | P2 | Aguardando validação | meta comemorada uma vez e mascote de cada selo corrigidos; falta testar desafio, favorito e iPhone | Baixa | 3 | seis eventos disparando uma vez |
| 12 | Design e responsividade | P2 | Analisada em parte | vazio no início do computador | Média | 4 | revisão em 390 e 1440 |
| 13 | Journal | P3 | Em pausa | templates, filtros, capas, menu; `/caderno` x `/journal` | — | — | a definir |
| 14 | Novas funcionalidades | P3 | Não analisada | — | — | — | — |
| 15 | Tela do clube (repaginação) | P1 | Pronta no código, não publicada | publicar com autorização; testar na conta real (votar, sugerir, spoiler); patterns de cada tema entram no card | Média | 8 | abas leitura, estante, conquistas e ranking; etapa 1 de 6 pronta (cabeçalho), no celular e no computador |

Impacto principal: 2, 3, 5 e 6 afetam o ciclo adicionar → ler → avaliar → conquistar.

## Testes
- Na `main` (GitHub Actions, não bloqueia a Vercel): descoberta, leitura, entrelinhas, ficha unificada, navegador, lint, tipos e build.
- Desatualizados (procuram telas que mudaram): `testar-descobrir-rapido`, `testar-editorial`, `testar-fluxos-auditados`, `testar-prateleiras`.

## Decisões e histórico
- 09/12/2026: auditoria geral. Banco de produção conferido por SQL: perfil público protegido, RLS ativo, `curtidas_estantes` existe, `cartas_no_bookside` não existia.
- 09/12/2026: área 1: versão antiga do perfil público trocada em `social.sql` e `banco-completo.sql`; ordem dos SQLs no README. Arquivos: `supabase/`, `.github/workflows/estabilizacao.yml`.
- 09/12/2026: `curtidas_estantes` registrada em `supabase/curtidas-estantes-2026-12-09.sql`; permissões conferidas.
- 09/12/2026: área 2 implementada. A ficha pessoal é salva primeiro; o clube recebe cópia ("não chegou ao clube" se falhar); interruptor "mostrar minha ficha no clube" por clube; excluir resenha apaga a cópia do clube; Sem mudança no banco. Testado com Supabase simulado em 390×844, não com conta real.
- Limites conhecidos (área 2): envio pendente não é automático (precisa abrir a ficha e salvar); respostas não enviadas ficam só no aparelho; abrir `/livro/[id]/avaliar` direto num aparelho novo pode dar "não encontrado" antes de sincronizar.
- 09/12/2026: área 3 implementada. Voltar a ler um livro lido pergunta se é releitura (a anterior fica no histórico); terminar por qualquer tela marca "terminei" na leitura atual do clube; retomar limpa o "abandonei"; a sincronização do clube não mexe em livro relido, pausado ou abandonado; "hoje" dos desafios no horário local. Teste: `scripts/testar-status-leitura.cjs`.
- Pendência encontrada: `AvisoFichaDoClube` e `AvisoReviewDoClube` não são mais montados desde 6494eeb (código sem uso). Decidir se volta ou se sai.
- Datas de leitura já sobrescritas antes da correção não são recuperáveis automaticamente.
- 09/12/2026: área 4 implementada. `/desafios` virou página própria (antes entrava em loop com o início e a lista não aparecia em lugar nenhum); endereços antigos e convites levam a ela; no computador saiu o segundo acesso a desafios. Teste no `testar-navegador.cjs`.
- 10/12/2026: redesenho aprovado implementado (não publicado). Celular: abas início, comunidade, explorar e listas no topo; barra com início, estantes, +, juntos e você. Novas páginas `/juntos` e `/listas`; feed passou para a comunidade; amigos lendo com reações; jornada acessada pelo perfil no celular. Sem mudança no banco. Testado com conta fictícia em 390 e 1440, não com conta real.
- Ficou para depois (precisa de banco): responder a uma pessoa específica, curtir resposta, publicação do tipo pergunta, marca de spoiler e desafios públicos.
- 10/12/2026: curiosidades literárias (livro em leitura, em alta no mundo pela Open Library, gerais) e reação segurando a capa em "amigos lendo". Tela do clube: proposta desenhada, aguardando aprovação.
- 10/12/2026: computador sem menu lateral (publicado): menu do site solto embaixo e topo com início, comunidade, explorar e listas dentro das telas do início. Não conferido: telas de um clube já criado.
- 10/12/2026: início no computador montado como no desenho (livro ao lado da curiosidade, amigos na largura toda, mês ao lado de para ler depois). Publicado.
- 10/12/2026: tela do clube refeita como no desenho (cabeçalho pequeno com a carta a um toque, livro da vez em destaque, encontro com "eu vou", nossa conversa). Publicado.

## Auditoria de UI/UX (27–28/dez/2026)
Feito no código, não publicado: texto repetido ou de enfeite, “review” → “resenha”, rótulo “a leitora” fixo, mensagens com termos técnicos, áreas de toque pequenas, nome acessível do campo @usuário, “meu exemplar” espremido no computador.
Pendente de decisão: botão “+” sobre o conteúdo; escala de fontes; frases de efeito em “meu capítulo” e no foco; maiúsculas x minúsculas; `/caderno` sem saída quando não há conta.
Não verificado: telas que exigem conta (feed, clubes, perfis, desafios, notificações).
