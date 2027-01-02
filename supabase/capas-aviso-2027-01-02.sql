-- the bookside · capas sugeridas: irla também aprova, e quem aprova recebe um aviso (02/01/2027)
-- Não apaga nem altera dado nenhum. Pode rodar mais de uma vez.
begin;

-- irla passa a ver e decidir a fila
insert into public.capas_admins (usuario_id)
select id from public.perfis_publicos where usuario = 'irla'
on conflict do nothing;

-- o aviso segue o mesmo caminho dos outros; só chega para quem está em capas_admins
alter table public.avisos_inscricoes add column if not exists capa_sugerida boolean not null default true;

create or replace function public.aviso_capa_sugerida() returns trigger
language plpgsql security definer set search_path = public as $$
declare gente uuid[]; n int;
begin
  if new.estado <> 'pendente' then return new; end if;
  select array_agg(usuario_id) into gente from capas_admins where usuario_id is distinct from new.enviado_por;
  if gente is null then return new; end if;
  select count(*) into n from capas_sugeridas where estado = 'pendente';
  -- a mesma etiqueta: várias seguidas viram um aviso só, com a conta atualizada
  perform enviar_aviso(gente, 'capa_sugerida',
    case when n > 1 then n || ' capas esperando você' else 'uma capa nova para aprovar' end,
    left(new.titulo, 80), '/capas-sugeridas', 'capas-sugeridas');
  return new;
exception when others then
  raise warning 'aviso de capa: %', sqlerrm;
  return new;
end $$;
revoke all on function public.aviso_capa_sugerida() from public, anon, authenticated;

drop trigger if exists aviso_capa_sugerida on public.capas_sugeridas;
create trigger aviso_capa_sugerida after insert on public.capas_sugeridas
  for each row execute function public.aviso_capa_sugerida();

commit;

-- confere: deve mostrar quem aprova as capas
select p.usuario as quem_aprova from public.capas_admins a join public.perfis_publicos p on p.id = a.usuario_id order by 1;
