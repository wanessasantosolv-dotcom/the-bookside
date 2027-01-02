-- Livros de uma autoria que estão em alguma estante do app (só código, título e autoria, sem dizer de quem).
-- O app usa para reunir as avaliações do mesmo livro em edições diferentes. Não muda nem apaga nada.
create or replace function public.livros_da_autoria(p_autor text)
returns table (id text, titulo text, autor text)
language sql stable security invoker set search_path = public as $$
  select distinct l ->> 'id', l ->> 'titulo', l ->> 'autor'
  from public.perfis_publicos p
  cross join lateral jsonb_array_elements(
    case when jsonb_typeof(p.dados -> 'livros') = 'array' then p.dados -> 'livros' else '[]'::jsonb end
  ) as l
  where public.titulo_normalizado(p_autor) <> ''
    and public.titulo_normalizado(l ->> 'autor') = public.titulo_normalizado(p_autor)
    and l ->> 'id' is not null and coalesce(l ->> 'titulo', '') <> ''
  limit 400
$$;
revoke all on function public.livros_da_autoria(text) from anon, public;
grant execute on function public.livros_da_autoria(text) to authenticated;
