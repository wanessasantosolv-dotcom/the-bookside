# Auditoria pré-lançamento — fase 1

**Não mesclar nem publicar antes dos testes em homologação.** O SQL em `supabase/auditoria-pre-lancamento.sql` deve ser aplicado primeiro no banco de homologação (pjvujkqdgomqtbvbxmlc). Sem a migração, a busca externa retorna 503 em vez de ignorar limites. Não aplicar em produção sem autorização e plano de reversão.

- Verificar com duas contas fictícias: leitura do próprio perfil privado; acesso somente à projeção pública do outro perfil; nenhuma exposição de dados de empréstimo, foco, anotações do journal, IDs de estantes privadas; estantes públicas e resenhas continuam funcionando.
- Validar que não membros não consultam cargo de outros clubes; participantes não podem mover vínculos para outro clube, leitura conjunta ou desafio; upserts normais continuam funcionando.
- Validar RPC de limite em autenticação: 40 chamadas permitidas por janela de uma hora, demais negadas, outra conta independente, anônimo sem acesso. Verificar concorrência e expiração, inclusive em instâncias distintas. Login por @ e e-mail: testar credencial válida, inválida e bloqueio de tentativas; não usar contas reais.
- Verificar o alerta da view de projeção pública: ela precisa acessar perfis privados sem abrir a tabela base, por isso utiliza projeção explícita e security barrier, sem grant anônimo.
- CI: Jornada verifica contagem e texto real do novo card, detalhes, troca de ano e responsividade. SEO: título, canonical, OG, Twitter, robots e sitemap apenas de páginas públicas. O domínio usado é o atual na Vercel; mudar quando houver domínio oficial.
- Ainda pendente: evidência de PageSpeed em celular e desktop, testes em aparelhos reais Safari/Chrome, inventário dos fornecedores de dados e retenção, revisão LGPD, analytics/consentimento, rate limiting de demais endpoints e revisão geral das validações.
