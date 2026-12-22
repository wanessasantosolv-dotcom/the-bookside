-- cada pessoa guarda a ordem de preferência das próprias sugestões no clube.
-- no rodízio, a primeira da lista é o livro que entra na vez dela.
alter table public.clube_livros add column if not exists preferencia int;

-- quem não modera não pode alterar clube_livros; esta função mexe só na ordem
-- das sugestões da própria pessoa, em um clube do qual ela faz parte.
create or replace function public.ordenar_minhas_sugestoes(p_clube uuid, p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.e_membro(p_clube) then
    raise exception 'sem permissao';
  end if;
  update public.clube_livros l
     set preferencia = o.n
    from unnest(p_ids) with ordinality as o(id, n)
   where l.id = o.id
     and l.clube_id = p_clube
     and l.sugerido_por = auth.uid()
     and l.estado = 'sugerido';
end;
$$;

revoke all on function public.ordenar_minhas_sugestoes(uuid, uuid[]) from public, anon;
grant execute on function public.ordenar_minhas_sugestoes(uuid, uuid[]) to authenticated;
