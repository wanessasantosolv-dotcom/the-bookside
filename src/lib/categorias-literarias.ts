/** Vocabulário compartilhado pela edição, importação e classificação de sinopses. */
export const familias: Record<string, Record<string, string[]>> = {
  "Literatura": {
    "ficção brasileira": [
      "brazilian fiction"
    ],
    "ficção contemporânea": [
      "contemporary fiction"
    ],
    "ficção latino-americana": [
      "latin american fiction"
    ],
    "ficção histórica": [
      "historical fiction"
    ],
    "ficção literária": [
      "literary fiction"
    ],
    "clássicos": [
      "classics",
      "literatura clássica"
    ],
    "contos": [
      "short stories"
    ],
    "crônica": [
      "crônicas"
    ],
    "crítica literária": [
      "literary criticism"
    ],
    "poesia": [
      "poetry"
    ],
    "poesia brasileira": [
      "brazilian poetry"
    ],
    "não ficção": [
      "nonfiction",
      "nonfiction general"
    ]
  },
  "Romance": {
    "romance": [
      "love stories"
    ],
    "comédia romântica": [
      "romantic comedy",
      "romance romantic comedy"
    ],
    "romance histórico": [
      "historical romance",
      "romance historical"
    ],
    "romance paranormal": [
      "paranormal romance",
      "romance paranormal"
    ],
    "romance sombrio": [
      "dark romance",
      "romance dark"
    ],
    "romance contemporâneo": [
      "contemporary romance",
      "romance contemporary"
    ],
    "chick lit": [
      "chicklit"
    ],
    "ficção erótica": [
      "erotic fiction",
      "erotica"
    ]
  },
  "Ficção LGBTQIA+": {
    "ficção LGBTQIA+": [
      "lgbt fiction",
      "lgbtq fiction",
      "lgbtqia fiction"
    ],
    "romance bissexual": [
      "bisexual romance",
      "romance lgbtq bisexual"
    ],
    "romance gay": [
      "gay romance",
      "romance lgbtq gay"
    ],
    "romance sáfico": [
      "sapphic romance",
      "lesbian romance",
      "romance lgbtq lesbian"
    ]
  },
  "Fantasia e ficção científica": {
    "fantasia": [
      "fantasy"
    ],
    "fantasia épica": [
      "epic fantasy",
      "fantasy epic"
    ],
    "fantasia urbana": [
      "urban fantasy",
      "fantasy urban"
    ],
    "fantasia sombria": [
      "dark fantasy",
      "fantasy dark fantasy"
    ],
    "realismo mágico": [
      "magical realism"
    ],
    "ficção científica": [
      "science fiction"
    ],
    "ficção distópica": [
      "dystopian fiction",
      "dystopian"
    ],
    "space opera": [
      "science fiction space opera"
    ],
    "cyberpunk": [
      "science fiction cyberpunk"
    ]
  },
  "Mistério e suspense": {
    "policial": [
      "detective fiction"
    ],
    "crime": [
      "crime fiction"
    ],
    "mistério": [
      "mystery",
      "mystery fiction"
    ],
    "suspense": [
      "thrillers",
      "thriller"
    ],
    "suspense psicológico": [
      "psychological thriller",
      "thrillers psychological"
    ],
    "terror": [
      "horror"
    ]
  },
  "Narrativas e humor": {
    "drama": [
      "drama"
    ],
    "drama familiar": [
      "family saga"
    ],
    "formação": [
      "coming of age"
    ],
    "ação e aventura": [
      "action and adventure"
    ],
    "ficção de guerra": [
      "war fiction"
    ],
    "comédia": [
      "comedy"
    ],
    "ficção humorística": [
      "humorous fiction",
      "fiction humorous"
    ]
  },
  "Quadrinhos": {
    "quadrinhos": [
      "comics and graphic novels",
      "histórias em quadrinhos"
    ],
    "graphic novels": [
      "graphic novel"
    ],
    "mangá": [
      "manga"
    ],
    "cartuns": [
      "cartoons",
      "cartuns e quadrinhos"
    ]
  },
  "Artes e cultura": {
    "arquitetura": [
      "architecture"
    ],
    "arte": [
      "art"
    ],
    "cinema e vídeo": [
      "film and video",
      "performing arts film"
    ],
    "design": [
      "design"
    ],
    "fotografia": [
      "photography"
    ],
    "música": [
      "music"
    ]
  },
  "Tecnologia": {
    "computação": [
      "computers",
      "computer science"
    ],
    "inteligência artificial": [
      "artificial intelligence"
    ],
    "internet": [
      "internet"
    ],
    "programação": [
      "computer programming",
      "programming"
    ],
    "tecnologia e engenharia": [
      "technology and engineering"
    ]
  },
  "Negócios": {
    "economia": [
      "economics"
    ],
    "empreendedorismo": [
      "entrepreneurship"
    ],
    "finanças pessoais": [
      "personal finance"
    ],
    "investimentos": [
      "investments and securities",
      "investing"
    ],
    "liderança": [
      "leadership"
    ],
    "marketing": [
      "marketing"
    ],
    "negócios": [
      "business and economics"
    ]
  },
  "Saúde": {
    "exercícios": [
      "exercise",
      "exercise and fitness"
    ],
    "medicina": [
      "medical",
      "medicine"
    ],
    "nutrição": [
      "nutrition"
    ],
    "saúde e bem-estar": [
      "health and fitness",
      "wellness"
    ],
    "saúde mental": [
      "mental health"
    ]
  },
  "Culinária": {
    "bebidas": [
      "beverages"
    ],
    "confeitaria e panificação": [
      "baking",
      "pastry"
    ],
    "culinária": [
      "cooking"
    ],
    "culinária internacional": [
      "international cooking",
      "cooking regional and ethnic"
    ],
    "gastronomia e vinhos": [
      "gastronomy",
      "wine and wine making"
    ]
  }
};

const normalizar = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
  .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();

const aliases = new Map<string, string>();
for (const grupo of Object.values(familias)) {
  for (const [nome, termos] of Object.entries(grupo)) {
    for (const termo of [nome, ...termos]) aliases.set(normalizar(termo), nome);
  }
}

export const nomesDaTaxonomia = Object.values(familias).flatMap(Object.keys);

export function categoriasDoCaminho(valor: string) {
  const partes = valor.split(/\s*\/\s*/);
  const nomes = new Set<string>();
  for (let inicio = 0; inicio < partes.length; inicio++) {
    for (let fim = inicio + 1; fim <= partes.length; fim++) {
      const termo = normalizar(partes.slice(inicio, fim).join(" "));
      if (termo === "romance" && partes.length === 1) continue;
      const nome = aliases.get(termo);
      if (nome) nomes.add(nome);
    }
  }
  return [...nomes];
}
