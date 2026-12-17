-- Aplicar depois de desafios-2026-12-16.sql. Mural restrito à participação.
begin;
create table if not exists public.desafio_mural (
 id uuid primary key default gen_random_uuid(),
 desafio_id uuid not null references public.desafios(id) on delete cascade,
 usuario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 categoria text not null check(categoria in ('recado','sugestao','conquista')),
 texto text not null check(char_length(btrim(texto)) between 1 and 600),
 criado_em timestamptz not null default now()
);
create index if not exists desafio_mural_ordem on public.desafio_mural(desafio_id,criado_em desc,id desc);
create table if not exists public.desafio_mural_apoios (
 post_id uuid not null references public.desafio_mural(id) on delete cascade,
 usuario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 primary key(post_id,usuario_id)
);
create or replace function public.pode_ver_mural_desafio(p_id uuid, p_escrever boolean default false) returns boolean
language sql stable security definer set search_path = public as $$
 select exists(select 1 from public.desafios d where d.id=p_id and d.visibilidade<>'privado'
 and public.pode_ver_desafio(d.id) and (d.criado_por=auth.uid() or public.participa_do_desafio(d.id))
 and (not p_escrever or (d.cancelado_em is null and d.fim >= current_date)));
$$;
revoke all on function public.pode_ver_mural_desafio(uuid,boolean) from public;
grant execute on function public.pode_ver_mural_desafio(uuid,boolean) to authenticated;
alter table public.desafio_mural enable row level security;
alter table public.desafio_mural_apoios enable row level security;
revoke all on public.desafio_mural,public.desafio_mural_apoios from public,anon,authenticated;
grant select,delete on public.desafio_mural,public.desafio_mural_apoios to authenticated;
grant insert(desafio_id,categoria,texto) on public.desafio_mural to authenticated;
grant insert(post_id) on public.desafio_mural_apoios to authenticated;
drop policy if exists mural_leitura on public.desafio_mural;
create policy mural_leitura on public.desafio_mural for select to authenticated
 using(public.pode_ver_mural_desafio(desafio_id));
drop policy if exists mural_publicar on public.desafio_mural;
create policy mural_publicar on public.desafio_mural for insert to authenticated
 with check(usuario_id=auth.uid() and public.pode_ver_mural_desafio(desafio_id,true));
drop policy if exists mural_remover on public.desafio_mural;
create policy mural_remover on public.desafio_mural for delete to authenticated
 using(public.pode_ver_mural_desafio(desafio_id) and (usuario_id=auth.uid() or exists(select 1 from public.desafios d where d.id=desafio_id and d.criado_por=auth.uid())));
drop policy if exists mural_apoio_leitura on public.desafio_mural_apoios;
create policy mural_apoio_leitura on public.desafio_mural_apoios for select to authenticated
 using(exists(select 1 from public.desafio_mural m where m.id=post_id));
drop policy if exists mural_apoio_publicar on public.desafio_mural_apoios;
create policy mural_apoio_publicar on public.desafio_mural_apoios for insert to authenticated
 with check(usuario_id=auth.uid() and exists(select 1 from public.desafio_mural m where m.id=post_id and public.pode_ver_mural_desafio(m.desafio_id,true)));
drop policy if exists mural_apoio_remover on public.desafio_mural_apoios;
create policy mural_apoio_remover on public.desafio_mural_apoios for delete to authenticated
 using(usuario_id=auth.uid() and exists(select 1 from public.desafio_mural m where m.id=post_id));
-- Contagem exata sem depender do limite de linhas do PostgREST.
create or replace function public.resumos_apoios_mural(p_ids uuid[])
returns table(post_id uuid, apoios bigint, apoiei boolean)
language sql stable security invoker set search_path=public as $$
 select a.post_id,count(*),bool_or(a.usuario_id=auth.uid())
 from public.desafio_mural_apoios a where a.post_id=any(p_ids) group by a.post_id;
$$;
revoke all on function public.resumos_apoios_mural(uuid[]) from public;
grant execute on function public.resumos_apoios_mural(uuid[]) to authenticated;
-- Formato do selo é identidade visual, não modifica regras iniciadas.
create or replace function public.proteger_regras_desafio() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.criado_por<>old.criado_por then raise exception 'criador imutavel'; end if;
 if exists(select 1 from public.desafio_participantes p where p.desafio_id=old.id and (p.usuario_id<>old.criado_por or p.progresso>0 or p.concluido_em is not null)) then
  if (new.tipo,new.meta,new.inicio,new.fim,new.contar_antes_entrada,new.clube_id) is distinct from (old.tipo,old.meta,old.inicio,old.fim,old.contar_antes_entrada,old.clube_id)
    or (new.config - 'tema' - 'selo') is distinct from (old.config - 'tema' - 'selo') then raise exception 'regras ja iniciadas'; end if;
  if new.visibilidade='privado' and old.visibilidade<>'privado' then raise exception 'desafio com participantes'; end if;
 end if;
 if new.limite_participantes is not null and new.limite_participantes<(select count(*) from public.desafio_participantes where desafio_id=old.id) then raise exception 'limite inferior aos participantes'; end if;
 return new;
end $$;
commit;
