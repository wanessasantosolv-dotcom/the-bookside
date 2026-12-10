-- Opcional: guarda o dia de cada voto, para o ranking contar o voto na semana certa.
-- Sem isto, o voto conta na semana em que o livro foi sugerido. Os votos antigos ficam sem data.
alter table public.votos add column if not exists criado_em timestamptz;
alter table public.votos alter column criado_em set default now();
