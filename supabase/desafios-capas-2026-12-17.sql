-- Aplicar após desafios-mural-2026-12-17.sql.
begin;
create or replace function public.proteger_regras_desafio() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.criado_por<>old.criado_por then raise exception 'criador imutavel'; end if;
 if exists(select 1 from public.desafio_participantes p where p.desafio_id=old.id and (p.usuario_id<>old.criado_por or p.progresso>0 or p.concluido_em is not null)) then
  if (new.tipo,new.meta,new.inicio,new.fim,new.contar_antes_entrada,new.clube_id) is distinct from (old.tipo,old.meta,old.inicio,old.fim,old.contar_antes_entrada,old.clube_id)
    or (new.config - 'tema' - 'selo' - 'capa') is distinct from (old.config - 'tema' - 'selo' - 'capa') then raise exception 'regras ja iniciadas'; end if;
  if new.visibilidade='privado' and old.visibilidade<>'privado' then raise exception 'desafio com participantes'; end if;
 end if;
 if new.limite_participantes is not null and new.limite_participantes<(select count(*) from public.desafio_participantes where desafio_id=old.id) then raise exception 'limite inferior aos participantes'; end if;
 return new;
end $$;
commit;
