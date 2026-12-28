-- Aviso de spoiler em resenha que a pessoa não marcou. Pode rodar mais de uma vez.
-- Ninguém lê a tabela direto: o app só sabe quais resenhas têm aviso, nunca quem avisou.
create table if not exists public.avisos_spoiler (
  autor uuid not null references auth.users(id) on delete cascade,
  livro_id text not null check (char_length(livro_id) between 1 and 200),
  quem uuid not null references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (autor, livro_id, quem)
);
alter table public.avisos_spoiler enable row level security;
revoke all on public.avisos_spoiler from anon, authenticated;

create or replace function public.resenhas_com_aviso()
returns table (autor uuid, livro_id text)
language sql stable security definer set search_path = public as $$
  select a.autor, a.livro_id
  from public.avisos_spoiler a
  where auth.uid() is not null
  group by a.autor, a.livro_id
$$;

create or replace function public.avisar_spoiler(p_autor uuid, p_livro text, p_sim boolean)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'entre na sua conta'; end if;
  if p_sim then
    insert into public.avisos_spoiler (autor, livro_id, quem) values (p_autor, p_livro, auth.uid())
    on conflict do nothing;
  else
    delete from public.avisos_spoiler where autor = p_autor and livro_id = p_livro and quem = auth.uid();
  end if;
end $$;

revoke all on function public.resenhas_com_aviso() from anon, public;
revoke all on function public.avisar_spoiler(uuid, text, boolean) from anon, public;
grant execute on function public.resenhas_com_aviso() to authenticated;
grant execute on function public.avisar_spoiler(uuid, text, boolean) to authenticated;

-- resenhas que a própria pessoa marcou: o feed cobre também o que foi publicado antes desta mudança
create or replace function public.resenhas_marcadas()
returns table (autor uuid, livro_id text)
language sql stable security invoker set search_path = public as $$
  select p.id, l ->> 'id'
  from public.perfis_publicos p
  cross join lateral jsonb_array_elements(
    case when jsonb_typeof(p.dados -> 'livros') = 'array' then p.dados -> 'livros' else '[]'::jsonb end
  ) as l
  where l ->> 'resenhaSpoiler' = 'true' and coalesce(trim(l ->> 'resenha'), '') <> '' and l ->> 'id' is not null
$$;
revoke all on function public.resenhas_marcadas() from anon, public;
grant execute on function public.resenhas_marcadas() to authenticated;

-- a página do livro passa a saber quais resenhas foram marcadas com spoiler
drop function if exists public.opinioes_do_livro(text, text);
create function public.opinioes_do_livro(p_id text, p_titulo text)
returns table (id uuid, usuario text, nome text, foto text, nota numeric, resenha text, status text, spoiler boolean, livro_id text)
language sql stable security invoker set search_path = public as $$
  select p.id, p.usuario, p.nome, p.foto,
         nullif(l ->> 'nota', '')::numeric, nullif(trim(l ->> 'resenha'), ''), l ->> 'status',
         coalesce(l ->> 'resenhaSpoiler', 'false') = 'true', l ->> 'id'
  from public.perfis_publicos p
  cross join lateral jsonb_array_elements(
    case when jsonb_typeof(p.dados -> 'livros') = 'array' then p.dados -> 'livros' else '[]'::jsonb end
  ) as l
  where p.id <> auth.uid()
    and (l ->> 'id' = p_id or public.titulo_normalizado(l ->> 'titulo') = public.titulo_normalizado(p_titulo))
    and (coalesce((l ->> 'nota')::numeric, 0) > 0 or coalesce(trim(l ->> 'resenha'), '') <> '')
  order by (coalesce(trim(l ->> 'resenha'), '') <> '') desc, p.atualizado_em desc
  limit 30
$$;
revoke all on function public.opinioes_do_livro(text, text) from anon, public;
grant execute on function public.opinioes_do_livro(text, text) to authenticated;

-- em alta: a resenha de amostra nunca é uma marcada com spoiler
drop function if exists public.livros_em_alta(int);
create or replace function public.livros_em_alta(p_dias int default 60)
returns table (
  id text, titulo text, autor text, capa text, pessoas bigint,
  sinopse text, media numeric, avaliacoes bigint, resenha text, resenha_de text
)
language sql stable security invoker set search_path = public as $$
  with recentes as (
    select p.id as pessoa, coalesce(nullif(p.nome, ''), p.usuario) as nome, l
    from public.perfis_publicos p
    cross join lateral jsonb_array_elements(
      case when jsonb_typeof(p.dados -> 'livros') = 'array' then p.dados -> 'livros' else '[]'::jsonb end
    ) as l
    where p.id <> auth.uid()
      and greatest(
        coalesce(public.data_ou_nada(l ->> 'adicionadoEm'), 'epoch'),
        coalesce(public.data_ou_nada(l ->> 'iniciadoEm'), 'epoch'),
        coalesce(public.data_ou_nada(l ->> 'lidoEm'), 'epoch')
      ) > now() - make_interval(days => least(greatest(p_dias, 1), 365))
  )
  select (array_agg(l ->> 'id'))[1], (array_agg(l ->> 'titulo'))[1], (array_agg(l ->> 'autor'))[1],
         (array_agg(l ->> 'capa') filter (where (l ->> 'capa') like 'http%'))[1],
         count(distinct pessoa),
         (array_agg(l ->> 'sinopse') filter (where coalesce(l ->> 'sinopse', '') <> ''))[1],
         round(avg((l ->> 'nota')::numeric) filter (where (l ->> 'nota') ~ '^[0-9]+([.][0-9]+)?$'), 1),
         count(*) filter (where (l ->> 'nota') ~ '^[0-9]+([.][0-9]+)?$'),
         (array_agg(left(l ->> 'resenha', 280)) filter (where coalesce(l ->> 'resenha', '') <> '' and coalesce(l ->> 'resenhaSpoiler', 'false') <> 'true'))[1],
         (array_agg(nome) filter (where coalesce(l ->> 'resenha', '') <> '' and coalesce(l ->> 'resenhaSpoiler', 'false') <> 'true'))[1]
  from recentes
  where coalesce(l ->> 'titulo', '') <> ''
  group by public.titulo_normalizado(l ->> 'titulo')
  order by count(distinct pessoa) desc, max(l ->> 'adicionadoEm') desc
  limit 20
$$;
revoke all on function public.livros_em_alta(int) from anon, public;
grant execute on function public.livros_em_alta(int) to authenticated;

notify pgrst, 'reload schema';
