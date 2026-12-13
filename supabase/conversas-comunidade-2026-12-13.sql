begin;
-- Replies remain in their original activity; deleting a parent preserves descendants.
alter table public.comentarios add column if not exists resposta_a uuid;
create unique index if not exists comentarios_id_atividade on public.comentarios(id, atividade_id);
alter table public.comentarios add constraint comentarios_resposta_mesma_atividade
  foreign key (resposta_a, atividade_id) references public.comentarios(id, atividade_id)
  on delete set null (resposta_a);
alter table public.comentarios add constraint comentarios_resposta_nao_propria check (resposta_a is distinct from id);
create index if not exists comentarios_resposta on public.comentarios(resposta_a);
create index if not exists comentarios_recentes on public.comentarios(criado_em desc);
create index if not exists atividades_recentes on public.atividades(criado_em desc);

create table public.curtidas_comentarios (
  comentario_id uuid not null references public.comentarios(id) on delete cascade,
  autor uuid not null references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (comentario_id, autor)
);
alter table public.curtidas_comentarios enable row level security;
revoke all on public.curtidas_comentarios from anon, authenticated;
grant select, insert, delete on public.curtidas_comentarios to authenticated;
create policy "ler curtidas de respostas visiveis" on public.curtidas_comentarios for select to authenticated
  using (exists (select 1 from public.comentarios c where c.id = comentario_id));
create policy "curtir resposta visivel" on public.curtidas_comentarios for insert to authenticated
  with check (autor = (select auth.uid()) and exists (select 1 from public.comentarios c where c.id = comentario_id));
create policy "descurtir propria resposta" on public.curtidas_comentarios for delete to authenticated
  using (autor = (select auth.uid()) and exists (select 1 from public.comentarios c where c.id = comentario_id));

-- Only visible rows are returned (security invoker); notification previews never expose spoiler text.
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
    where a.tipo='post' and a.autor<>eu.uid and a.criado_em>desde and exists (
      select 1 from regexp_matches(lower(a.texto), '(^|[^a-z0-9._@])@([a-z0-9][a-z0-9._]{1,22}[a-z0-9])(?![a-z0-9_]|[.][a-z0-9])', 'g') as m
      where m[2]=eu.handle)
  )
  select eventos.* from eventos order by criado_em desc limit greatest(0,least(limite,1000));
$$;
revoke all on function public.novidades_conversa(timestamptz,integer) from public, anon;
grant execute on function public.novidades_conversa(timestamptz,integer) to authenticated;
commit;
