# O livreiro

Acesso: /descobrir/biblioteca, ou direto por uma resposta do convite em Descobrir (`?p=pergunta&o=opção`).

- **Perguntas e escolha** (`src/lib/livreiro.ts`): quatro toques sobre o livro que a pessoa quer; a segunda e a terceira dependem da primeira. Tudo local, sem esperar rede.
- **Acervo** (`src/lib/livreiro-acervo.ts`): obras com capa em `capas-curadorias.json`, marcas e uma pista sem spoiler. Para incluir um livro, cadastrar a capa e acrescentar uma linha.
- Temas pesados só aparecem na frente quando pedidos. Livros da estante da pessoa não são indicados.
- **Além do acervo**: a IA indica qualquer obra e o servidor só envia o que confirma no Google Books (título, autoria, edição em português e capa). Os livros entram na fileira conforme são confirmados.
- **Pedido escrito**: vai direto para essa busca. Se nada for confirmado, tenta o acervo e depois a pesquisa na internet, sem pedir nada à pessoa.
- **Ajustes** (mais leve, mais curto, menos óbvio) refazem a fileira mantendo o pedido. "Ver mais" continua a fileira.
- Perguntas e livros recentes ficam no navegador (`bookside-livreiro`) para variar entre visitas.
- **Sem livro infantil**: regra no pedido à IA e filtro `infantil` sobre a ficha do Google Books.
- A estante do fundo é arrumada uma vez por visita; só se mexe enquanto o gato procura.
- **Sala**: luz apagada puxa terror, chuva puxa melancólicos, globo sorteia região, estrela escolhe sozinha.
- **Arte** (`public/biblioteca`): `sala-*.webp` no computador (1672×941), `*.webp` no celular (1056×1408). Vagas, objetos e olhos usam coordenadas da arte.
