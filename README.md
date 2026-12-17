# the bookside

read ✦ track ✦ belong — app de livros pessoais e clubes de leitura.

Feito com **Next.js 15 (App Router) + TypeScript + Tailwind CSS 4**, a partir do design system
*The Bookside* e do canvas *Perfil — Opções*.

## Rodar no computador

```bash
npm install
npm run dev
```

Abra http://localhost:3000 (o app é mobile: use o modo celular do navegador, 390px).

## O que já existe

| Rota | Tela do canvas |
| --- | --- |
| `/entrar` | ONB 1 · entrar (logo animada) |
| `/criar-conta`, `/confirmar-email`, `/esqueci-senha` | ONB 1b, 1c, 1d · conta |
| `/criar-perfil/nome` … `/gostos` | ONB 2 a 4 · os 8 passos de criar perfil |
| `/bem-vinda/clube` | ONB 5 · clube (entrar, criar ou depois) |
| `/bem-vinda/primeiro-livro` | ONB 6 · primeiro livro |
| `/bem-vinda/pronto` | ONB 7 · perfil pronto (o livro que abre) |
| `/criar-perfil/estante/buscar`, `/descobrir` | buscar livro · descobrir (passar / quero ler / já li) |
| `/teste` … `/teste/salvar` | teste "what's your bookside" em estilo revista — agora fora do onboarding, aberto pelo início |
| `/perfil`, `/perfil/editar`, `/perfil/favoritos`, `/perfil/configuracoes` | meu perfil (no computador: layout web C) · editar · escolher favoritos · configurações |
| `/estantes` | minhas estantes · prateleiras ou leque (no computador: layout web) |
| `/estantes/[id]` | estante aberta (lidos, lendo, quero-ler ou criada) · lista ou grade |
| `/estantes/nova` | criar nova estante |
| `/buscar?estante=…` | buscar livro e adicionar na estante |
| `/livro/[id]`, `/livro/[id]/progresso`, `/livro/[id]/avaliar` | página do livro · lendo agora / progresso · avaliar |
| `/numeros`, `/numeros/generos`, `/numeros/retrospectiva` | seus números: meta, páginas, meses, gêneros, autores e retrospectiva (no computador: layout web) |
| `/inicio`, `/clubes`, `/em-breve` | provisórias (com o menu do app) |
| `/autor/[nome]` | página da autoria: foto, biografia (Wikipédia/Wikidata), livros na estante e principais livros |
| `/match` | match de leitoras: quem lê parecido com você (livros, notas, autorias e gêneros) |

## Versão web

A partir de 1024px de largura as telas do app ganham o menu fixo na lateral (`AppShell`) e o perfil usa o layout web "C · hero cheio" do canvas.

## Conta e nuvem (Supabase)

Sem configuração, o app roda no **modo local**: tudo fica só no navegador.
Com o Supabase ligado, cada leitora tem conta (e-mail + senha) e o perfil inteiro é salvo na nuvem.

1. Crie um projeto em https://supabase.com (região São Paulo).
2. **SQL Editor → New query**: rode os arquivos de `supabase/` na ordem abaixo, um por query (veja *Ordem dos SQLs*).
3. **Authentication → Sign In / Providers → Email**: deixe "Confirm email" ligado.
4. (opcional) **Authentication → Emails → Confirm signup**: para mandar um código de 6 dígitos em vez do link, use `{{ .Token }}` no texto. Sem isso, o e-mail chega com um link — tocar nele já entra no app.
5. **Authentication → URL Configuration**: em *Site URL* coloque o endereço da Vercel (ex.: `https://the-bookside.vercel.app`) e em *Redirect URLs* adicione `https://the-bookside.vercel.app/**`.
6. **Project Settings → API**: copie a *Project URL* e a chave *anon / publishable*.
7. Na **Vercel → Settings → Environment Variables**, crie:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (ou `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) = chave anon / publishable
   e faça um **Redeploy**. (Nunca use a chave `service_role` no app.)

### Ordem dos SQLs

Banco novo: todos, nesta ordem. Banco existente: só os que ainda não rodou.

1. `schema.sql`
2. `banco-completo.sql` (já inclui o `social.sql`)
3. `atualizacao-2026-11.sql`
4. `atualizacao-2026-11-coread.sql`
5. `atualizacao-2026-11-club-studio.sql`
6. `atualizacao-2026-11-descoberta.sql`
7. `atualizacao-2026-11-entrelinhas.sql`
8. `atualizacao-2026-11-liga.sql`
9. `conversa-clube-2026-12-02.sql`
10. `imagens-storage-2026-12-02.sql`
11. `presencas-2026-12-07.sql`
12. `perguntas-clube-2026-12-07.sql`
13. `gastar-menos-dados-2026-12-09.sql`
14. `cartas-no-bookside-2026-12-09.sql`
15. `curtidas-estantes-2026-12-09.sql`

Para rodar no computador com a nuvem, copie `.env.example` para `.env.local` e preencha.

Código: `src/lib/supabase.ts` (cliente), `src/lib/nuvem.ts` (sincronização), telas em `src/app/entrar`, `criar-conta`, `confirmar-email`, `esqueci-senha` e `nova-senha`.

## Catálogo de livros

A busca usa a [Open Library](https://openlibrary.org/dev/docs/api/search) direto do navegador (gratuita, sem chave): título, autoria, ano, páginas, capa e sinopse. Sem termo, ou sem conexão, aparecem as sugestões locais de `src/lib/dados.ts`. Código em `src/lib/catalogo.ts`.

## Organização

- `src/app/globals.css` — tokens do design system (cores, fontes, raios) e animações.
- `src/components/` — `Botao`, `Tela`, `Passo` (estrutura das telas de onboarding), `CapaLivro`…
- `src/lib/perfil-store.ts` — estado do perfil (zustand). **Hoje salvo no navegador.**
- `src/lib/dados.ts` — temas, frases, metas, gêneros e sugestões de livros.
- `public/brand/` — logos do design system.

## Próximos passos

1. Supabase Storage para foto e capa (hoje vão dentro do perfil, como imagem reduzida).
2. Revisar os textos dos arquétipos marcados como rascunho em `src/lib/teste.ts`.
3. Feed e clubes.

### Migrações do Supabase pelo GitHub Actions

Salve os novos SQLs em `supabase/migrations/AAAAmmddHHMMSS_nome.sql`, com um
horário UTC único e um nome em minúsculas. Os SQLs históricos na raiz de
`supabase/` continuam disponíveis para referência e ficam fora dessa
automação. Não altere o conteúdo de uma migração já aplicada. Crie outro
arquivo para corrigir ou complementar uma migração anterior.

O workflow **Migrações do Supabase** fica na aba **Actions → Run workflow**.
Escolha a referência, o ambiente e a operação:

- **planejar** (padrão) lista as migrações aplicadas e pendentes dessa referência em uma transação de leitura.
- **aplicar** executa as pendentes em uma transação única e registra nome e checksum no histórico privado do banco. Uma falha desfaz o lote. Use SQL transacional, sem `BEGIN`, `COMMIT` ou `CREATE INDEX CONCURRENTLY` dentro dos arquivos.

Use os environments `homologação` e `produção`, cada um com
`SUPABASE_DB_URL` do seu projeto. Teste a branch da funcionalidade em
homologação antes de publicar. O destino `produção` exige a `main`.
Em **Settings → Environments → produção**, restrinja as branches de
deploy à `main` para proteger o secret também contra outros workflows.

A Vercel publica a `main` automaticamente. Combine a ordem do deploy e
da migração antes do merge. O workflow de SQL é manual e separado do
deploy da aplicação.
