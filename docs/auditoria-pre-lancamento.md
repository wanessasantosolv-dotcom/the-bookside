# Auditoria pré-lançamento — fase 1

**Não mesclar nem publicar antes dos testes em homologação.** O SQL em `supabase/auditoria-pre-lancamento.sql` deve ser aplicado primeiro no banco de homologação (pjvujkqdgomqtbvbxmlc). Sem a migração, a busca externa retorna 503 em vez de ignorar limites. Não aplicar em produção sem autorização e plano de reversão.

- Verificar com duas contas fictícias: leitura do próprio perfil privado; acesso somente à projeção pública do outro perfil; nenhuma exposição de dados de empréstimo, foco, anotações do journal, IDs de estantes privadas; estantes públicas e resenhas continuam funcionando.
- Validar que não membros não consultam cargo de outros clubes; participantes não podem mover vínculos para outro clube, leitura conjunta ou desafio; upserts normais continuam funcionando.
- Validar RPC de limite em autenticação: 40 chamadas permitidas por janela de uma hora, demais negadas, outra conta independente, anônimo sem acesso. Verificar concorrência e expiração, inclusive em instâncias distintas. Login por @ e e-mail: testar credencial válida, inválida e bloqueio de tentativas; não usar contas reais.
- Verificar o alerta da view de projeção pública: ela precisa acessar perfis privados sem abrir a tabela base, por isso utiliza projeção explícita e security barrier, sem grant anônimo.
- CI: Jornada verifica contagem e texto real do novo card, detalhes, troca de ano e responsividade. SEO: título, canonical, OG, Twitter, robots e sitemap apenas de páginas públicas. O domínio usado é o atual na Vercel; mudar quando houver domínio oficial.
- Ainda pendente: reteste do PageSpeed após publicação, testes em aparelhos reais Safari/Chrome, inventário dos fornecedores de dados e retenção, revisão LGPD, analytics/consentimento, rate limiting de demais endpoints e revisão geral das validações.

## PageSpeed — 16/12/2026 (produção, /entrar)
- Mobile: performance 94, acessibilidade 100, SEO 100, boas práticas 96; LCP 3,0s, FCP 1,1s, TBT 20ms, CLS 0.
- Desktop: performance 99, acessibilidade 100, SEO 100, boas práticas 96; LCP 0,5s, FCP 0,3s, TBT 0ms, CLS 0.
- Não há dados de campo. Relatório: https://pagespeed.web.dev/analysis/https-the-bookside-vercel-app-entrar/6fx58gcztovxpyxkjy1t3s?form_factor=mobile
- Oportunidades: imagens responsivas (~190 KiB no mobile), evitar aquecimento de recomendações nas telas públicas, eliminar tentativa CORS desnecessária ao validar a dimensão das capas. Repetir após a publicação autorizada. A análise não cobre as telas autenticadas nem dispositivos reais.

## Dependências
- CI passou a separar análise de dependências e testes funcionais; gravidade alta/crítica causa falha visível.
- npm audit encontrou cross-spawn crítico (desenvolvimento) e PostCSS antigo transitivo do Next.js (produção). Foram gerados overrides específicos para cross-spawn 7.1.1 e PostCSS 8.5.32, sem trocar a versão principal do framework. A resolução deve passar por npm ci, audit, lint, build e navegador antes de mesclar.

## Atualização 17/12/2026
- Sincronização com o main sem sobrescrever as mudanças recentes de interface e descoberta.
- O limite de 40 requisições por hora por conta passa a abranger tanto a etapa rápida quanto a completa da descoberta: ambas consultam catálogos externos. A cache por conta evita cobrança de pesquisas já armazenadas.
- Proxy de capas: HTTPS, validação de destino a cada redirecionamento, apenas imagens raster, limite 10 MiB e timeout de 8 segundos. SVG não é devolvido pelo proxy por conter conteúdo ativo. Catálogos públicos continuam funcionando sem conta, com parâmetros numéricos inteiros, prazo e tratamento de resposta inválida.
- Auditoria de dependências do commit anterior: zero vulnerabilidades de produção detectadas; seis moderadas no desenvolvimento. CI completo anterior aprovado; repetir na revisão sincronizada.


### Medição opcional (GA4)
- Desativada por padrão e em previews. Não há tag externa nem configuração de chave no código.
- Consentimento por navegador, recusável e revogável em Configurações / Estantes visíveis e na política de privacidade.
- Eventos permitidos: `login` por senha, `sign_up` com sessão ou OTP confirmado e `tour_complete`. Login social e confirmação de cadastro por link ainda não instrumentados.
- API autenticada, validação de campos/tamanho, limite diário por conta (SQL versionado, não aplicado); falha fechada sem a cota.
- Antes de ativar: revisar SQL e testar em homologação, criar propriedade GA4, configurar `GA_MEASUREMENT_ID` e `GA_API_SECRET` somente no servidor; manter `NEXT_PUBLIC_ANALYTICS_ENABLED` desligado até conclusão. Verificar eventos na propriedade de teste, retenção, tratamento de exclusão e transferência internacional, contato do controlador e informações de privacidade. Nunca publicar segredos no GitHub.
