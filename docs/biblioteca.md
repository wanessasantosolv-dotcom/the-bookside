# A biblioteca do Bookside

Acesso: /descobrir/biblioteca. Diálogo ramificado, até 4 respostas, prateleiras com até 6 capas clicáveis, edição em português confirmada no Google Books e filtro de tamanho (não apresenta tamanho desconhecido quando definido). Livros já na estante são excluídos; rejeição vale na sessão.

## Configuração
- Reutiliza GOOGLE_BOOKS_API_KEY, GEMINI_API_KEY e GROQ_API_KEY do projeto.
- Para pesquisa web real, adicionar BRAVE_SEARCH_API_KEY na Vercel (server-side) e fazer redeploy. Sem essa chave usa IA sem afirmar pesquisa; sem IA usa catálogo. A busca externa recebe apenas critérios escolhidos, sem nome, email ou histórico.
- A busca por livros de uma resposta usa até 10 candidatos, em lotes de 3. Cache de sugestões em memória por 6h, não persistente no Supabase; limite por conta e instância de 8 pesquisas por hora.
- Adicionar as artes aprovadas em public/biblioteca/lendo.webp, ouvindo.webp e buscando.webp. Cenário provisório CSS se arquivos não estiverem disponíveis. As artes devem ter proporção 3:4, com as duas primeiras prateleiras vazias no mesmo lugar. Coordenadas do overlay são proporcionais ao cenário.
- Conversa livre, animações detalhadas e histórico persistente ficam para outra rodada.

## Validação manual
1. Entrar em Descobrir > A biblioteca; tocar numa capa da vitrine.
2. Responder cada caminho inicial e verificar que conclui em até 4 respostas.
3. Testar voltar e recomeçar durante a busca; resultado anterior não deve reaparecer.
4. Confirmar título/autoria/capa de cada edição, fonte quando presente e idioma português.
5. Salvar em Quero ler e confirmar que a obra não é sugerida novamente.
6. Testar API sem chave Brave, sem chaves IA, timeout e ausência de resultados; nenhum resultado inventado.
7. Testar mobile e desktop após colocar as três artes, foco de teclado e leitor de tela.
