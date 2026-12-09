-- the bookside · gastar menos dados (dezembro/2026)
-- Devolve só os livros e os campos que a tela pede, em vez da estante inteira de cada pessoa.
-- Lê da view perfis_publicos: nada além do que já é público. Pode rodar mais de uma vez.
create or replace function public.livros_de(
  p_ids uuid[],
  p_campos text[] default null,   -- campos do livro (vazio: todos)
  p_status text[] default null,   -- lendo, lido, quero...
  p_livros text[] default null,   -- ids de livro
  p_chaves text[] default null    -- ou títulos sem acento, em minúsculas
) returns table (id uuid, livros jsonb)
language sql stable security invoker set search_path = public
as $$
  select p.id, coalesce((
    select jsonb_agg(
      case when p_campos is null then l else (
        select coalesce(jsonb_object_agg(c.campo, l -> c.campo), '{}'::jsonb)
        from unnest(p_campos) as c(campo) where l ? c.campo
      ) end order by x.pos)
    from jsonb_array_elements(p.dados -> 'livros') with ordinality as x(l, pos)
    where (p_status is null or l ->> 'status' = any (p_status))
      and ((p_livros is null and p_chaves is null)
        or l ->> 'id' = any (coalesce(p_livros, '{}'))
        or trim(regexp_replace(lower(regexp_replace(normalize(coalesce(l ->> 'titulo', ''), NFD), '[\u0300-\u036f]', '', 'g')), '[^a-z0-9]+', ' ', 'g')) = any (coalesce(p_chaves, '{}')))
  ), '[]'::jsonb)
  from public.perfis_publicos p
  where p.id = any (p_ids[1:200]);
$$;
revoke all on function public.livros_de(uuid[], text[], text[], text[], text[]) from public, anon;
grant execute on function public.livros_de(uuid[], text[], text[], text[], text[]) to authenticated;
notify pgrst, 'reload schema';
