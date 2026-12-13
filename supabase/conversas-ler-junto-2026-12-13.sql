begin;
alter table public.leitura_junta_recados add column if not exists resposta_a uuid;
create unique index if not exists recados_id_leitura on public.leitura_junta_recados(id, leitura_id);
alter table public.leitura_junta_recados add constraint recados_resposta_mesma_leitura
  foreign key (resposta_a, leitura_id) references public.leitura_junta_recados(id, leitura_id) on delete set null (resposta_a);
alter table public.leitura_junta_recados add constraint recados_resposta_nao_propria check (resposta_a is distinct from id);
create index if not exists recados_resposta_a on public.leitura_junta_recados(resposta_a);
create index if not exists recados_recentes on public.leitura_junta_recados(criado_em desc);
-- As respostas e reações herdam a página do recado, inclusive por chamadas diretas à API.
create or replace function public.proteger_resposta_coread() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare ref uuid; p integer;
begin
  if tg_table_name = 'leitura_junta_recados' then ref := new.resposta_a; else ref := new.recado_id; end if;
  if ref is not null then
    select r.pagina into p from public.leitura_junta_recados r where r.id=ref and r.leitura_id=new.leitura_id;
    if not found then raise exception 'recado não disponível nesta leitura'; end if;
    new.pagina := greatest(new.pagina,p);
  end if;
  return new;
end $$;
revoke all on function public.proteger_resposta_coread() from public, anon;
grant execute on function public.proteger_resposta_coread() to authenticated;
create trigger proteger_resposta_coread before insert on public.leitura_junta_recados for each row execute function public.proteger_resposta_coread();
create trigger proteger_reacao_coread before insert on public.leitura_junta_reacoes for each row execute function public.proteger_resposta_coread();

create or replace function public.novidades_coread(desde timestamptz, limite integer default 60)
returns table(id text, autor uuid, criado_em timestamptz, leitura_id uuid, recado_id uuid, tipo text)
language sql stable security invoker set search_path = '' as $$
  with eu as (select auth.uid() as uid, lower(p.usuario) as handle from public.perfis p where p.id=auth.uid()),
  eventos as (
    select 'jr-'||r.id::text as id,r.autor,r.criado_em,r.leitura_id,r.id as recado_id,
      case when pai.autor=eu.uid then 'resposta' else 'mencao' end as tipo
    from public.leitura_junta_recados r
    left join public.leitura_junta_recados pai on pai.id=r.resposta_a
    cross join eu
    where public.le_junto_ativa(r.leitura_id) and r.autor<>eu.uid and r.criado_em>desde
      and (pai.autor=eu.uid or exists (
        select 1 from regexp_matches(lower(r.texto),'(^|[^a-z0-9._@])@([a-z0-9][a-z0-9._]{1,22}[a-z0-9])(?![a-z0-9_]|[.][a-z0-9])','g') as m where m[2]=eu.handle))
    union all
    select 'jl-'||l.id::text,l.autor,l.criado_em,l.leitura_id,r.id,'curtida'
    from public.leitura_junta_reacoes l join public.leitura_junta_recados r on r.id=l.recado_id and r.leitura_id=l.leitura_id cross join eu
    where public.le_junto_ativa(r.leitura_id) and r.autor=eu.uid and l.autor<>eu.uid and l.tipo='amei' and l.criado_em>desde
  )
  select eventos.* from eventos order by criado_em desc limit greatest(0,least(limite,1000));
$$;
revoke all on function public.novidades_coread(timestamptz,integer) from public,anon;
grant execute on function public.novidades_coread(timestamptz,integer) to authenticated;
create or replace function public.novidades_conversa(desde timestamptz, limite integer default 60)
returns table(id text, autor uuid, criado_em timestamptz, atividade_id uuid, comentario_id uuid, tipo text)
language sql stable security invoker set search_path = ''
as $$
  with eu as (select auth.uid() as uid, lower(p.usuario) as handle from public.perfis p where p.id = auth.uid()),
  eventos as (
    select 'rc-' || c.id::text as id, c.autor, c.criado_em, c.atividade_id, c.id as comentario_id,
      case when pai.autor = eu.uid then 'resposta' else 'mencao' end as tipo
    from public.comentarios c
    join public.atividades a on a.id = c.atividade_id
    left join public.comentarios pai on pai.id = c.resposta_a
    cross join eu
    where c.criado_em > desde and c.autor <> eu.uid and a.autor <> eu.uid
      and (pai.autor = eu.uid or exists (
        select 1 from regexp_matches(lower(c.texto), '(^|[^a-z0-9._@])@([a-z0-9][a-z0-9._]{1,22}[a-z0-9])(?![a-z0-9_]|[.][a-z0-9])', 'g') as m
        where m[2] = eu.handle))
    union all
    select 'cc-' || l.comentario_id::text || '-' || l.autor::text, l.autor, l.criado_em, c.atividade_id, c.id, 'curtida'
    from public.curtidas_comentarios l join public.comentarios c on c.id=l.comentario_id cross join eu
    where c.autor=eu.uid and l.autor<>eu.uid and l.criado_em>desde
    union all
    select 'mp-' || a.id::text, a.autor, a.criado_em, a.id, null::uuid, 'mencao'
    from public.atividades a cross join eu
    where a.tipo in ('post','clube') and a.autor<>eu.uid and a.criado_em>desde and exists (
      select 1 from regexp_matches(lower(a.texto), '(^|[^a-z0-9._@])@([a-z0-9][a-z0-9._]{1,22}[a-z0-9])(?![a-z0-9_]|[.][a-z0-9])', 'g') as m
      where m[2]=eu.handle)
  )
  select eventos.* from eventos order by criado_em desc limit greatest(0,least(limite,1000));
$$;
revoke all on function public.novidades_conversa(timestamptz,integer) from public, anon;
grant execute on function public.novidades_conversa(timestamptz,integer) to authenticated;
commit;
