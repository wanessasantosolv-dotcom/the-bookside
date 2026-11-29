# Prova de conceito de lombadas

Abra **Estantes → Comparar lombadas experimentais** na homologação. O teste compara as mesmas alturas, espessuras, prateleira e iluminação. A ficha inferior mostra a capa e as amostras ampliadas. A estante habitual segue com seu componente atual.

## Edições e direitos

| Edição de referência | Fonte da capa | Original para extração |
| --- | --- | --- |
| A Seleção, Seguinte, 2012, brochura, 368 p., ISBN 9788565765015, 140 × 210 mm | [Catálogo e capa da Companhia das Letras](https://www.companhiadasletras.com.br/livro/9788565765015/a-selecao) | Sem arquivo autorizado identificado |
| Caraval, Novo Conceito, 2017, brochura, 352 p., ISBN 9788581638560 | [Catálogo e capa da Novo Conceito](https://www.editoranovoconceito.com.br/produto/caraval/) | Sem arquivo autorizado identificado |

A edição de capa dura de Caraval tem outro ISBN. A espessura segue 0,12 mm por folha + 2 mm de capas, arredondada para apresentação. A altura de Caraval é uma estimativa de 210 mm. As duas capas são carregadas diretamente dos respectivos catálogos e usadas como referência no Preview protegido. Não foi encontrada concessão explícita de licença para copiar ou distribuir essas artes comercialmente. O deploy armazena apenas duas texturas complementares produzidas com a ferramenta de geração de imagens desta sessão (~20 KB ao todo), sem lettering nem logotipos originais. Antes de expandir o híbrido, registrar o direito de uso de cada fonte e de seus recortes.

## Métodos

- **Atual.** Usa o componente existente na mesma escala física das outras amostras. A estante habitual mantém suas dimensões originais.
- **Original.** O script offline aceita quatro vértices de uma fotografia aprovada, orienta por EXIF, aplica homografia com reamostragem bicúbica e exporta WebP. ISBN, fonte, autorização, SHA-256 e versão saem no manifesto. A interface sinaliza a ausência das duas originais. A seleção dos vértices é manual. Detecção de quadrilátero pode sugerir candidatos no futuro, mas vincular a foto à edição e registrar autorização continua necessário.
- **Híbrido.** Duas regiões distintas da capa, ajustadas proporcionalmente à área visível, mostram foto e tecido no primeiro título e arabescos e detalhes azulados no segundo. O centro usa composição tipográfica do navegador. Os recortes preferidos foram selecionados na revisão visual assistida e registrados como coordenadas. O fallback aplica duas regiões determinísticas usando as dimensões da frente. Uma capa que não abre deixa o fundo e o texto visíveis. O utilitário offline extrai a paleta por quantização. A amostra usa cores revistas para garantir contraste. OCR e segmentação de lettering não foram usados. Letras vazadas sobre fundos complexos precisariam de máscara e revisão de direitos.
- **IA.** Análise visual assistida nesta sessão identificou tecido azul em camadas, ornamentos prateados e campo de contraste em A Seleção, e arabescos bordôs, fundo escuro e motivo ciano em Caraval. Essa descrição guiou dois fundos em uma única chamada, recortados e exportados em duas texturas WebP. Título e autor são texto do navegador. A textura fica identificada como reconstrução. Não houve chamada ao Gemini ou ao Groq nesse processamento. O repositório já usa Gemini e Groq para texto, mas não tem um serviço de geração de imagens integrado à estante. Um contrato futuro de análise multimodal pode retornar `cortes`, `paleta`, `acabamento`, `confianca` e `motivoDeContingencia` com validação de esquema e limites de coordenadas.

A [referência do SHELVD](https://shelvd.io/) usa silhuetas encostadas, lombadas estreitas e identidade gráfica por livro. A prova reproduz essa lógica de proporção e acabamento com o estilo do Bookside. Nas amostras deste teste, a IA preenche melhor a área vertical e o híbrido preserva pixels da edição. O híbrido perde continuidade entre seções e nenhuma comparação com uma lombada física medida foi possível. Inclinação e empilhamento não foram aplicados às duas amostras para manter a comparação frontal.

CSS separa suporte físico, textura e texto, e mantém ajustes rápidos e acessíveis. SVG seria uma opção para máscaras e ornamentos vetoriais, Canvas para rasterizar em lote em ambiente controlado. Sharp já está presente como dependência do Next, mas a extração desta prova é offline em Pillow + NumPy para homografia explícita. Nenhuma dessas dependências foi adicionada ao runtime do app. Em uma fila de produção, usar Sharp/libvips para decodificação e WebP e uma biblioteca com homografia para os recortes de fotografia. Um motor 3D não é necessário para a comparação.

## Fluxo reutilizável e catálogo

1. Normalizar e validar o ISBN-13. Sem ISBN, usar identificador estável do fornecedor e edição, nunca título isolado. Capturar URL da capa, autor, editora, páginas, altura e espessura. Persistir se algum dado físico for estimado.
2. Consultar arte publicada por edição e versão. Priorizar original autorizada, híbrido, IA revisada e, na ausência, programática. Armazenar origem, licença, paleta, dimensões, hash, versão, datas, estado e qualidade junto da arte. Imagens de capa de origens genéricas precisam de identificação de edição e validação de tipo, tamanho e URL.
3. Enfileirar sob demanda com unicidade por `(edicao, metodo, versao)`. Reivindicar o job em transação com bloqueio/lease, limitar tempo e tentativas e usar hash para nomes imutáveis no Storage. Publicar trocando o ponteiro somente depois da aprovação. Enquanto o job estiver pendente ou falhar, renderizar a alternativa já disponível. Nenhuma geração acontece na abertura da estante.
4. Separar bucket editorial de uploads privados. Apenas a tarefa de processamento escreve no catálogo. O app lê registros publicados. Uploads do usuário ficam em bucket privado com RLS por proprietário, URLs assinadas e sem promoção automática ao catálogo. Não usar a chave de serviço no navegador. Proteger o trabalhador de SSRF restringindo hosts e redirecionamentos, validando tamanho, pixels e MIME.

## Custos e escala

Estimativas marginais em USD, antes das franquias e do plano base. Premissas: 20 KB por edição para uma arte publicada, 10 carregamentos por edição por mês, 100% em cache ou 100% sem cache para os dois extremos, 1 geração por edição somente no cenário IA. Preços consultados em 29/11/2026. A taxa de sucesso para o catálogo é desconhecida, pois a amostra tem duas edições. A disponibilidade de originais autorizadas foi 0 de 2. Uma política de geração só para 10% das edições reduz proporcionalmente a coluna de geração.

| Edições | Espaço/transferência mensal | Storage/mês | Transferência cache/sem cache por mês | Processamento ilustrativo, uma vez | Exemplo IA, saída 1K, única vez |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 0,002 GB / 0,02 GB | $0,00004 | $0,0006 / $0,0018 | $0,0015 | $3,36 |
| 1.000 | 0,02 GB / 0,2 GB | $0,00043 | $0,006 / $0,018 | $0,0154 | $33,60 |
| 10.000 | 0,2 GB / 2 GB | $0,00426 | $0,06 / $0,18 | $0,154 | $336 |
| 100.000 | 2 GB / 20 GB | $0,04260 | $0,60 / $1,80 | $1,54 | $3.360 |

[Supabase Storage, $0,0213/GB-mês](https://supabase.com/docs/guides/storage/pricing) · [Supabase egress, $0,03 em cache / $0,09 por GB sem cache](https://supabase.com/docs/guides/platform/manage-your-usage/egress) · [Gemini API, $0,0336 por saída de 1K no Gemini 3.1 Flash Lite Image](https://ai.google.dev/gemini-api/docs/pricing). A coluna não representa cobrança realizada. Entradas, repetições, licenças, curadoria e computação são adicionais. O híbrido e a extração têm custo de geração externa de $0, além do processamento, licenças e eventual revisão humana. Para processamento pago, multiplique o CPU ativo medido em segundos por edição × edições ÷ 3.600 × tarifa regional por CPU-hora, somando memória, invocações e leitura da fonte. A prova usa processamento local e não mediu tarifas ou latências de uma fila remota. [Preços regionais de computação Vercel](https://vercel.com/docs/functions/usage-and-pricing).

A coluna de processamento exemplifica a tarifa de São Paulo em Vercel Pro ($0,221 por CPU-hora e $0,0183 por GB-hora), com 0,22 s de CPU e 0,24 s de execução por edição, 1 GB de memória e $0,60 por milhão de invocações. Os tempos vieram de uma extração sintética local de 120 × 640 incluindo a inicialização. É uma sensibilidade de preço, sem medição ou contratação de worker remoto.

## Reprodução da prova

- Build local com `NEXT_PUBLIC_VERCEL_ENV=preview` e `NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF=homologação`. O teste de navegador é `scripts/testar-lombadas.cjs` e usa Chromium, Playwright Core e uma sessão sintética isolada. `BOOKSIDE_TEST_URL` aponta para o Next local. `BOOKSIDE_CAPA_SELECAO` e `BOOKSIDE_CAPA_CARAVAL` permitem repetir o ensaio com arquivos baixados das fontes oficiais, além do teste de falha. Use somente dados fictícios no build local de teste.
- O utilitário `scripts/processar-lombada.py` usa Pillow e NumPy. Informe um arquivo local, o ISBN e a fonte. Para extração acrescente `--vertices` (quatro coordenadas após orientação EXIF, em sentido horário a partir do topo esquerdo), `--autorizacao` e `--saida`. Sem esses argumentos, ele só identifica dimensões, paleta e hash.
