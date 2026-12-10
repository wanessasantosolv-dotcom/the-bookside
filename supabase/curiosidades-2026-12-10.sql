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
  ('Lord Byron foi estudar em Cambridge e não podia ter cachorro. Levou um urso: não havia regra contra ursos.',
   null, 'Universidade de Cambridge',
   'https://cam.ac.uk/node/151832'),
  ('Charles Dickens tinha um corvo falante e mal-humorado, apontado como inspiração para O Corvo, de Poe. A ave está empalhada numa biblioteca da Filadélfia.',
   null, 'Atlas Obscura',
   'https://www.atlasobscura.com/articles/curious-fact-of-the-week-grip-the-raven'),
  ('Hans Christian Andersen foi passar duas semanas na casa de Dickens e ficou cinco. Quando saiu, Dickens deixou um bilhete no espelho: para a família, tinham parecido séculos.',
   null, 'Mental Floss',
   'https://www.mentalfloss.com/literature/authors/hans-christian-andersen-facts'),
  ('O cachorro de Steinbeck comeu metade do primeiro manuscrito de Ratos e Homens. O autor desconfiou que talvez fosse uma crítica.',
   'Ratos e Homens', 'Literary Hub',
   'https://lithub.com/fun-fact-john-steinbecks-dog-ate-the-first-draft-of-of-mice-and-men'),
  ('Aos 5 anos, Flannery O’Connor virou notícia de cinema por causa da sua galinha que andava de costas.',
   null, 'PBS',
   'https://pbswisconsin.org/watch/uncommon-grace-the-life-of-flannery-oconnor/uncommon-grace-the-life-of-flannery-oconnor-yv87qa/'),
  ('Dr. Seuss escreveu Green Eggs and Ham com só 50 palavras para ganhar uma aposta de 50 dólares. Disse que o editor nunca pagou.',
   null, 'Everything Zoomer',
   'https://www.everythingzoomer.com/arts-entertainment/2020/08/12/green-eggs-and-ham-turns-60-5-fascinating-facts-about-the-beloved-dr-seuss-book/'),
  ('Com o prazo apertado, Victor Hugo trancou as roupas no armário para não sair de casa e terminar O Corcunda de Notre-Dame.',
   'O Corcunda de Notre-Dame', 'Mental Floss',
   'https://www.mentalfloss.com/literature/books/hunchback-of-notre-dame-victor-hugo-book-facts'),
  ('Um dos primeiros acidentes de carro do Brasil é de um poeta: Olavo Bilac pegou o carro de José do Patrocínio e acertou uma árvore.',
   null, 'Revista Pesquisa FAPESP',
   'https://revistapesquisa.fapesp.br/f%C3%A9-na-modernidade-e-p%C3%A9-na-t%C3%A1bua/'),
  ('Em 1975, Clarice Lispector foi a um congresso de bruxaria em Bogotá. Levou o conto O ovo e a galinha.',
   'A Hora da Estrela', 'Instituto Moreira Salles',
   'https://site.claricelispector.ims.com.br/en/?p=13579'),
  ('A estátua de Drummond em Copacabana não tem sossego: os óculos já foram furtados mais de dez vezes.',
   null, 'Agência Brasil',
   'https://agenciabrasil.ebc.com.br/geral/noticia/2022-10/apos-furto-estatua-de-carlos-drummond-tem-oculos-recolocados'),
  ('Hemingway ganhou de um capitão um gato com seis dedos. Hoje a casa-museu dele tem cerca de 60 gatos assim, alguns descendentes do primeiro.',
   null, 'Hemingway Home',
   'https://www.hemingwayhome.com/our-cats?rq=cats'),
  ('O criador de Sherlock Holmes acreditou em fotos de fadas feitas por duas meninas. Eram recortes de papel.',
   null, 'Public Domain Review',
   'https://publicdomainreview.org/essay/sir-arthur-and-the-fairies/'),
  ('Na escola, Roald Dahl recebia caixas de chocolate da Cadbury para provar. Anos depois, escreveu A Fantástica Fábrica de Chocolate.',
   'A Fantástica Fábrica de Chocolate', 'Mental Floss',
   'https://www.mentalfloss.com/literature/books/12-gloriumptious-facts-about-charlie-and-chocolate-factory'),
  ('Georges Perec escreveu um romance policial de cerca de 300 páginas sem usar a letra e, a mais comum do francês.',
   'O Sumiço', 'Britannica',
   'https://www.britannica.com/topic/A-Void'),
  ('Jack Kerouac datilografou a primeira versão de On the Road em três semanas, num rolo de papel de 36 metros.',
   'On the Road', 'Penguin Random House',
   'https://www.penguinrandomhouse.com/books/532510/on-the-road-the-original-scroll-by-jack-kerouac/9781101201572'),
  ('A rainha do mistério sumiu por 11 dias em 1926. Foi achada num hotel, registrada com o sobrenome da amante do marido.',
   null, 'The National Archives',
   'https://blog.nationalarchives.gov.uk/20speople-investigating-the-strange-disappearance-of-mrs-agatha-christie/'),
  ('Em 1937, 808 exemplares de Capitães da Areia foram queimados em praça pública, em Salvador.',
   'Capitães da Areia', 'A Tarde',
   'https://atarde.com.br/colunistas/atardememoria/em-1937-capitaes-da-areia-ardeu-na-fogueira-e-renasceu-como-classico-1396474')
on conflict (texto) do nothing;

-- a primeira leva era muito "enciclopédia": fica guardada, só deixa de aparecer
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
  'A primeira edição de Frankenstein, de 1818, saiu sem o nome de Mary Shelley.',
  'Razão e Sensibilidade, de 1811, foi publicado sem o nome de Jane Austen: a capa dizia apenas “By a Lady”.',
  'O Hobbit foi publicado pela primeira vez em 21 de setembro de 1937.',
  'Em 1926, Agatha Christie desapareceu por 11 dias e foi encontrada em um hotel em Harrogate, na Inglaterra.'
);
