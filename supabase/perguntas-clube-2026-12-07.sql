-- Ficha personalizada do clube: até 3 perguntas próprias e as respostas de cada ficha.
-- Só adiciona colunas; não mexe em nada que já existe. Pode rodar mais de uma vez.
alter table public.clubes add column if not exists perguntas jsonb;
alter table public.fichas add column if not exists respostas jsonb;
notify pgrst, 'reload schema';
