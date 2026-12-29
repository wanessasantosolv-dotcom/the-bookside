-- the bookside · feed mais leve (29/12/2026)
-- Devolve só os números e os dois últimos comentários de cada publicação da tela,
-- em vez de baixar todas as curtidas e todos os comentários.
-- Respeita as mesmas regras de quem pode ver o quê. Pode rodar mais de uma vez.
create or replace function public.conversa_do_feed(p_ids uuid[])
returns table (atividade_id uuid, curtidas int, curti boolean, comentarios int, ultimos jsonb)
language sql stable security invoker set search_path = public
as $$
  select i.id,
    coalesce(c.total, 0)::int,
    coalesce(c.minha, false),
    coalesce(k.total, 0)::int,
    coalesce(u.lista, '[]'::jsonb)
  from unnest(p_ids[1:60]) as i(id)
  left join lateral (
    select count(*) as total, bool_or(x.autor = auth.uid()) as minha
    from public.curtidas x where x.atividade_id = i.id
  ) c on true
  left join lateral (
    select count(*) as total from public.comentarios x where x.atividade_id = i.id
  ) k on true
  left join lateral (
    select jsonb_agg(to_jsonb(y) order by y.criado_em) as lista
    from (
      select x.id, x.atividade_id, x.autor, x.texto, x.criado_em, x.resposta_a
      from public.comentarios x where x.atividade_id = i.id
      order by x.criado_em desc limit 2
    ) y
  ) u on true;
$$;
revoke all on function public.conversa_do_feed(uuid[]) from public, anon;
grant execute on function public.conversa_do_feed(uuid[]) to authenticated;
-- a rolagem continua de onde parou mesmo com várias publicações no mesmo segundo
create index if not exists atividades_feed on public.atividades (criado_em desc, id desc) where clube_id is null;
notify pgrst, 'reload schema';
