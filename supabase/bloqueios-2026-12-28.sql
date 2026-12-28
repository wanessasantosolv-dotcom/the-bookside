-- the bookside · bloquear pessoas (28/12/2026). Rode no SQL Editor do Supabase. Pode rodar mais de uma vez.
create table if not exists public.bloqueios (
  autor uuid not null references auth.users (id) on delete cascade default auth.uid(),
  bloqueado uuid not null references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (autor, bloqueado),
  check (autor <> bloqueado)
);
alter table public.bloqueios enable row level security;
drop policy if exists "ver meus bloqueios" on public.bloqueios;
create policy "ver meus bloqueios" on public.bloqueios for select to authenticated using (autor = auth.uid());
drop policy if exists "bloquear" on public.bloqueios;
create policy "bloquear" on public.bloqueios for insert to authenticated with check (autor = auth.uid());
drop policy if exists "desbloquear" on public.bloqueios;
create policy "desbloquear" on public.bloqueios for delete to authenticated using (autor = auth.uid());

-- bloquear também desfaz o "seguir" dos dois lados
create or replace function public.bloquear_pessoa(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_id is null or p_id = auth.uid() then return; end if;
  insert into bloqueios (autor, bloqueado) values (auth.uid(), p_id) on conflict do nothing;
  delete from seguidores where (seguidor = auth.uid() and seguido = p_id) or (seguidor = p_id and seguido = auth.uid());
end $$;
revoke all on function public.bloquear_pessoa(uuid) from public, anon;
grant execute on function public.bloquear_pessoa(uuid) to authenticated;

-- quem foi bloqueado não consegue voltar a seguir
drop policy if exists "sem seguir quem bloqueou" on public.seguidores;
create policy "sem seguir quem bloqueou" on public.seguidores as restrictive for insert to authenticated
  with check (not exists (select 1 from public.bloqueios b where b.autor = seguido and b.bloqueado = auth.uid()));
