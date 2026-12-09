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
