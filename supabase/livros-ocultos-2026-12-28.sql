-- the bookside · livros ocultos: contam nos números, mas os outros não veem qual é (28/12/2026)
-- Não altera nem apaga dado nenhum: só passa um "filtro" no perfil que as outras pessoas enxergam.
-- Vale por cima de qualquer versão do perfil público que já esteja no banco (com ou sem bloqueio).
-- Pode rodar mais de uma vez.
begin;

create or replace function public.sem_ocultos(dados jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select case when o.ids is null then dados else
    (dados
      -- citação ou resenha em destaque de um livro oculto saem do perfil
      - array(select campo from unnest(array['citacaoPerfil', 'resenhaFixada']) as c(campo)
              where (dados -> campo ->> 'livroId') = any(o.ids) or (dados -> campo ->> 'id') = any(o.ids) or (dados ->> campo) = any(o.ids)))
    || case when jsonb_typeof(dados -> 'favoritos') = 'array' then jsonb_build_object('favoritos', (
         select coalesce(jsonb_agg(f order by n), '[]'::jsonb)
         from jsonb_array_elements(dados -> 'favoritos') with ordinality as x(f, n)
         where not coalesce((f #>> '{}') = any(o.ids), false))) else '{}'::jsonb end
    || case when jsonb_typeof(dados -> 'estantesProprias') = 'array' then jsonb_build_object('estantesProprias', (
         select coalesce(jsonb_agg(
           case when jsonb_typeof(e -> 'livros') = 'array' then e || jsonb_build_object('livros', (
             select coalesce(jsonb_agg(i order by ni), '[]'::jsonb)
             from jsonb_array_elements(e -> 'livros') with ordinality as y(i, ni)
             where not coalesce((i ->> 'id') = any(o.ids), false)
           )) else e end order by n), '[]'::jsonb)
         from jsonb_array_elements(dados -> 'estantesProprias') with ordinality as x(e, n))) else '{}'::jsonb end
    || jsonb_build_object('livros', (
         -- do livro oculto vai só o que serve para contar; nem título, nem capa, nem identificação
         select coalesce(jsonb_agg(
           case when l ->> 'oculto' = 'true' then jsonb_strip_nulls(jsonb_build_object(
             'id', 'oculto-' || n, 'titulo', '', 'autor', '', 'oculto', true,
             'status', l -> 'status', 'lidoEm', l -> 'lidoEm', 'lidoSoAno', l -> 'lidoSoAno',
             'lidoSoMes', l -> 'lidoSoMes', 'paginas', l -> 'paginas', 'formato', l -> 'formato',
             'releituras', (
               select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('lidoEm', r -> 'lidoEm', 'lidoSoAno', r -> 'lidoSoAno', 'lidoSoMes', r -> 'lidoSoMes')))
               from jsonb_array_elements(case when jsonb_typeof(l -> 'releituras') = 'array' then l -> 'releituras' else '[]'::jsonb end) as r)
           )) else l end order by n), '[]'::jsonb)
         from jsonb_array_elements(dados -> 'livros') with ordinality as x(l, n)))
  end
  from (
    select array_agg(coalesce(l ->> 'id', '')) as ids
    from jsonb_array_elements(case when jsonb_typeof(dados -> 'livros') = 'array' then dados -> 'livros' else '[]'::jsonb end) as l
    where l ->> 'oculto' = 'true'
  ) o
$$;
revoke all on function public.sem_ocultos(jsonb) from public, anon;
grant execute on function public.sem_ocultos(jsonb) to authenticated;

-- põe o filtro por cima do perfil público que existe hoje
do $$
declare atual text := pg_get_viewdef('public.perfis_publicos'::regclass);
begin
  if position('sem_ocultos' in atual) = 0 then
    execute 'create or replace view public.perfis_publicos as select v.id, v.usuario, v.nome, v.foto, public.sem_ocultos(v.dados) as dados, v.atualizado_em from ('
      || rtrim(atual, E'; \n') || ') v';
  end if;
end $$;

revoke all on public.perfis_publicos from anon, public;
grant select on public.perfis_publicos to authenticated;
notify pgrst, 'reload schema';
commit;
