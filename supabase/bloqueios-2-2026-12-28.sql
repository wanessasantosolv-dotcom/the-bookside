-- the bookside · bloqueio de verdade, etapa 1: perfil e comentários (28/12/2026)
-- Rode DEPOIS de bloqueios-2026-12-28.sql. Pode rodar mais de uma vez.
-- Quem bloqueia some para quem foi bloqueado, e vice-versa: o perfil não é achado e os comentários de um não aparecem para o outro.
-- Para desfazer tudo: rode bloqueios-2-desfazer-2026-12-28.sql.
begin;

create index if not exists bloqueios_inverso on public.bloqueios (bloqueado, autor);

-- "existe bloqueio entre estas duas pessoas?" (nos dois sentidos)
create or replace function public.bloqueio_entre(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select a is not null and b is not null and exists (
    select 1 from public.bloqueios where (autor = a and bloqueado = b) or (autor = b and bloqueado = a)
  );
$$;
revoke all on function public.bloqueio_entre(uuid, uuid) from public, anon;
grant execute on function public.bloqueio_entre(uuid, uuid) to authenticated;

-- a lista "contas bloqueadas" precisa do nome de quem eu bloqueei, mesmo que o perfil agora esteja escondido
create or replace function public.meus_bloqueados() returns table (id uuid, usuario text, nome text)
language sql stable security definer set search_path = public as $$
  select p.id, p.usuario, p.nome from public.bloqueios b join public.perfis p on p.id = b.bloqueado where b.autor = auth.uid();
$$;
revoke all on function public.meus_bloqueados() from public, anon;
grant execute on function public.meus_bloqueados() to authenticated;

-- perfil público: o mesmo de antes, sem quem tem bloqueio com você
create or replace view public.perfis_publicos as
select p.id, p.usuario, p.nome, p.dados ->> 'foto' as foto,
  case when p.dados ->> 'soEu' = 'true' then jsonb_build_object('soEu', true) else (
  (
    select coalesce(jsonb_object_agg(campo, p.dados -> campo), '{}'::jsonb)
    from unnest(array[
      'capa', 'capaImagem', 'capaPosY', 'frase', 'meta', 'tema', 'estante', 'gostos',
      'favoritos', 'cartaLiteraria', 'ligaPessoal', 'resenhaFixada', 'citacaoPerfil',
      'estiloEstante', 'decoracao', 'temaApp', 'perfilSegueApp'
    ]) as campos(campo)
    where p.dados ? campo
  ) || jsonb_build_object(
    'estantesProprias', (
      select coalesce(jsonb_agg(e order by pos), '[]'::jsonb)
      from jsonb_array_elements(case when jsonb_typeof(p.dados -> 'estantesProprias') = 'array'
        then p.dados -> 'estantesProprias' else '[]'::jsonb end) with ordinality as listas(e, pos)
      where e ->> 'publica' = 'true'
    ),
    'livros', (
      select coalesce(jsonb_agg(
        (l - array['anotacao', 'trechos', 'sessoes', 'estantes',
          -- controles do próprio app, que nenhuma tela de outra pessoa usa
          'historicoStatus', 'paradoEm', 'fichaClubes', 'fichaClubesDetalhes',
          'fichaClubesPendente', 'fichaNoClube', 'resenhaApagadaEm'])
          -- para quem a dona emprestou fica só com ela: os outros sabem apenas que o livro está fora
          || case when jsonb_typeof(l -> 'emprestado') = 'object'
               then jsonb_build_object('emprestado', (l -> 'emprestado') - 'para') else '{}'::jsonb end
          || jsonb_build_object('estantes', (
          select coalesce(jsonb_agg(ref), '[]'::jsonb)
          from jsonb_array_elements_text(case when jsonb_typeof(l -> 'estantes') = 'array'
            then l -> 'estantes' else '[]'::jsonb end) as refs(ref)
          where exists (
            select 1 from jsonb_array_elements(case when jsonb_typeof(p.dados -> 'estantesProprias') = 'array'
              then p.dados -> 'estantesProprias' else '[]'::jsonb end) as e
            where e ->> 'publica' = 'true' and e ->> 'id' = ref
          )
        )) order by pos
      ), '[]'::jsonb)
      from jsonb_array_elements(case when jsonb_typeof(p.dados -> 'livros') = 'array'
        then p.dados -> 'livros' else '[]'::jsonb end) with ordinality as livros(l, pos)
      where jsonb_typeof(l) = 'object'
    )
  ) || case when coalesce(p.dados #> '{caderno,publico}', 'true'::jsonb) <> 'false'::jsonb
    then jsonb_build_object('caderno', (
      select coalesce(jsonb_object_agg(campo, p.dados -> 'caderno' -> campo), '{}'::jsonb)
      from unnest(array[
        'publico', 'paginas', 'ordem', 'ocultas', 'titulos', 'estampa', 'nome',
        'subtitulo', 'semSubtitulo', 'etiqueta', 'capa', 'papel', 'capaImagem',
        'capaItens', 'favoritos', 'prioridades', 'fotos', 'colados', 'abertura', 'capas'
      ]) as campos(campo)
      where (p.dados -> 'caderno') ? campo
    ))
    else '{}'::jsonb end
  ) end as dados, p.atualizado_em
from public.perfis p
where not public.bloqueio_entre(p.id, auth.uid());

revoke all on public.perfis_publicos from anon, public;
grant select on public.perfis_publicos to authenticated;

-- comentários: não ver os de quem tem bloqueio com você, nem comentar em publicação de quem bloqueou você
drop policy if exists "sem bloqueados (ver)" on public.comentarios;
create policy "sem bloqueados (ver)" on public.comentarios as restrictive for select to authenticated
  using (not public.bloqueio_entre(autor, auth.uid()));
drop policy if exists "sem bloqueados (comentar)" on public.comentarios;
create policy "sem bloqueados (comentar)" on public.comentarios as restrictive for insert to authenticated
  with check (not exists (select 1 from public.atividades a where a.id = atividade_id and public.bloqueio_entre(a.autor, auth.uid())));

-- seguir: corrige a regra anterior, que não enxergava o bloqueio feito por outra pessoa
drop policy if exists "sem seguir quem bloqueou" on public.seguidores;
create policy "sem seguir quem bloqueou" on public.seguidores as restrictive for insert to authenticated
  with check (not public.bloqueio_entre(seguido, auth.uid()));

notify pgrst, 'reload schema';
commit;

-- ───── livros ocultos (mesmo conteúdo de livros-ocultos-2026-12-28.sql) ─────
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
