-- Excluir a própria conta. Rode uma vez no SQL Editor do Supabase.
-- Apaga o usuário logado em auth.users; as tabelas com "on delete cascade"
-- (perfis, estantes, leituras, atividades, etc.) somem junto.
-- Atenção: clubes criados por essa pessoa também somem (clubes.criado_por é cascade).

create or replace function public.excluir_minha_conta()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'não há conta logada';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.excluir_minha_conta() from public;
grant execute on function public.excluir_minha_conta() to authenticated;
