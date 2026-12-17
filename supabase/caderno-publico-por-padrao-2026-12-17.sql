-- the bookside · caderninho público por padrão (dezembro/2026)
-- Todo caderninho aparece no perfil, de quem já existe e de quem criar conta.
-- Só fica escondido para quem desativou no menu do caderno (caderno.publico = false).
-- As anotações privadas sobre os livros nunca saem. Pode rodar mais de uma vez.
create or replace view public.perfis_publicos as
select p.id, p.usuario, p.nome, p.dados ->> 'foto' as foto,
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
          'fichaClubesPendente', 'fichaNoClube', 'resenhaApagadaEm']) || jsonb_build_object('estantes', (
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
        'capaItens', 'favoritos', 'prioridades', 'fotos', 'colados', 'abertura', 'cartas'
      ]) as campos(campo)
      where (p.dados -> 'caderno') ? campo
    ))
    else '{}'::jsonb end as dados, p.atualizado_em
from public.perfis p;

revoke all on public.perfis_publicos from anon, public;
grant select on public.perfis_publicos to authenticated;
notify pgrst, 'reload schema';
