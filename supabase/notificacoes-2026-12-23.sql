-- the bookside · notificações no celular. Rode no SQL Editor do Supabase.
-- Antes: troque SEGREDO_DOS_AVISOS pelo mesmo valor da variável AVISOS_SEGREDO da Vercel.
create extension if not exists pg_net;

create table if not exists public.avisos_inscricoes (
  endpoint text primary key check (endpoint like 'https://%'),
  usuario uuid not null references auth.users (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  comentario boolean not null default true,
  seguidor boolean not null default true,
  clube boolean not null default true,
  criado_em timestamptz not null default now()
);
create index if not exists avisos_usuario on public.avisos_inscricoes (usuario);
alter table public.avisos_inscricoes enable row level security;
drop policy if exists "ver as próprias inscrições" on public.avisos_inscricoes;
create policy "ver as próprias inscrições" on public.avisos_inscricoes for select to authenticated using (usuario = auth.uid());

-- o mesmo celular pode trocar de conta: a inscrição passa para quem está usando
create or replace function public.guardar_inscricao(p_endpoint text, p_p256dh text, p_auth text, p_comentario boolean, p_seguidor boolean, p_clube boolean)
returns void language sql security definer set search_path = public as $$
  insert into avisos_inscricoes (endpoint, usuario, p256dh, auth, comentario, seguidor, clube)
  select p_endpoint, auth.uid(), p_p256dh, p_auth, p_comentario, p_seguidor, p_clube where auth.uid() is not null
  on conflict (endpoint) do update set usuario = excluded.usuario, p256dh = excluded.p256dh, auth = excluded.auth,
    comentario = excluded.comentario, seguidor = excluded.seguidor, clube = excluded.clube;
$$;
revoke all on function public.guardar_inscricao(text, text, text, boolean, boolean, boolean) from public, anon;
grant execute on function public.guardar_inscricao(text, text, text, boolean, boolean, boolean) to authenticated;

-- só quem conhece o endereço secreto do próprio celular consegue apagá-lo
create or replace function public.apagar_inscricao(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from avisos_inscricoes where endpoint = p_endpoint;
$$;
grant execute on function public.apagar_inscricao(text) to anon, authenticated;

-- manda para a Vercel enviar; uma falha aqui nunca impede o comentário, o "seguir" etc.
create or replace function public.enviar_aviso(destinos uuid[], tipo text, titulo text, corpo text, url text)
returns void language plpgsql security definer set search_path = public as $$
declare lista jsonb;
begin
  select jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth)) into lista
  from avisos_inscricoes
  where usuario = any(destinos)
    and case tipo when 'comentario' then comentario when 'seguidor' then seguidor else clube end;
  if lista is null then return; end if;
  perform net.http_post(
    url := 'https://the-bookside.vercel.app/api/avisar',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-aviso-segredo', 'SEGREDO_DOS_AVISOS'),
    body := jsonb_build_object('inscricoes', lista, 'titulo', titulo, 'corpo', corpo, 'url', url)
  );
exception when others then
  raise warning 'aviso não enviado: %', sqlerrm;
end $$;
revoke all on function public.enviar_aviso(uuid[], text, text, text, text) from public, anon, authenticated;

create or replace function public.nome_de(quem uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(nome, ''), usuario, 'alguém') from perfis where id = quem;
$$;
revoke all on function public.nome_de(uuid) from public, anon, authenticated;

create or replace function public.aviso_comentario() returns trigger language plpgsql security definer set search_path = public as $$
declare dono uuid;
begin
  select autor into dono from atividades where id = new.atividade_id;
  if dono is not null and dono <> new.autor then
    perform enviar_aviso(array[dono], 'comentario', coalesce(nome_de(new.autor), 'alguém') || ' comentou', left(new.texto, 120), '/novidades');
  end if;
  return new;
end $$;
drop trigger if exists aviso_comentario on public.comentarios;
create trigger aviso_comentario after insert on public.comentarios for each row execute function public.aviso_comentario();

create or replace function public.aviso_seguidor() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform enviar_aviso(array[new.seguido], 'seguidor', 'você tem um novo seguidor', coalesce(nome_de(new.seguidor), 'alguém') || ' começou a te seguir', '/novidades');
  return new;
end $$;
drop trigger if exists aviso_seguidor on public.seguidores;
create trigger aviso_seguidor after insert on public.seguidores for each row execute function public.aviso_seguidor();

create or replace function public.aviso_clube() returns trigger language plpgsql security definer set search_path = public as $$
declare gente uuid[]; clube text; titulo_livro text;
begin
  if new.estado = 'sugerido' and tg_op = 'INSERT' then null;
  elsif new.estado = 'lendo' and (tg_op = 'INSERT' or old.estado is distinct from 'lendo') then null;
  else return new;
  end if;
  select array_agg(usuario_id) into gente from membros where clube_id = new.clube_id and usuario_id is distinct from auth.uid();
  select nome into clube from clubes where id = new.clube_id;
  titulo_livro := coalesce(new.livro ->> 'titulo', 'um livro');
  if new.estado = 'lendo' then
    perform enviar_aviso(gente, 'clube', clube, 'próxima leitura: ' || titulo_livro, '/clubes/' || new.clube_id);
  else
    perform enviar_aviso(gente, 'clube', clube, 'nova sugestão: ' || titulo_livro, '/clubes/' || new.clube_id);
  end if;
  return new;
end $$;
drop trigger if exists aviso_clube on public.clube_livros;
create trigger aviso_clube after insert or update of estado on public.clube_livros for each row execute function public.aviso_clube();
