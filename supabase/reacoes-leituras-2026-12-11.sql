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

-- os emojis nas publicações (caso ainda não tenha rodado)
alter table public.curtidas add column if not exists emoji text not null default '♥';
alter table public.curtidas drop constraint if exists curtidas_emoji_valido;
alter table public.curtidas add constraint curtidas_emoji_valido check (char_length(emoji) between 1 and 8);

notify pgrst, 'reload schema';
