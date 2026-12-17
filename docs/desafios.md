# Desafios de leitura — central, regras e permissões

## Fluxos

- **Meus desafios**: em andamento, agendados, aguardando aprovação e desafios dos clubes; a meta anual continua separada.
- **Explorar**: modelos oficiais e desafios públicos; busca por título/descrição nos resultados recentes.
- **Concluídos**: selos e histórico de desafios encerrados ou cancelados.
- **Criar/Editar**: tipo, meta e datas; critérios de bingo, lista ou gênero; nome, descrição, formato do selo, capa gráfica e paleta (com herança do clube quando disponível); acesso, meta individual ou coletiva e revisão do regulamento.
- **Entrar**: prévia por código, link público ou pelo clube; ingresso livre ou pedido aprovado pelo criador; limite opcional, inclusive a pessoa criadora.
- **Registrar**: estante e modo foco são a fonte da leitura; a cartela personalizada permite confirmação de livros elegíveis, alteração ou retirada da associação manual. O livro mostra os desafios relacionados.
- **Gerenciar**: o criador pode editar a apresentação e permissões, responder solicitações, cancelar preservando histórico ou excluir definitivamente. Regras, metas, datas e escopo de clube ficam protegidos quando outra pessoa entra ou há progresso.

- **Mural**: desafios compartilhados têm recados, sugestões de leitura e conquistas; as 40 publicações mais recentes podem receber apoios. O autor ou criador pode remover publicações. Encerrados ficam disponíveis para consulta, sem novos recados ou apoios. O selo postal, etiqueta ou arco usa a mesma arte de progresso e pode ser alterado mesmo com regras iniciadas.

- **Primeiros passos:** apresentação dispensável na primeira central vazia, atalhos para modelos, criação e convite. Capas gráficas seguem os temas de perfil, com seis estilos e prévia na edição. Após concluir, a coleção e a ficha oferecem exportação de selo em Story/Post; o nome do desafio pode ser ocultado e nenhum código/mural/membro é exportado.

## Regras

- Datas inclusivas. A conclusão de livro/releitura precisa ter a precisão necessária para caber no período.
- Nos novos desafios, por padrão, o início efetivo é o maior entre o início oficial e o dia de entrada. O criador pode permitir o período inteiro. Os antigos continuam contando como antes.
- Livros: leituras concluídas, inclusive releituras datadas. Novos autores: autores únicos antes do início efetivo. Clássicos e gêneros: classificação cadastrada. Listas: comparação pelo título (sem distinguir caixa); cada nome único conta uma vez.
- Páginas: livros terminados no período contam integralmente; sessões de livros em andamento e página atual (quando iniciados no período) contam sem dobrar a mesma leitura. O último progresso salvo é preservado ao terminar o prazo. Registros antigos não contêm um histórico de cada alteração de página, portanto não é possível reconstruir retroativamente cada página de um dia específico.
- Dias/minutos: dias distintos e sessões registradas no período. Bingo: nove casas; objetivas automáticas ou por confirmação; livres sempre confirmadas. Reutilização de livro configurável.
- A meta coletiva soma as contribuições armazenadas dos participantes. Progresso permanece calculado a partir da estante pelo cliente; não é uma plataforma de competição auditada.

## Privacidade

- **Privado**: apenas criador. **Convite**: criador, pessoas com participação ou solicitação; o código dá acesso à prévia e ao ingresso/pedido. **Clube**: exclusivamente membros atuais. **Público**: usuários autenticados descobrem a ficha do desafio, não o progresso individual antes de entrarem.
- Ranking desligado: criador ainda administra participantes, demais veem somente seu próprio progresso e o total coletivo se houver.
- Ações de ingresso e aprovação verificam a visibilidade, prazo e lotação no banco. A aprovação/entrada usa bloqueio da linha para concorrência.
- A migração mantém registros antigos e invalida os códigos de desafios de clube: compartilhar o link direto continua funcionando para membros.
- O mural exige participação ou autoria e acesso atual ao desafio; solicitantes e visitantes de desafios públicos não o veem. Sair retira acesso ao mural, mas preserva publicações para os outros participantes; excluir o desafio apaga o mural e os apoios. Sair remove participação e o selo associado. Cancelar não apaga os registros. Excluir é definitivo.

## Publicação

1. Fazer backup e aplicar `supabase/desafios-2026-12-16.sql` e em seguida `supabase/desafios-mural-2026-12-17.sql` e `supabase/desafios-capas-2026-12-17.sql` no ambiente de homologação, depois no de produção **antes de publicar o frontend** (novas colunas/RPCs).
2. Validar com duas contas reais: criação privada, convite por código, desafio público, entrada por aprovação, desafio do clube (membro e não membro), lotação, edição protegida, cartela, mural (visitante, participante, moderação e saída), selo e cancelamento.
3. Publicar o frontend depois da migração. Não executar a migração em um banco desconhecido nem publicar sem validar a política de acesso.
4. Verificar telas Início, Juntos, Jornada, Conquistas e livro depois do deploy.

## Testes

- `node scripts/testar-desafios.cjs` (regras de progresso).
- `npx tsc --noEmit`.
- `npm ci` e `node scripts/testar-desafios-rls.mjs` para testar a migração e RLS em PostgreSQL descartável em memória (não conecta à produção). Os testes de regras e RLS também rodam na validação automática do GitHub.

## Próximas evoluções

- Identificação de livros de listas por ID de catálogo/autor, não apenas título; catálogo de critérios por país, período e hábito específico.
- Equipes, ranking competitivo com validação de servidor e histórico detalhado de eventos.
- Upload de capa própria com armazenamento protegido, escolha de outras artes dos selos, paginação do mural, perfil público de conquistas, moderação e denúncias.
- Paginação de descoberta e configurações avançadas de convites.
