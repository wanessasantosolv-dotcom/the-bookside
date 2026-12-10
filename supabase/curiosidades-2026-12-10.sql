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
  ('Em 1937, 808 exemplares de Capitães da Areia foram queimados em praça pública, em Salvador.',
   'Capitães da Areia', 'A Tarde',
   'https://atarde.com.br/colunistas/atardememoria/em-1937-capitaes-da-areia-ardeu-na-fogueira-e-renasceu-como-classico-1396474'),
  ('Augusto dos Anjos, paraibano, publicou um único livro em vida: Eu, de 1912.',
   'Eu', 'Repositório da UFC',
   'https://repositorio.ufc.br/bitstream/riufc/47405/5/2019_tese_dlteodoseo.pdf'),
  ('Ariano Suassuna nasceu em João Pessoa, em 1927, e escreveu o Auto da Compadecida em 1955.',
   'Auto da Compadecida', 'Portal Latinoamericano, USP',
   'https://sites.usp.br/portalatinoamericano/espanol-suassuna-ariano'),
  ('Maria Firmina dos Reis publicou Úrsula em 1859, assinando como “Uma maranhense”. É considerado o primeiro romance abolicionista do Brasil.',
   'Úrsula', 'Biblioteca Central da UFRGS',
   'https://www.ufrgs.br/bibliotecacentral/maria-firmina-dos-reis-a-escritora-que-desafiou-o-brasil-escravocrata-com-sua-literatura-pioneira/'),
  ('A primeira edição de Quarto de Despejo, de 1960, tinha 10 mil exemplares e esgotou rapidamente.',
   'Quarto de Despejo', 'Wikipedia',
   'https://en.wikipedia.org/wiki/Carolina_Maria_de_Jesus'),
  ('Em 1977, Rachel de Queiroz se tornou a primeira mulher eleita para a Academia Brasileira de Letras.',
   null, 'O POVO',
   'https://mais.opovo.com.br/jornal/vidaearte/2017/08/ha-40-anos-rachel-de-queiroz-era-eleita-para-a-abl.html'),
  ('Machado de Assis foi o primeiro presidente da Academia Brasileira de Letras, em 1897.',
   null, 'Wikipedia',
   'https://en.wikipedia.org/wiki/Machado_de_Assis'),
  ('Clarice Lispector nasceu na Ucrânia, em 1920, e chegou ao Brasil ainda bebê.',
   'A Hora da Estrela', 'Biblioteca Clarice Lispector, Prefeitura de São Paulo',
   'https://prefeitura.sp.gov.br/web/cultura/w/bibliotecas/bibliotecas_bairro/bibliotecas_a_l/claricelispector/5154'),
  ('O Dia Nacional do Livro, 29 de outubro, lembra a fundação da Biblioteca Nacional, em 1810.',
   null, 'Viva',
   'https://viva.com.br/cultura-e-lazer/por-que-hoje-e-o-dia-nacional-do-livro-entenda-a-origem-da-data.html'),
  ('O Dia Mundial do Livro é 23 de abril, data ligada à morte de Cervantes, Shakespeare e Inca Garcilaso de la Vega, em 1616.',
   null, 'Governo da África do Sul',
   'https://www.gov.za/node/622448'),
  ('A primeira edição de Frankenstein, de 1818, saiu sem o nome de Mary Shelley.',
   'Frankenstein', 'National Library of Medicine',
   'https://www.nlm.nih.gov/exhibition/frankenstein/exhibition1.html'),
  ('Razão e Sensibilidade, de 1811, foi publicado sem o nome de Jane Austen: a capa dizia apenas “By a Lady”.',
   'Razão e Sensibilidade', 'British Library',
   'https://www.bl.uk/stories/blogs/posts/jane-austen-names-and-notability'),
  ('O Hobbit foi publicado pela primeira vez em 21 de setembro de 1937.',
   'O Hobbit', 'History Today',
   'https://www.historytoday.com/node/48953'),
  ('Em 1926, Agatha Christie desapareceu por 11 dias e foi encontrada em um hotel em Harrogate, na Inglaterra.',
   null, 'The National Archives',
   'https://blog.nationalarchives.gov.uk/20speople-investigating-the-strange-disappearance-of-mrs-agatha-christie/')
on conflict (texto) do nothing;
