# O livreiro

Acesso: /descobrir/biblioteca, ou direto por uma resposta do convite em Descobrir (`?p=pergunta&o=opção`).

- **Perguntas e escolha** (`src/lib/livreiro.ts`): quatro toques sobre o livro que a pessoa quer; a segunda e a terceira dependem da primeira. Tudo local, sem esperar rede.
- **Acervo** (`src/lib/livreiro-acervo.ts`): obras com capa em `capas-curadorias.json`, marcas e uma pista sem spoiler. Para incluir um livro, cadastrar a capa e acrescentar uma linha.
- Temas pesados só aparecem na frente quando pedidos. Livros da estante da pessoa não são indicados.
- **Pedido escrito**: a IA só traduz a frase em marcas (até 4,5 s); sem resposta, vale a leitura local por palavras-chave.
- **Buscar na internet**: pesquisa completa na internet em segundo plano (até 1 min), com fonte.
- **Sala**: luz apagada puxa terror, chuva puxa melancólicos, globo sorteia região, estrela escolhe sozinha.
- **Arte** (`public/biblioteca`): `sala-*.webp` no computador (1672×941), `*.webp` no celular (1056×1408). Vagas, objetos e olhos usam coordenadas da arte.
