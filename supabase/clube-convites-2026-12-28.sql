-- convite de clube dentro do app: quem organiza chama uma pessoa que já tem conta;
-- ela vê o convite em Juntos e aceita ou recusa.
create table if not exists public.clube_convites (
  clube_id uuid not null references public.clubes (id) on delete cascade,
  convidada uuid not null references auth.users (id) on delete cascade,
  convidada_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  primary key (clube_id, convidada)
);
alter table public.clube_convites enable row level security;
drop policy if exists "ver convites do clube" on public.clube_convites;
create policy "ver convites do clube" on public.clube_convites for select to authenticated
  using (convidada = auth.uid() or public.e_membro(clube_id));
-- sem insert/update/delete direto: tudo passa pelas funções abaixo

create or replace function public.convidar_para_clube(p_clube uuid, p_pessoas uuid[]) returns int
language plpgsql security definer set search_path = public as $$
declare c clubes%rowtype; quem uuid; novos uuid[] := '{}'; eu_nome text;
begin
  if auth.uid() is null then raise exception 'precisa estar logada'; end if;
  if not (public.e_moderadora(p_clube) or public.e_organizadora(p_clube)) then raise exception 'sem permissão'; end if;
  select * into c from clubes where id = p_clube;
  if c.id is null then return 0; end if;
  foreach quem in array coalesce(p_pessoas, '{}') loop
    continue when quem = auth.uid();
    continue when exists (select 1 from membros where clube_id = p_clube and usuario_id = quem);
    continue when public.bloqueio_entre(auth.uid(), quem);
    insert into clube_convites (clube_id, convidada, convidada_por) values (p_clube, quem, auth.uid()) on conflict do nothing;
    if found then novos := novos || quem; end if;
  end loop;
  if array_length(novos, 1) > 0 then
    select coalesce(nome, usuario, 'alguém') into eu_nome from perfis where id = auth.uid();
    perform public.enviar_aviso(novos, 'conjunto', 'convite para um clube', eu_nome || ' te chamou para o clube ' || c.nome, '/juntos', 'clube-convite-' || p_clube::text, false);
  end if;
  return coalesce(array_length(novos, 1), 0);
end $$;

create or replace function public.responder_convite_clube(p_clube uuid, p_aceitar boolean) returns uuid
language plpgsql security definer set search_path = public as $$
declare c clubes%rowtype;
begin
  if auth.uid() is null then raise exception 'precisa estar logada'; end if;
  if not exists (select 1 from clube_convites where clube_id = p_clube and convidada = auth.uid()) then return null; end if;
  if p_aceitar then
    select * into c from clubes where id = p_clube;
    if c.max_membros is not null and (select count(*) from membros where clube_id = p_clube) >= c.max_membros then
      raise exception 'clube cheio';
    end if;
    insert into membros (clube_id, usuario_id) values (p_clube, auth.uid()) on conflict do nothing;
  end if;
  delete from clube_convites where clube_id = p_clube and convidada = auth.uid();
  return case when p_aceitar then p_clube else null end;
end $$;

-- os convites que eu recebi, já com o nome do clube (quem ainda não é membro não enxerga o clube)
create or replace function public.meus_convites_de_clube()
returns table (clube_id uuid, nome text, convidada_por uuid, criado_em timestamptz)
language sql stable security definer set search_path = public as $$
  select v.clube_id, c.nome, v.convidada_por, v.criado_em
  from clube_convites v join clubes c on c.id = v.clube_id
  where v.convidada = auth.uid()
  order by v.criado_em desc;
$$;

grant execute on function public.convidar_para_clube(uuid, uuid[]) to authenticated;
grant execute on function public.responder_convite_clube(uuid, boolean) to authenticated;
grant execute on function public.meus_convites_de_clube() to authenticated;
