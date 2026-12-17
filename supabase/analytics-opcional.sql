-- Preparação. NÃO executar automaticamente, nem antes da revisão em homologação.
begin;
create table public.limites_api_analytics (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  janela timestamptz not null,
  quantidade integer not null check (quantidade between 1 and 15)
);
alter table public.limites_api_analytics enable row level security;
revoke all on public.limites_api_analytics from public, anon, authenticated;

create function public.consumir_limite_analytics() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  agora timestamptz := now();
  consumido integer;
begin
  if uid is null then return false; end if;
  insert into public.limites_api_analytics as limite (usuario_id, janela, quantidade)
  values (uid, agora, 1)
  on conflict (usuario_id) do update
  set janela = case when limite.janela <= agora - interval '1 day' then agora else limite.janela end,
      quantidade = case when limite.janela <= agora - interval '1 day' then 1 else limite.quantidade + 1 end
  where limite.janela <= agora - interval '1 day' or limite.quantidade < 15
  returning quantidade into consumido;
  return consumido is not null;
end;
$$;
revoke all on function public.consumir_limite_analytics() from public, anon, authenticated;
grant execute on function public.consumir_limite_analytics() to authenticated;
commit;
