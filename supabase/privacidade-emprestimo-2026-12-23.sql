-- the bookside · o nome de quem pegou um livro emprestado deixa de ir para o perfil público (23/12/2026)
-- Só recria a view; não altera nem apaga dado nenhum. Pode rodar mais de uma vez.
-- Já inclui o perfil "só eu" e a carta privada do caderninho: rode só este no lugar de
-- privacidade-so-eu e caderno-cartas-privadas (e não rode aqueles depois, que desfazem este).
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
from public.perfis p;

revoke all on public.perfis_publicos from anon, public;
grant select on public.perfis_publicos to authenticated;
notify pgrst, 'reload schema';
