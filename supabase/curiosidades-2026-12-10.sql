-- curiosidades literárias do início. pode rodar mais de uma vez: não apaga nem duplica nada.
-- não quer alguma? apague o bloco dela antes de rodar (cuidado com a vírgula do anterior).
create table if not exists public.curiosidades (
  id bigint generated always as identity primary key,
  texto text not null unique,
  livro text,
  fonte text not null,
  link text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

alter table public.curiosidades enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'curiosidades' and policyname = 'curiosidades: todos leem') then
    create policy "curiosidades: todos leem" on public.curiosidades for select using (ativo);
  end if;
end $$;

grant select on public.curiosidades to anon, authenticated;

insert into public.curiosidades (texto, livro, fonte, link) values
  ('Harry Potter foi recusado por 12 editoras. Só saiu porque a filha de 8 anos do dono da Bloomsbury leu o primeiro capítulo e pediu o resto.',
   'Harry Potter', 'Biography',
   'https://www.biography.com/authors-writers/a99894286/jk-rowling-harry-potter-facts'),
  ('Tolkien estava corrigindo provas quando achou uma folha em branco e escreveu nela a primeira frase de O Hobbit.',
   'O Hobbit', 'Britannica',
   'https://www.britannica.com/topic/The-Hobbit'),
  ('Frankenstein nasceu de um desafio: numa temporada de chuva, Byron propôs que cada um escrevesse uma história de fantasma. Mary Shelley tinha 18 anos.',
   'Frankenstein', 'Mental Floss',
   'https://www.mentalfloss.com/literature/books/10-monstrous-facts-about-frankenstein'),
  ('Orgulho e Preconceito se chamava Primeiras Impressões. O primeiro editor recusou o manuscrito sem nem ler.',
   'Orgulho e Preconceito', 'Wake Forest University',
   'https://zsr.wfu.edu/2013/pride-and-prejudice-by-jane-austen-1813/'),
  ('Com um prazo apertado para entregar O Jogador, Dostoiévski ditou o livro a uma estenógrafa. Entregou a tempo e se casou com ela.',
   'Crime e Castigo', 'The New York Review of Books',
   'https://www.nybooks.com/articles/1975/10/30/the-dostoevskys/'),
  ('O autor de O Pequeno Príncipe era piloto e já tinha sofrido uma queda de avião no deserto do Saara, como o narrador do livro.',
   'O Pequeno Príncipe', 'National WWII Museum',
   'https://www.nationalww2museum.org/war/articles/the-little-prince-antoine-de-saint-exupery'),
  ('A primeira editora de O Alquimista imprimiu só 900 exemplares e desistiu do livro.',
   'O Alquimista', 'Britannica',
   'https://www.britannica.com/topic/The-Alchemist-novel-by-Coelho'),
  ('A ideia de Jogos Vorazes veio de uma noite trocando de canal, entre um reality show e imagens de guerra.',
   'Jogos Vorazes', 'NPR',
   'https://www.npr.org/transcripts/112119277'),
  ('Crepúsculo começou com um sonho: uma moça e um vampiro conversando numa clareira.',
   'Crepúsculo', 'Time',
   'https://content.time.com/time/magazine/article/0,9171,1938712,00.html'),
  ('1984 quase se chamou O Último Homem da Europa.',
   '1984', 'History Today',
   'https://www.historytoday.com/node/57086'),
  ('Percy Jackson começou como história de ninar para o filho do autor, que tem TDAH e dislexia, como o herói.',
   'Percy Jackson', 'GreatSchools',
   'https://www.greatschools.org/gk/articles/rick-riordan-essay/'),
  ('O criador de Sherlock Holmes acreditou em fotos de fadas feitas por duas meninas. Eram recortes de papel.',
   null, 'Public Domain Review',
   'https://publicdomainreview.org/essay/sir-arthur-and-the-fairies/'),
  ('O cachorro de Steinbeck comeu metade do primeiro manuscrito de Ratos e Homens. O autor desconfiou que talvez fosse uma crítica.',
   'Ratos e Homens', 'Literary Hub',
   'https://lithub.com/fun-fact-john-steinbecks-dog-ate-the-first-draft-of-of-mice-and-men'),
  ('Com o prazo apertado, Victor Hugo trancou as roupas no armário para não sair de casa e terminar O Corcunda de Notre-Dame.',
   'O Corcunda de Notre-Dame', 'Mental Floss',
   'https://www.mentalfloss.com/literature/books/hunchback-of-notre-dame-victor-hugo-book-facts'),
  ('Na escola, Roald Dahl recebia caixas de chocolate da Cadbury para provar. Anos depois, escreveu A Fantástica Fábrica de Chocolate.',
   'A Fantástica Fábrica de Chocolate', 'Mental Floss',
   'https://www.mentalfloss.com/literature/books/12-gloriumptious-facts-about-charlie-and-chocolate-factory'),
  ('Em 1975, Clarice Lispector foi a um congresso de bruxaria em Bogotá. Levou o conto O ovo e a galinha.',
   'A Hora da Estrela', 'Instituto Moreira Salles',
   'https://site.claricelispector.ims.com.br/en/?p=13579'),
  ('Charles Dickens tinha um corvo falante e mal-humorado, apontado como inspiração para O Corvo, de Poe. A ave está empalhada numa biblioteca da Filadélfia.',
   null, 'Atlas Obscura',
   'https://www.atlasobscura.com/articles/curious-fact-of-the-week-grip-the-raven'),
  ('Hans Christian Andersen foi passar duas semanas na casa de Dickens e ficou cinco. Quando saiu, Dickens deixou um bilhete no espelho: para a família, tinham parecido séculos.',
   null, 'Mental Floss',
   'https://www.mentalfloss.com/literature/authors/hans-christian-andersen-facts'),
  ('A rainha do mistério sumiu por 11 dias em 1926. Foi achada num hotel, registrada com o sobrenome da amante do marido.',
   null, 'The National Archives',
   'https://blog.nationalarchives.gov.uk/20speople-investigating-the-strange-disappearance-of-mrs-agatha-christie/'),
  ('Em 1937, 808 exemplares de Capitães da Areia foram queimados em praça pública, em Salvador.',
   'Capitães da Areia', 'A Tarde',
   'https://atarde.com.br/colunistas/atardememoria/em-1937-capitaes-da-areia-ardeu-na-fogueira-e-renasceu-como-classico-1396474'),
  ('A primeira edição de Frankenstein, de 1818, saiu sem o nome de Mary Shelley.',
   'Frankenstein', 'National Library of Medicine',
   'https://www.nlm.nih.gov/exhibition/frankenstein/exhibition1.html')
on conflict (texto) do nothing;

-- das levas anteriores, saem as soltas ou sem graça (ficam guardadas, só não aparecem)
update public.curiosidades set ativo = false where texto in (
  'Augusto dos Anjos, paraibano, publicou um único livro em vida: Eu, de 1912.',
  'Ariano Suassuna nasceu em João Pessoa, em 1927, e escreveu o Auto da Compadecida em 1955.',
  'Maria Firmina dos Reis publicou Úrsula em 1859, assinando como “Uma maranhense”. É considerado o primeiro romance abolicionista do Brasil.',
  'A primeira edição de Quarto de Despejo, de 1960, tinha 10 mil exemplares e esgotou rapidamente.',
  'Em 1977, Rachel de Queiroz se tornou a primeira mulher eleita para a Academia Brasileira de Letras.',
  'Machado de Assis foi o primeiro presidente da Academia Brasileira de Letras, em 1897.',
  'Clarice Lispector nasceu na Ucrânia, em 1920, e chegou ao Brasil ainda bebê.',
  'O Dia Nacional do Livro, 29 de outubro, lembra a fundação da Biblioteca Nacional, em 1810.',
  'O Dia Mundial do Livro é 23 de abril, data ligada à morte de Cervantes, Shakespeare e Inca Garcilaso de la Vega, em 1616.',
  'Razão e Sensibilidade, de 1811, foi publicado sem o nome de Jane Austen: a capa dizia apenas “By a Lady”.',
  'O Hobbit foi publicado pela primeira vez em 21 de setembro de 1937.',
  'Em 1926, Agatha Christie desapareceu por 11 dias e foi encontrada em um hotel em Harrogate, na Inglaterra.',
  'Lord Byron foi estudar em Cambridge e não podia ter cachorro. Levou um urso: não havia regra contra ursos.',
  'Aos 5 anos, Flannery O’Connor virou notícia de cinema por causa da sua galinha que andava de costas.',
  'Dr. Seuss escreveu Green Eggs and Ham com só 50 palavras para ganhar uma aposta de 50 dólares. Disse que o editor nunca pagou.',
  'Um dos primeiros acidentes de carro do Brasil é de um poeta: Olavo Bilac pegou o carro de José do Patrocínio e acertou uma árvore.',
  'A estátua de Drummond em Copacabana não tem sossego: os óculos já foram furtados mais de dez vezes.',
  'Hemingway ganhou de um capitão um gato com seis dedos. Hoje a casa-museu dele tem cerca de 60 gatos assim, alguns descendentes do primeiro.',
  'Georges Perec escreveu um romance policial de cerca de 300 páginas sem usar a letra e, a mais comum do francês.',
  'Jack Kerouac datilografou a primeira versão de On the Road em três semanas, num rolo de papel de 36 metros.'
);
update public.curiosidades set ativo = true where texto in (
  'Harry Potter foi recusado por 12 editoras. Só saiu porque a filha de 8 anos do dono da Bloomsbury leu o primeiro capítulo e pediu o resto.',
  'Tolkien estava corrigindo provas quando achou uma folha em branco e escreveu nela a primeira frase de O Hobbit.',
  'Frankenstein nasceu de um desafio: numa temporada de chuva, Byron propôs que cada um escrevesse uma história de fantasma. Mary Shelley tinha 18 anos.',
  'Orgulho e Preconceito se chamava Primeiras Impressões. O primeiro editor recusou o manuscrito sem nem ler.',
  'Com um prazo apertado para entregar O Jogador, Dostoiévski ditou o livro a uma estenógrafa. Entregou a tempo e se casou com ela.',
  'O autor de O Pequeno Príncipe era piloto e já tinha sofrido uma queda de avião no deserto do Saara, como o narrador do livro.',
  'A primeira editora de O Alquimista imprimiu só 900 exemplares e desistiu do livro.',
  'A ideia de Jogos Vorazes veio de uma noite trocando de canal, entre um reality show e imagens de guerra.',
  'Crepúsculo começou com um sonho: uma moça e um vampiro conversando numa clareira.',
  '1984 quase se chamou O Último Homem da Europa.',
  'Percy Jackson começou como história de ninar para o filho do autor, que tem TDAH e dislexia, como o herói.',
  'O criador de Sherlock Holmes acreditou em fotos de fadas feitas por duas meninas. Eram recortes de papel.',
  'O cachorro de Steinbeck comeu metade do primeiro manuscrito de Ratos e Homens. O autor desconfiou que talvez fosse uma crítica.',
  'Com o prazo apertado, Victor Hugo trancou as roupas no armário para não sair de casa e terminar O Corcunda de Notre-Dame.',
  'Na escola, Roald Dahl recebia caixas de chocolate da Cadbury para provar. Anos depois, escreveu A Fantástica Fábrica de Chocolate.',
  'Em 1975, Clarice Lispector foi a um congresso de bruxaria em Bogotá. Levou o conto O ovo e a galinha.',
  'Charles Dickens tinha um corvo falante e mal-humorado, apontado como inspiração para O Corvo, de Poe. A ave está empalhada numa biblioteca da Filadélfia.',
  'Hans Christian Andersen foi passar duas semanas na casa de Dickens e ficou cinco. Quando saiu, Dickens deixou um bilhete no espelho: para a família, tinham parecido séculos.',
  'A rainha do mistério sumiu por 11 dias em 1926. Foi achada num hotel, registrada com o sobrenome da amante do marido.',
  'Em 1937, 808 exemplares de Capitães da Areia foram queimados em praça pública, em Salvador.',
  'A primeira edição de Frankenstein, de 1818, saiu sem o nome de Mary Shelley.'
);
