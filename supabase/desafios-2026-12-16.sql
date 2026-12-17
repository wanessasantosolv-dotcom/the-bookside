-- Central de desafios: aplicar antes de publicar a nova interface.
begin;
alter table public.desafios
  add column if not exists visibilidade text,
  add column if not exists descricao text not null default '',
  add column if not exists entrada text not null default 'livre',
  add column if not exists limite_participantes int,
  add column if not exists aceitar_apos_inicio boolean not null default true,
  add column if not exists contar_antes_entrada boolean not null default true,
  add column if not exists mostrar_ranking boolean not null default true,
  add column if not exists cancelado_em timestamptz;
update public.desafios set visibilidade = case when clube_id is not null then 'clube' when codigo is not null then 'convite' else 'privado' end where visibilidade is null;
-- códigos de clubes antigos não devem dar acesso a pessoas de fora.
update public.desafios set codigo = null where visibilidade <> 'convite';
alter table public.desafios alter column visibilidade set default 'privado', alter column visibilidade set not null;
alter table public.desafios drop constraint if exists desafios_visibilidade_valida;
alter table public.desafios add constraint desafios_visibilidade_valida check (
  visibilidade in ('privado','convite','clube','publico') and
  (visibilidade = 'clube') = (clube_id is not null) and
  (visibilidade = 'convite') = (codigo is not null)
);
alter table public.desafios drop constraint if exists desafios_entrada_valida;
alter table public.desafios add constraint desafios_entrada_valida check (
  entrada in ('livre','aprovacao') and char_length(descricao) <= 1000 and
  (limite_participantes is null or limite_participantes between 1 and 10000)
);
create index if not exists desafios_publicos_fim on public.desafios(fim) where visibilidade = 'publico' and cancelado_em is null;
create table if not exists public.desafio_solicitacoes (
  desafio_id uuid not null references public.desafios(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key(desafio_id,usuario_id)
);
alter table public.desafio_solicitacoes enable row level security;
grant select,delete on public.desafio_solicitacoes to authenticated;
drop policy if exists "ver solicitacoes" on public.desafio_solicitacoes;
create policy "ver solicitacoes" on public.desafio_solicitacoes for select to authenticated
  using (usuario_id = auth.uid() or exists(select 1 from public.desafios d where d.id = desafio_id and d.criado_por = auth.uid()));
drop policy if exists "retirar solicitacao" on public.desafio_solicitacoes;
create policy "retirar solicitacao" on public.desafio_solicitacoes for delete to authenticated using (usuario_id=auth.uid());

create or replace function public.pode_ver_desafio(p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.desafios d where d.id=p_id and auth.uid() is not null and (
    (d.criado_por=auth.uid() and d.visibilidade<>'clube') or
    (d.visibilidade='clube' and public.e_membro(d.clube_id)) or
    (d.visibilidade in ('convite','publico') and public.participa_do_desafio(d.id)) or
    (d.visibilidade='convite' and exists(select 1 from public.desafio_solicitacoes s where s.desafio_id=d.id and s.usuario_id=auth.uid())) or
    d.visibilidade='publico'
  ));
$$;
revoke all on function public.pode_ver_desafio(uuid) from public;
grant execute on function public.pode_ver_desafio(uuid) to authenticated;
drop policy if exists "ver desafios" on public.desafios;
create policy "ver desafios" on public.desafios for select to authenticated using ((criado_por=auth.uid() and (clube_id is null or public.e_membro(clube_id))) or public.pode_ver_desafio(id));
drop policy if exists "criar desafio" on public.desafios;
create policy "criar desafio" on public.desafios for insert to authenticated
  with check (criado_por=auth.uid() and (clube_id is null or public.e_membro(clube_id)));
drop policy if exists "editar desafio" on public.desafios;
create policy "editar desafio" on public.desafios for update to authenticated
  using (criado_por=auth.uid() and (clube_id is null or public.e_membro(clube_id))) with check (criado_por=auth.uid() and (clube_id is null or public.e_membro(clube_id)));
drop policy if exists "apagar desafio" on public.desafios;
create policy "apagar desafio" on public.desafios for delete to authenticated using (criado_por=auth.uid() and (clube_id is null or public.e_membro(clube_id)));
drop policy if exists "ver participantes" on public.desafio_participantes;
create policy "ver participantes" on public.desafio_participantes for select to authenticated using (
 public.pode_ver_desafio(desafio_id) and (usuario_id=auth.uid() or exists(
   select 1 from public.desafios d where d.id=desafio_id and (d.criado_por=auth.uid() or (d.mostrar_ranking and public.participa_do_desafio(d.id)))
  ))
);
-- Só a criação atômica e a função de ingresso podem inserir participantes.
drop policy if exists "entrar no desafio" on public.desafio_participantes;
drop policy if exists "meu progresso" on public.desafio_participantes;
create policy "meu progresso" on public.desafio_participantes for update to authenticated
 using (usuario_id=auth.uid() and public.pode_ver_desafio(desafio_id))
 with check (usuario_id=auth.uid() and public.pode_ver_desafio(desafio_id) and progresso>=0);
-- não permitir alterar o dono, a data de entrada ou o desafio via update do próprio progresso.
revoke update on public.desafio_participantes from authenticated;
grant update(progresso,detalhe,concluido_em,atualizado_em) on public.desafio_participantes to authenticated;

create or replace function public.listar_meus_desafios() returns setof public.desafios
language sql stable security invoker set search_path=public as $$
 select d.* from public.desafios d where public.pode_ver_desafio(d.id) and (
  d.criado_por=auth.uid() or public.participa_do_desafio(d.id) or
  (d.clube_id is not null and public.e_membro(d.clube_id)) or
  exists(select 1 from public.desafio_solicitacoes s where s.desafio_id=d.id and s.usuario_id=auth.uid())
 ) order by d.fim;
$$;
revoke all on function public.listar_meus_desafios() from public;
grant execute on function public.listar_meus_desafios() to authenticated;

create or replace function public.resumos_desafios(p_ids uuid[])
returns table(id uuid, total int, outros bigint)
language sql stable security definer set search_path=public as $$
 select d.id, count(p.usuario_id)::int,
 case when d.config->>'juntos'='true' and (d.criado_por=auth.uid() or public.participa_do_desafio(d.id)) then coalesce(sum(p.progresso) filter(where p.usuario_id<>auth.uid()),0) else 0 end
 from public.desafios d left join public.desafio_participantes p on p.desafio_id=d.id
 where d.id=any(p_ids) and public.pode_ver_desafio(d.id) group by d.id;
$$;
revoke all on function public.resumos_desafios(uuid[]) from public;
grant execute on function public.resumos_desafios(uuid[]) to authenticated;

create or replace function public.criar_desafio_v2(p_dados jsonb) returns uuid
language plpgsql security invoker set search_path=public as $$
declare v uuid;
begin
 -- inserção do criador é separada, mas na mesma transação.
 insert into public.desafios(titulo,tipo,meta,inicio,fim,modelo,config,codigo,clube_id,visibilidade,descricao,entrada,limite_participantes,aceitar_apos_inicio,contar_antes_entrada,mostrar_ranking)
 values(p_dados->>'titulo',p_dados->>'tipo',(p_dados->>'meta')::int,(p_dados->>'inicio')::date,(p_dados->>'fim')::date,p_dados->>'modelo',coalesce(p_dados->'config','{}'::jsonb),p_dados->>'codigo',(p_dados->>'clube_id')::uuid,
 p_dados->>'visibilidade',coalesce(p_dados->>'descricao',''),coalesce(p_dados->>'entrada','livre'),(p_dados->>'limite_participantes')::int,coalesce((p_dados->>'aceitar_apos_inicio')::boolean,true),coalesce((p_dados->>'contar_antes_entrada')::boolean,false),coalesce((p_dados->>'mostrar_ranking')::boolean,false))
 returning id into v;
 insert into public.desafio_participantes(desafio_id) values(v);
 return v;
end $$;
-- permitir ao criador criar a própria linha (uma única linha, também para os clientes anteriores).
create policy "entrar no desafio" on public.desafio_participantes for insert to authenticated
 with check (usuario_id=auth.uid() and progresso=0 and concluido_em is null and exists(select 1 from public.desafios d where d.id=desafio_id and (
   d.criado_por=auth.uid() or (d.visibilidade='clube' and public.e_membro(d.clube_id) and d.entrada='livre' and d.limite_participantes is null and d.aceitar_apos_inicio and d.fim>=current_date and d.cancelado_em is null)
 )));
-- Transição: clientes antigos ainda podem criar desafios pessoais e de clube.
create or replace function public.normalizar_visibilidade_desafio() returns trigger language plpgsql set search_path=public as $$
begin
 if new.visibilidade='privado' and new.clube_id is not null then new.visibilidade:='clube';new.codigo:=null;
 elsif new.visibilidade='privado' and new.codigo is not null then new.visibilidade:='convite';
 end if;
 return new;
end $$;
drop trigger if exists normalizar_visibilidade_desafio on public.desafios;
create trigger normalizar_visibilidade_desafio before insert on public.desafios for each row execute function public.normalizar_visibilidade_desafio();
revoke all on function public.criar_desafio_v2(jsonb) from public;
grant execute on function public.criar_desafio_v2(jsonb) to authenticated;

create or replace function public.ver_convite_desafio(p_codigo text) returns jsonb
language sql stable security definer set search_path=public as $$
 select jsonb_build_object('id',d.id,'titulo',d.titulo,'descricao',d.descricao,'meta',d.meta,'tipo',d.tipo,'inicio',d.inicio,'fim',d.fim,'config',d.config,'entrada',d.entrada)
 from public.desafios d where auth.uid() is not null and d.visibilidade='convite' and d.codigo=upper(btrim(p_codigo)) and d.fim>=current_date and d.cancelado_em is null;
$$;
revoke all on function public.ver_convite_desafio(text) from public;
grant execute on function public.ver_convite_desafio(text) to authenticated;

create or replace function public.participar_desafio(p_id uuid default null,p_codigo text default null) returns jsonb
language plpgsql security definer set search_path=public as $$
declare d public.desafios%rowtype; u uuid := auth.uid();
begin
 if u is null then raise exception 'entre na sua conta'; end if;
 select * into d from public.desafios x where
  (p_codigo is not null and x.visibilidade='convite' and x.codigo=upper(btrim(p_codigo))) or
  (p_codigo is null and x.id=p_id and ((x.criado_por=u and x.visibilidade<>'clube') or x.visibilidade='publico' or (x.visibilidade='clube' and public.e_membro(x.clube_id))))
 for update;
 if not found then return jsonb_build_object('estado','indisponivel'); end if;
 if exists(select 1 from public.desafio_participantes p where p.desafio_id=d.id and p.usuario_id=u) then return jsonb_build_object('estado','entrou','id',d.id); end if;
 if d.cancelado_em is not null or d.fim<current_date or (not d.aceitar_apos_inicio and d.inicio<current_date) then return jsonb_build_object('estado','encerrado'); end if;
 if d.limite_participantes is not null and (select count(*) from public.desafio_participantes p where p.desafio_id=d.id)>=d.limite_participantes then return jsonb_build_object('estado','lotado'); end if;
 if d.entrada='aprovacao' and d.criado_por<>u then
  insert into public.desafio_solicitacoes(desafio_id,usuario_id) values(d.id,u) on conflict do nothing;
  return jsonb_build_object('estado','pendente','id',d.id);
 end if;
 insert into public.desafio_participantes(desafio_id,usuario_id) values(d.id,u) on conflict do nothing;
 delete from public.desafio_solicitacoes where desafio_id=d.id and usuario_id=u;
 return jsonb_build_object('estado','entrou','id',d.id);
end $$;
revoke all on function public.participar_desafio(uuid,text) from public;
grant execute on function public.participar_desafio(uuid,text) to authenticated;

create or replace function public.responder_solicitacao_desafio(p_id uuid,p_usuario uuid,p_aceitar boolean) returns void
language plpgsql security definer set search_path=public as $$
declare d public.desafios%rowtype;
begin
 select * into d from public.desafios where id=p_id and criado_por=auth.uid() and (clube_id is null or public.e_membro(clube_id)) for update;
 if not found then raise exception 'sem permissao'; end if;
 if not exists(select 1 from public.desafio_solicitacoes where desafio_id=p_id and usuario_id=p_usuario) then return; end if;
 if p_aceitar then
  if d.cancelado_em is not null or d.fim<current_date or d.visibilidade='privado' or (not d.aceitar_apos_inicio and d.inicio<current_date) then raise exception 'desafio indisponivel'; end if;
  if d.visibilidade='clube' and not exists(select 1 from public.membros where clube_id=d.clube_id and usuario_id=p_usuario) then raise exception 'a pessoa nao pertence ao clube'; end if;
  if d.limite_participantes is not null and (select count(*) from public.desafio_participantes where desafio_id=p_id)>=d.limite_participantes then raise exception 'sem vagas'; end if;
  insert into public.desafio_participantes(desafio_id,usuario_id) values(p_id,p_usuario) on conflict do nothing;
 end if;
 delete from public.desafio_solicitacoes where desafio_id=p_id and usuario_id=p_usuario;
end $$;
revoke all on function public.responder_solicitacao_desafio(uuid,uuid,boolean) from public;
grant execute on function public.responder_solicitacao_desafio(uuid,uuid,boolean) to authenticated;

-- Compatibilidade com clientes anteriores; nunca mais aceita códigos de clube.
create or replace function public.entrar_no_desafio(p_codigo text) returns uuid
language plpgsql security definer set search_path=public as $$
declare r jsonb;
begin
 r:=public.participar_desafio(null,p_codigo);
 return case when r->>'estado'='entrou' then (r->>'id')::uuid else null end;
end $$;
revoke all on function public.entrar_no_desafio(text) from public;
grant execute on function public.entrar_no_desafio(text) to authenticated;

-- Regras não mudam após a participação de outras pessoas ou o primeiro progresso.
create or replace function public.proteger_regras_desafio() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.criado_por<>old.criado_por then raise exception 'criador imutavel'; end if;
 if exists(select 1 from public.desafio_participantes p where p.desafio_id=old.id and (p.usuario_id<>old.criado_por or p.progresso>0 or p.concluido_em is not null)) then
  if (new.tipo,new.meta,new.inicio,new.fim,new.contar_antes_entrada,new.clube_id) is distinct from (old.tipo,old.meta,old.inicio,old.fim,old.contar_antes_entrada,old.clube_id)
    or (new.config - 'tema') is distinct from (old.config - 'tema') then raise exception 'regras ja iniciadas'; end if;
  if new.visibilidade='privado' and old.visibilidade<>'privado' then raise exception 'desafio com participantes'; end if;
 end if;
 if new.limite_participantes is not null and new.limite_participantes<(select count(*) from public.desafio_participantes where desafio_id=old.id) then raise exception 'limite inferior aos participantes'; end if;
 return new;
end $$;
drop trigger if exists proteger_regras_desafio on public.desafios;
create trigger proteger_regras_desafio before update on public.desafios for each row execute function public.proteger_regras_desafio();
-- Projetos sem privilégios automáticos exigem grants explícitos; o RLS acima continua obrigatório.
grant select, insert, update, delete on public.desafios to authenticated;
grant select, insert, delete on public.desafio_participantes to authenticated;
revoke update on public.desafio_participantes from authenticated;
grant update(progresso,detalhe,concluido_em,atualizado_em) on public.desafio_participantes to authenticated;
commit;
