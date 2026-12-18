# Busca complementar do Bookside

A busca principal preserva Google Books, Open Library e traduções pelo Wikidata. A rota `/api/catalogo-extra` consulta Internet Archive (metadados públicos, não arquivos) e BrasilAPI ao receber ISBN; Hardcover é opcional, via token de servidor. As respostas são limitadas, têm prazo de 6,5 segundos por provedor e cache apenas quando as chamadas concluem. Falhas são isoladas e não apagam resultados existentes. ISBN/ASIN e links de produto Amazon com ASIN são reconhecidos; reconhecer um código não significa que alguma fonte possua seus dados.

## Configurar Hardcover

Confirme as condições comerciais e limites em https://hardcover.app/account/api, crie um token apropriado de leitura do catálogo, adicione `HARDCOVER_API_TOKEN` às variáveis de ambiente do projeto Vercel e faça novo deploy. Sem token o provedor não é chamado. A resposta da API deve ser testada com a credencial real (os testes unitários usam mocks).

A busca também considera a biblioteca privada da própria pessoa, sem enviá-la ao servidor. O catálogo colaborativo público, moderação de contribuições, busca em fonte comercial Amazon e a inclusão de fanfics por URL exigem uma próxima etapa: autorização adequada, consentimento e fluxo de correção/denúncia. Não há scraping de Goodreads, Skoob ou Wattpad, nem compra de ISBNdb.

## Validação

`node scripts/testar-catalogo-extra.mjs` (Node 22.13+ ou 24). Teste manual em produção: busca por título (em português e no original), ISBN e ASIN, importação de CSV e abertura de resultado. Exemplo para conferir a cobertura: `A Mangueira do Bombeiro` / `B085YD4VVT` — o registro não é incluído artificialmente nem garantido por essas fontes. Se não encontrado, há cadastro manual existente.
