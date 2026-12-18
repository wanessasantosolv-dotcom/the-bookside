-- Excluir a própria conta. Rode uma vez no SQL Editor do Supabase.
-- 1) cada clube da pessoa passa para outra membro (a moderadora, se houver; senão a organizadora; senão a mais antiga);
-- 2) se a pessoa era a única moderadora de algum clube, outra membro vira moderadora;
-- 3) apaga o usuário em auth.users; as tabelas com "on delete cascade" (perfis, estantes, leituras, atividades...) somem junto.
-- Clube sem outra membro some junto (é o comportamento do cascade).

create or replace function public.excluir_minha_conta()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
  c record;
  novo uuid;
begin
  if uid is null then
    raise exception 'não há conta logada';
  end if;

  -- 1) clubes que a pessoa criou: passam para outra membro
  for c in select id from clubes where criado_por = uid loop
    select usuario_id into novo
      from membros
      where clube_id = c.id and usuario_id <> uid
      order by (papel = 'moderadora') desc, (papel = 'organizadora') desc, entrou_em
      limit 1;
    if novo is not null then
      update clubes set criado_por = novo where id = c.id;
    end if;
  end loop;

  -- 2) clubes em que a pessoa era a única moderadora: outra membro assume o cargo
  for c in select clube_id from membros where usuario_id = uid and papel = 'moderadora' loop
    if not exists (select 1 from membros where clube_id = c.clube_id and papel = 'moderadora' and usuario_id <> uid) then
      select usuario_id into novo
        from membros
        where clube_id = c.clube_id and usuario_id <> uid
        order by (papel = 'organizadora') desc, entrou_em
        limit 1;
      if novo is not null then
        update membros set papel = 'moderadora' where clube_id = c.clube_id and usuario_id = novo;
      end if;
    end if;
  end loop;

  -- 3) apaga a conta
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.excluir_minha_conta() from public;
grant execute on function public.excluir_minha_conta() to authenticated;
