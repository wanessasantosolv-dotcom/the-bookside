-- the bookside · publicação fixada: os outros também veem o seu post fixado no topo (28/12/2026)
-- Não altera nem apaga dado nenhum: só inclui mais um campo no perfil que as outras pessoas enxergam.
-- Pode rodar mais de uma vez.
begin;
do $$
declare
  atual text := pg_get_viewdef('public.perfis_publicos'::regclass);
  novo text;
begin
  if position('publicacaoFixada' in atual) = 0 then
    novo := replace(atual, '''resenhaFixada''::text', '''resenhaFixada''::text, ''publicacaoFixada''::text');
    if novo = atual then
      raise exception 'não achei a lista de campos do perfil público: nada foi mudado';
    end if;
    execute 'create or replace view public.perfis_publicos as ' || novo;
  end if;
end $$;
revoke all on public.perfis_publicos from anon, public;
grant select on public.perfis_publicos to authenticated;
notify pgrst, 'reload schema';
commit;
