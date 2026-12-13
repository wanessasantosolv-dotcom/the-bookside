-- Public co-reads are opt-in. Existing SELECT policies remain unchanged.
alter table public.leituras_juntas add column if not exists publica boolean not null default false;
alter table public.leituras_juntas add column if not exists limite_pessoas integer not null default 6;
alter table public.leituras_juntas add constraint coread_limite_pessoas check (limite_pessoas between 2 and 20);

-- Serialize membership insertion against the reading row, including code and invite paths.
create or replace function public.coread_verificar_vaga() returns trigger
language plpgsql security definer set search_path = '' as $$
declare l public.leituras_juntas%rowtype;
begin
  if TG_OP = 'UPDATE' then
    if new.leitura_id is distinct from old.leitura_id or new.usuario_id is distinct from old.usuario_id then
      raise exception 'não é possível transferir participação';
    end if;
    return new;
  end if;
  select * into l from public.leituras_juntas where id = new.leitura_id for update;
  if l.publica and not exists (select 1 from public.leitura_junta_pessoas p where p.leitura_id = new.leitura_id and p.usuario_id = new.usuario_id) then
    if l.encerrada_em is not null then raise exception 'leitura encerrada'; end if;
    if (select count(*) from public.leitura_junta_pessoas p where p.leitura_id = l.id) >= l.limite_pessoas then
      raise exception 'leitura sem vagas';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.coread_verificar_vaga() from public, anon, authenticated;
create trigger coread_verificar_vaga before insert or update of leitura_id, usuario_id on public.leitura_junta_pessoas
for each row execute function public.coread_verificar_vaga();

create or replace function public.coread_verificar_publicacao() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.publica and (select count(*) from public.leitura_junta_pessoas p where p.leitura_id = new.id) > new.limite_pessoas then
    raise exception 'limite menor do que o grupo atual';
  end if;
  return new;
end $$;
revoke all on function public.coread_verificar_publicacao() from public, anon, authenticated;
create trigger coread_verificar_publicacao before update of publica, limite_pessoas on public.leituras_juntas
for each row execute function public.coread_verificar_publicacao();

-- Only disclose catalog fields and the seat count, not invitation codes, participants or messages.
create or replace function public.coread_publicas() returns table (
  id uuid, livro jsonb, nome text, inicio date, prazo date, limite_pessoas integer, participantes bigint
) language sql stable security definer set search_path = '' as $$
  select l.id, jsonb_build_object('id', l.livro->>'id', 'titulo', l.livro->>'titulo', 'autor', l.livro->>'autor', 'capa', l.livro->>'capa'),
    l.nome, l.inicio, l.prazo, l.limite_pessoas, (select count(*) from public.leitura_junta_pessoas p where p.leitura_id = l.id)
  from public.leituras_juntas l
  where auth.uid() is not null and l.publica and l.encerrada_em is null
    and exists (select 1 from public.leitura_junta_pessoas p where p.leitura_id = l.id and p.usuario_id = l.criado_por)
    and not exists (select 1 from public.leitura_junta_pessoas p where p.leitura_id = l.id and p.usuario_id = auth.uid())
    and (select count(*) from public.leitura_junta_pessoas p where p.leitura_id = l.id) < l.limite_pessoas
  order by l.criado_em desc limit 100;
$$;
revoke all on function public.coread_publicas() from public, anon;
grant execute on function public.coread_publicas() to authenticated;

create or replace function public.coread_entrar_publica(p_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare l public.leituras_juntas%rowtype;
begin
  if auth.uid() is null then raise exception 'sem conta'; end if;
  select * into l from public.leituras_juntas where id = p_id and publica and encerrada_em is null for update;
  if not found or not exists (select 1 from public.leitura_junta_pessoas p where p.leitura_id = p_id and p.usuario_id = l.criado_por) then return null; end if;
  insert into public.leitura_junta_pessoas (leitura_id, usuario_id) values (p_id, auth.uid())
    on conflict (leitura_id, usuario_id) do update set estado = 'lendo'
    where leitura_junta_pessoas.estado = 'convidada';
  return p_id;
end $$;
revoke all on function public.coread_entrar_publica(uuid) from public, anon;
grant execute on function public.coread_entrar_publica(uuid) to authenticated;

-- Atomic creation for public co-reads, including reserved seats for invited friends.
create or replace function public.coread_criar_publica(p_livro jsonb, p_combinados jsonb, p_amigos uuid[], p_codigo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid; eu uuid := auth.uid(); limite integer := (p_combinados->>'limite_pessoas')::integer;
begin
 if eu is null then raise exception 'sem conta'; end if;
 if limite is null or limite not between 2 and 20 then raise exception 'limite inválido'; end if;
 if 1 + coalesce(cardinality(p_amigos),0) > limite then raise exception 'leitura sem vagas'; end if;
 if exists(select 1 from unnest(p_amigos) a where a is null or a=eu or not exists(select 1 from public.seguidores s where s.seguidor=eu and s.seguido=a)) then raise exception 'convite inválido'; end if;
 if jsonb_typeof(p_livro) <> 'object' or coalesce(length(p_livro->>'titulo'),0)=0 or length(p_livro::text)>10000 then raise exception 'livro inválido'; end if;
 if p_codigo is null or p_codigo !~ '^[A-Z2-9]{6}$' then raise exception 'código inválido'; end if;
 insert into public.leituras_juntas(livro, prazo, codigo, criado_por, nome, estilo, inicio, sem_spoiler, publica, limite_pessoas)
 values(p_livro, (p_combinados->>'prazo')::date,p_codigo,eu,nullif(btrim(p_combinados->>'nome'),''),p_combinados->>'estilo',(p_combinados->>'inicio')::date,coalesce((p_combinados->>'sem_spoiler')::boolean,true),true,limite)
 returning id into v;
 insert into public.leitura_junta_pessoas(leitura_id,usuario_id) values(v,eu);
 insert into public.leitura_junta_pessoas(leitura_id,usuario_id,estado,convidada_por)
 select v,a,'convidada',eu from unnest(p_amigos) a;
 return v;
end $$;
revoke all on function public.coread_criar_publica(jsonb,jsonb,uuid[],text) from public, anon;
grant execute on function public.coread_criar_publica(jsonb,jsonb,uuid[],text) to authenticated;

create or replace function public.coread_publicas() returns table (
  id uuid, livro jsonb, nome text, inicio date, prazo date, limite_pessoas integer, participantes bigint
) language sql stable security definer set search_path = '' as $$
  select l.id, jsonb_build_object('id', l.livro->>'id', 'titulo', l.livro->>'titulo', 'autor', l.livro->>'autor', 'capa', l.livro->>'capa'),
    l.nome, l.inicio, l.prazo, l.limite_pessoas, (select count(*) from public.leitura_junta_pessoas p where p.leitura_id = l.id)
  from public.leituras_juntas l
  where auth.uid() is not null and l.publica and l.encerrada_em is null
    and exists (select 1 from public.leitura_junta_pessoas p where p.leitura_id = l.id and p.usuario_id = l.criado_por)
    and exists (select 1 from public.leitura_junta_pessoas p where p.leitura_id = l.id and p.estado <> 'convidada' and not p.terminou)
    and not exists (select 1 from public.leitura_junta_pessoas p where p.leitura_id = l.id and p.usuario_id = auth.uid())
    and (select count(*) from public.leitura_junta_pessoas p where p.leitura_id = l.id) < l.limite_pessoas
  order by l.criado_em desc limit 100;
$$;
revoke all on function public.coread_publicas() from public, anon;
grant execute on function public.coread_publicas() to authenticated;

create or replace function public.coread_entrar_publica(p_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare l public.leituras_juntas%rowtype;
begin
  if auth.uid() is null then raise exception 'sem conta'; end if;
  select * into l from public.leituras_juntas where id = p_id and publica and encerrada_em is null for update;
  if not found or not exists (select 1 from public.leitura_junta_pessoas p where p.leitura_id = p_id and p.usuario_id = l.criado_por) then return null; end if;
  if not exists (select 1 from public.leitura_junta_pessoas p where p.leitura_id = p_id and p.estado <> 'convidada' and not p.terminou) then return null; end if;
  insert into public.leitura_junta_pessoas (leitura_id, usuario_id) values (p_id, auth.uid())
    on conflict (leitura_id, usuario_id) do update set estado = 'lendo'
    where leitura_junta_pessoas.estado = 'convidada';
  return p_id;
end $$;
revoke all on function public.coread_entrar_publica(uuid) from public, anon;
grant execute on function public.coread_entrar_publica(uuid) to authenticated;
