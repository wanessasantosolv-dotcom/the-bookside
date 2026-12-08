# A biblioteca do Bookside

Acesso: /descobrir/biblioteca. Diálogo ramificado, até 4 respostas, vitrine com até 9 capas clicáveis da curadoria e até 6 recomendações visíveis, edição em português confirmada no Google Books e preferência de tamanho (alternativas com tamanho diferente/desconhecido são sinalizadas). Livros já na estante são excluídos; rejeição vale na sessão.

## Configuração
- Reutiliza GOOGLE_BOOKS_API_KEY, GEMINI_API_KEY e GROQ_API_KEY do projeto.
- Pesquisa web pelo mesmo motor de Descobrir: Gemini com Google Search; alternativa Tavily + Groq/Gemini. Usa as chaves existentes. Sem evidência externa ou com poucos resultados, usa a curadoria editorial já cadastrada e depois consultas ao catálogo. A origem é identificada por livro. O critério principal orienta a reserva; tamanho e demais preferências orientam a ordenação. Nenhuma chave Brave é necessária. A busca envia apenas critérios escolhidos, sem dados da conta.
- Reaproveita a confirmação de edições em português no servidor, sem repetir consultas no cliente. Cache de resultados com fontes em memória por 6h; limite por conta e instância de 8 pesquisas por hora.
- Adicionar as artes aprovadas em public/biblioteca/lendo.webp, ouvindo.webp e buscando.webp. Cenário provisório CSS se arquivos não estiverem disponíveis. A composição web amplia a sala com elementos CSS sem deformar a arte original. O primeiro plano reutiliza a imagem da pose com recorte CSS; a conversa abre ao clicar no gato e pode ser fechada sem perder as respostas. A vitrine embaralha as capas locais a cada entrada e não consome APIs. As artes devem ter proporção 3:4, com as duas primeiras prateleiras vazias no mesmo lugar. Coordenadas do overlay são proporcionais ao cenário.
- Conversa livre, animações detalhadas e histórico persistente ficam para outra rodada.

## Validação manual
1. Entrar em Descobrir > A biblioteca; tocar numa capa da vitrine.
2. Responder cada caminho inicial e verificar que conclui em até 4 respostas.
3. Testar voltar e recomeçar durante a busca; resultado anterior não deve reaparecer.
4. Confirmar título/autoria/capa de cada edição, fonte quando presente e idioma português.
5. Salvar em Quero ler e confirmar que a obra não é sugerida novamente.
6. Testar API sem as chaves de pesquisa, sem chaves IA, timeout e ausência de resultados; nenhum resultado inventado.
7. Testar mobile e desktop após colocar as três artes, foco de teclado e leitor de tela.
