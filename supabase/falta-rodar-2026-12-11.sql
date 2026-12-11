-- the bookside · o que pode estar faltando no banco (11/12/2026)
-- Cole tudo no SQL Editor do Supabase e rode uma vez.
-- Cria o que não existe (tabelas, colunas, funções e permissões). Não apaga nada
-- e não mexe nos dados das pessoas. Só a parte 9 mostra/esconde curiosidades.
-- Pode rodar mais de uma vez.

-- ═════ 1. reações: coluna do emoji e liberar todos os emojis ═════
alter table public.curtidas add column if not exists emoji text not null default '♥';
alter table public.curtidas drop constraint if exists curtidas_emoji_valido;
alter table public.curtidas add constraint curtidas_emoji_valido check (char_length(emoji) between 1 and 8);

-- ═════ 2. reagir à leitura de um amigo ═════
-- Reagir à leitura de um amigo, mesmo sem publicação sobre o livro.
-- Cole no SQL Editor do Supabase e rode. Pode rodar mais de uma vez.
create table if not exists public.reacoes_leituras (
  dono uuid not null references auth.users (id) on delete cascade,
  livro text not null,
  titulo text not null default '',
  autor uuid not null references auth.users (id) on delete cascade,
  emoji text not null default '♥' check (char_length(emoji) between 1 and 8),
  criado_em timestamptz not null default now(),
  primary key (dono, livro, autor)
);
alter table public.reacoes_leituras enable row level security;
grant select, insert, delete on public.reacoes_leituras to authenticated;

-- só quem reagiu e quem recebeu veem a reação
drop policy if exists "ver" on public.reacoes_leituras;
create policy "ver" on public.reacoes_leituras for select to authenticated
  using (autor = (select auth.uid()) or dono = (select auth.uid()));
drop policy if exists "reagir" on public.reacoes_leituras;
create policy "reagir" on public.reacoes_leituras for insert to authenticated
  with check (autor = (select auth.uid()) and dono <> (select auth.uid()));
drop policy if exists "tirar" on public.reacoes_leituras;
create policy "tirar" on public.reacoes_leituras for delete to authenticated
  using (autor = (select auth.uid()));

-- ═════ 3. enquetes do feed (novo) ═════
create table if not exists public.enquete_votos (
  atividade_id uuid not null references public.atividades (id) on delete cascade,
  autor uuid not null references auth.users (id) on delete cascade,
  opcao smallint not null check (opcao between 0 and 3),
  criado_em timestamptz not null default now(),
  primary key (atividade_id, autor)
);
alter table public.enquete_votos enable row level security;
grant select, insert, update, delete on public.enquete_votos to authenticated;

-- vê e vota quem enxerga a publicação; cada pessoa tem um voto e só mexe no seu
drop policy if exists "ver votos" on public.enquete_votos;
create policy "ver votos" on public.enquete_votos for select to authenticated
  using (exists (select 1 from public.atividades a where a.id = atividade_id));
drop policy if exists "votar" on public.enquete_votos;
create policy "votar" on public.enquete_votos for insert to authenticated
  with check (autor = (select auth.uid()) and exists (select 1 from public.atividades a where a.id = atividade_id));
drop policy if exists "trocar voto" on public.enquete_votos;
create policy "trocar voto" on public.enquete_votos for update to authenticated
  using (autor = (select auth.uid())) with check (autor = (select auth.uid()));
drop policy if exists "tirar voto" on public.enquete_votos;
create policy "tirar voto" on public.enquete_votos for delete to authenticated
  using (autor = (select auth.uid()));

-- ═════ 4. presença nos encontros e tipo de ficha do clube ═════
-- Confirmação de presença nos encontros do clube (vou / talvez / não vou).
-- Só adiciona; não mexe em nada que já existe. Pode rodar mais de uma vez.

create table if not exists public.presencas (
  encontro_id uuid not null references public.encontros (id) on delete cascade,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  resposta text not null check (resposta in ('vou', 'talvez', 'nao')),
  atualizado_em timestamptz not null default now(),
  primary key (encontro_id, usuario_id)
);

alter table public.presencas enable row level security;

-- quem é do clube vê as respostas de todo mundo
drop policy if exists "membros veem presencas" on public.presencas;
create policy "membros veem presencas" on public.presencas for select to authenticated
  using (exists (select 1 from public.encontros e where e.id = encontro_id and public.e_membro(e.clube_id)));

-- cada pessoa responde por si, só em encontros do próprio clube
drop policy if exists "responder presenca" on public.presencas;
create policy "responder presenca" on public.presencas for insert to authenticated
  with check (usuario_id = auth.uid() and exists (select 1 from public.encontros e where e.id = encontro_id and public.e_membro(e.clube_id)));

drop policy if exists "mudar presenca" on public.presencas;
create policy "mudar presenca" on public.presencas for update to authenticated
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());

drop policy if exists "apagar presenca" on public.presencas;
create policy "apagar presenca" on public.presencas for delete to authenticated
  using (usuario_id = auth.uid());

-- Qual ficha o clube pede no fim da leitura: 'rapida' (nota e frase) ou 'completa'.
alter table public.clubes add column if not exists ficha text check (ficha in ('rapida', 'completa'));

-- ═════ 5. perguntas próprias do clube ═════
-- Ficha personalizada do clube: até 3 perguntas próprias e as respostas de cada ficha.
-- Só adiciona colunas; não mexe em nada que já existe. Pode rodar mais de uma vez.
alter table public.clubes add column if not exists perguntas jsonb;
alter table public.fichas add column if not exists respostas jsonb;

-- ═════ 6. data dos votos do clube (ranking) ═════
-- Opcional: guarda o dia de cada voto, para o ranking contar o voto na semana certa.
-- Sem isto, o voto conta na semana em que o livro foi sugerido. Os votos antigos ficam sem data.
alter table public.votos add column if not exists criado_em timestamptz;
alter table public.votos alter column criado_em set default now();

-- ═════ 7. nas entrelinhas: contagem das cartas ═════
-- nas entrelinhas: quantas pessoas mostram cada carta no perfil.
-- Só a contagem sai daqui (ninguém é identificado). Sem este arquivo rodado,
-- a parte "entre os leitores" do resultado simplesmente não aparece.
create or replace function public.cartas_no_bookside()
returns table (carta text, quantas bigint)
language sql stable security definer set search_path = public as $$
  select dados -> 'cartaLiteraria' ->> 'carta', count(*)
  from public.perfis
  where dados -> 'cartaLiteraria' ->> 'carta' is not null
  group by 1
$$;
revoke all on function public.cartas_no_bookside() from public, anon;
grant execute on function public.cartas_no_bookside() to authenticated;

-- ═════ 8. gastar menos dados ═════
-- the bookside · gastar menos dados (dezembro/2026)
-- Devolve só os livros e os campos que a tela pede, em vez da estante inteira de cada pessoa.
-- Lê da view perfis_publicos: nada além do que já é público. Pode rodar mais de uma vez.
create or replace function public.livros_de(
  p_ids uuid[],
  p_campos text[] default null,   -- campos do livro (vazio: todos)
  p_status text[] default null,   -- lendo, lido, quero...
  p_livros text[] default null,   -- ids de livro
  p_chaves text[] default null    -- ou títulos sem acento, em minúsculas
) returns table (id uuid, livros jsonb)
language sql stable security invoker set search_path = public
as $$
  select p.id, coalesce((
    select jsonb_agg(
      case when p_campos is null then l else (
        select coalesce(jsonb_object_agg(c.campo, l -> c.campo), '{}'::jsonb)
        from unnest(p_campos) as c(campo) where l ? c.campo
      ) end order by x.pos)
    from jsonb_array_elements(p.dados -> 'livros') with ordinality as x(l, pos)
    where (p_status is null or l ->> 'status' = any (p_status))
      and ((p_livros is null and p_chaves is null)
        or l ->> 'id' = any (coalesce(p_livros, '{}'))
        or trim(regexp_replace(lower(regexp_replace(normalize(coalesce(l ->> 'titulo', ''), NFD), '[\u0300-\u036f]', '', 'g')), '[^a-z0-9]+', ' ', 'g')) = any (coalesce(p_chaves, '{}')))
  ), '[]'::jsonb)
  from public.perfis_publicos p
  where p.id = any (p_ids[1:200]);
$$;
revoke all on function public.livros_de(uuid[], text[], text[], text[], text[]) from public, anon;
grant execute on function public.livros_de(uuid[], text[], text[], text[], text[]) to authenticated;

-- ═════ 9. curiosidades do início ═════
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
  ('A primeira editora de O Alquimista imprimiu só 900 exemplares e desistiu do livro.',
   'O Alquimista', 'Britannica',
   'https://www.britannica.com/topic/The-Alchemist-novel-by-Coelho'),
  ('A ideia de Jogos Vorazes veio de uma noite trocando de canal, entre um reality show e imagens de guerra.',
   'Jogos Vorazes', 'NPR',
   'https://www.npr.org/transcripts/112119277'),
  ('Tolkien estava corrigindo provas quando achou uma folha em branco e escreveu nela a primeira frase de O Hobbit.',
   'O Hobbit', 'Britannica',
   'https://www.britannica.com/topic/The-Hobbit'),
  ('Em 1975, Clarice Lispector foi a um congresso de bruxaria em Bogotá. Levou o conto O ovo e a galinha.',
   'A Hora da Estrela', 'Instituto Moreira Salles',
   'https://site.claricelispector.ims.com.br/en/?p=13579'),
  ('Frankenstein nasceu de um desafio: numa temporada de chuva, Byron propôs que cada um escrevesse uma história de fantasma. Mary Shelley tinha 18 anos.',
   'Frankenstein', 'Mental Floss',
   'https://www.mentalfloss.com/literature/books/10-monstrous-facts-about-frankenstein'),
  ('Orgulho e Preconceito se chamava Primeiras Impressões. O primeiro editor recusou o manuscrito sem nem ler.',
   'Orgulho e Preconceito', 'Wake Forest University',
   'https://zsr.wfu.edu/2013/pride-and-prejudice-by-jane-austen-1813/'),
  ('Antes de virar febre e filme, Verity foi publicado por conta própria por Colleen Hoover.',
   'Verity', 'Variety',
   'https://au.variety.com/2025/film/news/verity-colleen-hoover-release-date-anne-hathaway-21162/'),
  ('Em 1937, 808 exemplares de Capitães da Areia foram queimados em praça pública, em Salvador.',
   'Capitães da Areia', 'A Tarde',
   'https://atarde.com.br/colunistas/atardememoria/em-1937-capitaes-da-areia-ardeu-na-fogueira-e-renasceu-como-classico-1396474'),
  ('Com um prazo apertado para entregar O Jogador, Dostoiévski ditou o livro a uma estenógrafa. Entregou a tempo e se casou com ela.',
   'Crime e Castigo', 'The New York Review of Books',
   'https://www.nybooks.com/articles/1975/10/30/the-dostoevskys/'),
  ('Mário de Andrade escreveu a primeira versão de Macunaíma em só seis dias, durante as férias em Araraquara.',
   'Macunaíma', 'Sesc São Paulo',
   'https://portal.sescsp.org.br/online/artigo/compartilhar/3448_BRASIL+DESVENDADO'),
  ('O autor de O Pequeno Príncipe era piloto e já tinha sofrido uma queda de avião no deserto do Saara, como o narrador do livro.',
   'O Pequeno Príncipe', 'National WWII Museum',
   'https://www.nationalww2museum.org/war/articles/the-little-prince-antoine-de-saint-exupery'),
  ('A autora de A Empregada é médica e usava pseudônimo. Em 2026, revelou o nome verdadeiro: Sara Cohen.',
   'A Empregada', 'The Hollywood Reporter',
   'https://www.hollywoodreporter.com/lifestyle/arts/the-housemaid-author-real-identity-freida-mcfadden-1236560075/'),
  ('Crepúsculo começou com um sonho: uma moça e um vampiro conversando numa clareira.',
   'Crepúsculo', 'Time',
   'https://content.time.com/time/magazine/article/0,9171,1938712,00.html'),
  ('A cachorra Baleia veio primeiro: Graciliano Ramos escreveu um conto sobre ela e só depois montou Vidas Secas em volta.',
   'Vidas Secas', 'Revista Pesquisa FAPESP',
   'https://revistapesquisa.fapesp.br/2019/08/07/intimidade-sertaneja/'),
  ('1984 quase se chamou O Último Homem da Europa.',
   '1984', 'History Today',
   'https://www.historytoday.com/node/57086'),
  ('O Meu Pé de Laranja Lima foi escrito em apenas doze dias.',
   'O Meu Pé de Laranja Lima', 'Revista Travessias, Unioeste',
   'https://e-revista.unioeste.br/index.php/travessias/article/download/11923/9292/48991'),
  ('Theo of Golden é o primeiro romance de um ex-advogado de quase 70 anos, que o publicou por conta própria. O boca a boca fez o resto.',
   'Theo of Golden', 'Inkl',
   'https://www.inkl.com/news/meet-the-70-year-old-debut-novelist-who-turned-a-self-published-book-into-a-global-bestseller'),
  ('Percy Jackson começou como história de ninar para o filho do autor, que tem TDAH e dislexia, como o herói.',
   'Percy Jackson', 'GreatSchools',
   'https://www.greatschools.org/gk/articles/rick-riordan-essay/'),
  ('O criador de Sherlock Holmes acreditou em fotos de fadas feitas por duas meninas. Eram recortes de papel.',
   null, 'Public Domain Review',
   'https://publicdomainreview.org/essay/sir-arthur-and-the-fairies/'),
  ('O nome Iracema é um anagrama de América.',
   'Iracema', 'InfoEscola',
   'https://www.infoescola.com/livros/iracema/'),
  ('O cachorro de Steinbeck comeu metade do primeiro manuscrito de Ratos e Homens. O autor desconfiou que talvez fosse uma crítica.',
   'Ratos e Homens', 'Literary Hub',
   'https://lithub.com/fun-fact-john-steinbecks-dog-ate-the-first-draft-of-of-mice-and-men'),
  ('Dungeon Crawler Carl começou com capítulos de graça na internet, e os leitores votavam em detalhes da história.',
   'Dungeon Crawler Carl', 'Entrepreneur',
   'https://www.entrepreneur.com/business-news/he-used-to-sell-cat-prints-on-etsy-now-his-dungeon-crawler-carl-book-series-has-sold-20-million-copies-its-insane'),
  ('Com o prazo apertado, Victor Hugo trancou as roupas no armário para não sair de casa e terminar O Corcunda de Notre-Dame.',
   'O Corcunda de Notre-Dame', 'Mental Floss',
   'https://www.mentalfloss.com/literature/books/hunchback-of-notre-dame-victor-hugo-book-facts'),
  ('Carolina Maria de Jesus era catadora e escrevia seu diário em cadernos achados no lixo. Dali saiu Quarto de Despejo.',
   'Quarto de Despejo', 'Toda Matéria',
   'https://www.todamateria.com.br/carolina-maria-de-jesus/'),
  ('Na escola, Roald Dahl recebia caixas de chocolate da Cadbury para provar. Anos depois, escreveu A Fantástica Fábrica de Chocolate.',
   'A Fantástica Fábrica de Chocolate', 'Mental Floss',
   'https://www.mentalfloss.com/literature/books/12-gloriumptious-facts-about-charlie-and-chocolate-factory'),
  ('Em 1952, Guimarães Rosa seguiu uma boiada pelo sertão com uma caderneta pendurada no pescoço. Anos depois veio Grande Sertão: Veredas.',
   'Grande Sertão: Veredas', 'Diário do Turismo',
   'https://diariodoturismo.com.br/a-viagem-e-o-viajar-na-obra-de-guimaraes-rosa/'),
  ('O autor de Devoradores de Estrelas começou colocando Perdido em Marte de graça no próprio site. Depois vendeu por 99 centavos de dólar.',
   'Devoradores de Estrelas', 'Popular Mechanics',
   'https://www.aol.com/articles/project-hail-mary-author-andy-120000151.html'),
  ('Charles Dickens tinha um corvo falante e mal-humorado, apontado como inspiração para O Corvo, de Poe. A ave está empalhada numa biblioteca da Filadélfia.',
   null, 'Atlas Obscura',
   'https://www.atlasobscura.com/articles/curious-fact-of-the-week-grip-the-raven'),
  ('Hans Christian Andersen foi passar duas semanas na casa de Dickens e ficou cinco. Quando saiu, Dickens deixou um bilhete no espelho: para a família, tinham parecido séculos.',
   null, 'Mental Floss',
   'https://www.mentalfloss.com/literature/authors/hans-christian-andersen-facts'),
  ('Ariano Suassuna, do Auto da Compadecida, nasceu em João Pessoa, em 1927.',
   'Auto da Compadecida', 'Portal Latinoamericano, USP',
   'https://sites.usp.br/portalatinoamericano/espanol-suassuna-ariano'),
  ('A rainha do mistério sumiu por 11 dias em 1926. Foi achada num hotel, registrada com o sobrenome da amante do marido.',
   null, 'The National Archives',
   'https://blog.nationalarchives.gov.uk/20speople-investigating-the-strange-disappearance-of-mrs-agatha-christie/'),
  ('A heroína de Quarta Asa tem uma condição inspirada na síndrome de Ehlers-Danlos, a mesma da autora, Rebecca Yarros.',
   'Quarta Asa', 'Wikipedia',
   'https://en.wikipedia.org/wiki/Fourth_Wing'),
  ('Socorro Acioli foi a única brasileira escolhida por Gabriel García Márquez para uma oficina em Cuba. De lá saiu A Cabeça do Santo.',
   'A Cabeça do Santo', 'O Povo',
   'https://www.opovo.com.br/vidaearte/2026/08/06/quem-e-socorro-acioli-conheca-a-cearense-que-conquistou-a-flip.html'),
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
  'A primeira editora de O Alquimista imprimiu só 900 exemplares e desistiu do livro.',
  'A ideia de Jogos Vorazes veio de uma noite trocando de canal, entre um reality show e imagens de guerra.',
  'Tolkien estava corrigindo provas quando achou uma folha em branco e escreveu nela a primeira frase de O Hobbit.',
  'Em 1975, Clarice Lispector foi a um congresso de bruxaria em Bogotá. Levou o conto O ovo e a galinha.',
  'Frankenstein nasceu de um desafio: numa temporada de chuva, Byron propôs que cada um escrevesse uma história de fantasma. Mary Shelley tinha 18 anos.',
  'Orgulho e Preconceito se chamava Primeiras Impressões. O primeiro editor recusou o manuscrito sem nem ler.',
  'Antes de virar febre e filme, Verity foi publicado por conta própria por Colleen Hoover.',
  'Em 1937, 808 exemplares de Capitães da Areia foram queimados em praça pública, em Salvador.',
  'Com um prazo apertado para entregar O Jogador, Dostoiévski ditou o livro a uma estenógrafa. Entregou a tempo e se casou com ela.',
  'Mário de Andrade escreveu a primeira versão de Macunaíma em só seis dias, durante as férias em Araraquara.',
  'O autor de O Pequeno Príncipe era piloto e já tinha sofrido uma queda de avião no deserto do Saara, como o narrador do livro.',
  'A autora de A Empregada é médica e usava pseudônimo. Em 2026, revelou o nome verdadeiro: Sara Cohen.',
  'Crepúsculo começou com um sonho: uma moça e um vampiro conversando numa clareira.',
  'A cachorra Baleia veio primeiro: Graciliano Ramos escreveu um conto sobre ela e só depois montou Vidas Secas em volta.',
  '1984 quase se chamou O Último Homem da Europa.',
  'O Meu Pé de Laranja Lima foi escrito em apenas doze dias.',
  'Theo of Golden é o primeiro romance de um ex-advogado de quase 70 anos, que o publicou por conta própria. O boca a boca fez o resto.',
  'Percy Jackson começou como história de ninar para o filho do autor, que tem TDAH e dislexia, como o herói.',
  'O criador de Sherlock Holmes acreditou em fotos de fadas feitas por duas meninas. Eram recortes de papel.',
  'O nome Iracema é um anagrama de América.',
  'O cachorro de Steinbeck comeu metade do primeiro manuscrito de Ratos e Homens. O autor desconfiou que talvez fosse uma crítica.',
  'Dungeon Crawler Carl começou com capítulos de graça na internet, e os leitores votavam em detalhes da história.',
  'Com o prazo apertado, Victor Hugo trancou as roupas no armário para não sair de casa e terminar O Corcunda de Notre-Dame.',
  'Carolina Maria de Jesus era catadora e escrevia seu diário em cadernos achados no lixo. Dali saiu Quarto de Despejo.',
  'Na escola, Roald Dahl recebia caixas de chocolate da Cadbury para provar. Anos depois, escreveu A Fantástica Fábrica de Chocolate.',
  'Em 1952, Guimarães Rosa seguiu uma boiada pelo sertão com uma caderneta pendurada no pescoço. Anos depois veio Grande Sertão: Veredas.',
  'O autor de Devoradores de Estrelas começou colocando Perdido em Marte de graça no próprio site. Depois vendeu por 99 centavos de dólar.',
  'Charles Dickens tinha um corvo falante e mal-humorado, apontado como inspiração para O Corvo, de Poe. A ave está empalhada numa biblioteca da Filadélfia.',
  'Hans Christian Andersen foi passar duas semanas na casa de Dickens e ficou cinco. Quando saiu, Dickens deixou um bilhete no espelho: para a família, tinham parecido séculos.',
  'Ariano Suassuna, do Auto da Compadecida, nasceu em João Pessoa, em 1927.',
  'A rainha do mistério sumiu por 11 dias em 1926. Foi achada num hotel, registrada com o sobrenome da amante do marido.',
  'A heroína de Quarta Asa tem uma condição inspirada na síndrome de Ehlers-Danlos, a mesma da autora, Rebecca Yarros.',
  'Socorro Acioli foi a única brasileira escolhida por Gabriel García Márquez para uma oficina em Cuba. De lá saiu A Cabeça do Santo.',
  'A primeira edição de Frankenstein, de 1818, saiu sem o nome de Mary Shelley.'
);

notify pgrst, 'reload schema';
