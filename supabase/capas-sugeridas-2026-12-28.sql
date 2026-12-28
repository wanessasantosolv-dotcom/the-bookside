-- the bookside · capas sugeridas pela comunidade, com aprovação (28/12/2026)
-- Só cria coisas novas; não altera nem apaga dado nenhum. Pode rodar mais de uma vez.
begin;

create table if not exists public.capas_sugeridas (
  id uuid primary key default gen_random_uuid(),
  chave text not null,
  titulo text not null check (char_length(titulo) between 1 and 300),
  autor text not null default '' check (char_length(autor) <= 200),
  url text not null check (url like 'https://%/storage/v1/object/public/imagens/%' and char_length(url) <= 1000),
  enviado_por uuid default auth.uid() references auth.users (id) on delete set null,
  estado text not null default 'pendente' check (estado in ('pendente', 'aprovada', 'recusada')),
  criado_em timestamptz not null default now(),
  decidido_em timestamptz,
  unique (chave, url)
);

-- quem aprova: ninguém lê nem escreve esta tabela pelo app
create table if not exists public.capas_admins (
  usuario_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.capas_admins enable row level security;
revoke all on public.capas_admins from anon, authenticated;

create or replace function public.eh_admin_capas() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from capas_admins where usuario_id = auth.uid())
$$;
revoke all on function public.eh_admin_capas() from public, anon;
grant execute on function public.eh_admin_capas() to authenticated;

-- no máximo 30 sugestões esperando por pessoa
create or replace function public.capas_pendentes_minhas() returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from capas_sugeridas where enviado_por = auth.uid() and estado = 'pendente'
$$;
revoke all on function public.capas_pendentes_minhas() from public, anon;
grant execute on function public.capas_pendentes_minhas() to authenticated;

alter table public.capas_sugeridas enable row level security;
revoke all on public.capas_sugeridas from anon, authenticated;
grant select, insert, update on public.capas_sugeridas to authenticated;

-- cada pessoa vê só as próprias sugestões; a administração vê todas
drop policy if exists "ver as minhas, ou tudo (admin)" on public.capas_sugeridas;
create policy "ver as minhas, ou tudo (admin)" on public.capas_sugeridas for select to authenticated
  using (enviado_por = auth.uid() or public.eh_admin_capas());
drop policy if exists "sugerir" on public.capas_sugeridas;
create policy "sugerir" on public.capas_sugeridas for insert to authenticated
  with check (enviado_por = auth.uid() and estado = 'pendente' and public.capas_pendentes_minhas() < 30
    and url like '%/storage/v1/object/public/imagens/' || auth.uid()::text || '/%');
drop policy if exists "só admin decide" on public.capas_sugeridas;
create policy "só admin decide" on public.capas_sugeridas for update to authenticated
  using (public.eh_admin_capas()) with check (public.eh_admin_capas());

-- o que todo mundo recebe das aprovadas: só o livro e a imagem, nunca quem sugeriu
create or replace function public.capas_aprovadas() returns table (chave text, url text)
language sql stable security definer set search_path = public as $$
  select chave, url from capas_sugeridas where estado = 'aprovada' order by decidido_em limit 2000
$$;
revoke all on function public.capas_aprovadas() from public, anon;
grant execute on function public.capas_aprovadas() to authenticated;

notify pgrst, 'reload schema';
commit;
