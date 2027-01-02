-- Avisos do clube: quem entrou, quem terminou, convite com escolha própria,
-- e nada se perde no horário de silêncio (o aviso espera e chega quando o silêncio acaba).
-- Pode rodar mais de uma vez. Não apaga nada.

-- ───── novas escolhas em ajustes > notificações (já começam ligadas) ─────
alter table public.avisos_inscricoes
  add column if not exists convite boolean not null default true,
  add column if not exists clube_entrou boolean not null default true,
  add column if not exists clube_terminou boolean not null default true;

create or replace function public.guardar_inscricao_v2(p_endpoint text, p_p256dh text, p_auth text, p_prefs jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare f text := coalesce(nullif(p_prefs ->> 'fuso', ''), 'America/Fortaleza');
begin
  if auth.uid() is null then return; end if;
  if not exists (select 1 from pg_timezone_names where name = f) then f := 'America/Fortaleza'; end if;
  insert into avisos_inscricoes (endpoint, usuario, p256dh, auth, comentario, seguidor, clube, curtida, resposta, conjunto, encontro, emprestimo,
    convite, clube_entrou, clube_terminou, lembrete, resumo, hora_lembrete, silencio, silencio_ini, silencio_fim, fuso)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth,
    coalesce((p_prefs ->> 'comentario')::boolean, true), coalesce((p_prefs ->> 'seguidor')::boolean, true), coalesce((p_prefs ->> 'clube')::boolean, true),
    coalesce((p_prefs ->> 'curtida')::boolean, true), coalesce((p_prefs ->> 'resposta')::boolean, true), coalesce((p_prefs ->> 'conjunto')::boolean, true),
    coalesce((p_prefs ->> 'encontro')::boolean, true), coalesce((p_prefs ->> 'emprestimo')::boolean, true),
    coalesce((p_prefs ->> 'convite')::boolean, true), coalesce((p_prefs ->> 'clube_entrou')::boolean, true), coalesce((p_prefs ->> 'clube_terminou')::boolean, true),
    coalesce((p_prefs ->> 'lembrete')::boolean, false), coalesce((p_prefs ->> 'resumo')::boolean, false),
    coalesce((p_prefs ->> 'hora_lembrete')::smallint, 20), coalesce((p_prefs ->> 'silencio')::boolean, true),
    coalesce((p_prefs ->> 'silencio_ini')::smallint, 22), coalesce((p_prefs ->> 'silencio_fim')::smallint, 8), f)
  on conflict (endpoint) do update set usuario = excluded.usuario, p256dh = excluded.p256dh, auth = excluded.auth,
    comentario = excluded.comentario, seguidor = excluded.seguidor, clube = excluded.clube, curtida = excluded.curtida,
    resposta = excluded.resposta, conjunto = excluded.conjunto, encontro = excluded.encontro, emprestimo = excluded.emprestimo,
    convite = excluded.convite, clube_entrou = excluded.clube_entrou, clube_terminou = excluded.clube_terminou,
    lembrete = excluded.lembrete, resumo = excluded.resumo, hora_lembrete = excluded.hora_lembrete, silencio = excluded.silencio,
    silencio_ini = excluded.silencio_ini, silencio_fim = excluded.silencio_fim, fuso = excluded.fuso;
end $$;

-- ───── o que chega no horário de silêncio espera aqui ─────
create table if not exists public.avisos_guardados (
  usuario uuid not null references auth.users(id) on delete cascade,
  tag text not null,
  tipo text not null, titulo text not null, corpo text, url text,
  criado_em timestamptz not null default now(),
  primary key (usuario, tag)
);
alter table public.avisos_guardados enable row level security;
revoke all on public.avisos_guardados from anon, authenticated;

create or replace function public.em_silencio(a public.avisos_inscricoes) returns boolean
language sql stable set search_path = public as $$
  select a.silencio and case when a.silencio_ini > a.silencio_fim
    then extract(hour from now() at time zone a.fuso) >= a.silencio_ini or extract(hour from now() at time zone a.fuso) < a.silencio_fim
    else extract(hour from now() at time zone a.fuso) >= a.silencio_ini and extract(hour from now() at time zone a.fuso) < a.silencio_fim end;
$$;
revoke all on function public.em_silencio(public.avisos_inscricoes) from public, anon, authenticated;

-- a função de envio de hoje continua igual, com outro nome; a nova chama ela e guarda o que não pode tocar agora
do $$ begin
  if to_regprocedure('public.enviar_aviso_agora(uuid[],text,text,text,text,text,boolean)') is null then
    alter function public.enviar_aviso(uuid[], text, text, text, text, text, boolean) rename to enviar_aviso_agora;
  end if;
end $$;

create or replace function public.enviar_aviso(destinos uuid[], tipo text, titulo text, corpo text, url text, tag text default null, ignora_silencio boolean default false)
returns void language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  perform public.enviar_aviso_agora($1, $2, $3, $4, $5, $6, $7);
  if $7 then return; end if;
  -- se guardar falhar, o que já foi enviado continua valendo
  begin
  -- só guarda para quem está com todos os aparelhos em silêncio: se um já tocou, o aviso chegou
  insert into avisos_guardados as g (usuario, tag, tipo, titulo, corpo, url)
  select a.usuario, coalesce($6, $2), $2, $3, $4, $5
  from avisos_inscricoes a
  where a.usuario = any($1) and coalesce((to_jsonb(a) ->> $2)::boolean, false)
  group by a.usuario having bool_and(public.em_silencio(a))
  on conflict (usuario, tag) do update set titulo = excluded.titulo, corpo = excluded.corpo, url = excluded.url, criado_em = now();
  exception when others then
    raise warning 'aviso não guardado: %', sqlerrm;
  end;
end $$;
revoke all on function public.enviar_aviso(uuid[], text, text, text, text, text, boolean) from public, anon, authenticated;

-- a cada hora: quem saiu do silêncio recebe o que esperava (até 4; passando disso, os 3 principais e um resumo)
create or replace function public.entregar_avisos_guardados() returns void
language plpgsql security definer set search_path = public as $$
declare p record; r record; n int; i int;
begin
  for p in select g.usuario from avisos_guardados g
           where exists (select 1 from avisos_inscricoes a where a.usuario = g.usuario and not public.em_silencio(a)) group by g.usuario loop
    select count(*) into n from avisos_guardados g where g.usuario = p.usuario;
    i := 0;
    for r in select * from avisos_guardados g where g.usuario = p.usuario
             order by case g.tipo when 'convite' then 0 when 'encontro' then 1 when 'clube' then 2 when 'curtida' then 9 else 5 end, g.criado_em loop
      i := i + 1;
      exit when n > 4 and i > 3;
      perform public.enviar_aviso_agora(array[p.usuario], r.tipo, r.titulo, r.corpo, r.url, r.tag, false);
    end loop;
    if n > 4 then
      -- o resumo sai pelo tipo de algum dos avisos que sobraram, para respeitar o que a pessoa escolheu receber
      select g.tipo into r from avisos_guardados g where g.usuario = p.usuario order by g.criado_em desc limit 1;
      perform public.enviar_aviso_agora(array[p.usuario], r.tipo, 'e mais ' || (n - 3) || ' novidades', 'enquanto você descansava', '/novidades', 'guardados', false);
    end if;
    delete from avisos_guardados g where g.usuario = p.usuario;
  end loop;
  delete from avisos_guardados where criado_em < now() - interval '3 days';
exception when others then
  raise warning 'avisos guardados: %', sqlerrm;
end $$;
revoke all on function public.entregar_avisos_guardados() from public, anon, authenticated;
select cron.schedule('avisos-guardados', '1 * * * *', 'select public.entregar_avisos_guardados()');

-- ───── convite para o clube: agora com a escolha "convites" ─────
create or replace function public.convidar_para_clube(p_clube uuid, p_pessoas uuid[])
returns integer language plpgsql security definer set search_path = public as $$
declare c clubes%rowtype; quem uuid; novos uuid[] := '{}';
begin
  if auth.uid() is null then raise exception 'precisa estar logada'; end if;
  if not (public.e_moderadora(p_clube) or public.e_organizadora(p_clube)) then raise exception 'sem permissão'; end if;
  select * into c from clubes where id = p_clube;
  if c.id is null then return 0; end if;
  foreach quem in array coalesce(p_pessoas, '{}') loop
    continue when quem = auth.uid();
    continue when exists (select 1 from membros where clube_id = p_clube and usuario_id = quem);
    continue when public.bloqueio_entre(auth.uid(), quem);
    insert into clube_convites (clube_id, convidada, convidada_por) values (p_clube, quem, auth.uid()) on conflict do nothing;
    if found then novos := novos || quem; end if;
  end loop;
  if array_length(novos, 1) > 0 then
    perform public.enviar_aviso(novos, 'convite', coalesce(nome_de(auth.uid()), 'alguém') || ' te convidou para um clube', c.nome, '/juntos', 'clube-convite-' || p_clube::text, false);
  end if;
  return coalesce(array_length(novos, 1), 0);
end $$;

-- ───── alguém entrou no clube: avisa todo mundo que já estava ─────
create or replace function public.aviso_entrou_clube() returns trigger
language plpgsql security definer set search_path = public as $$
declare gente uuid[]; clube text;
begin
  select array_agg(usuario_id) into gente from membros where clube_id = new.clube_id and usuario_id <> new.usuario_id;
  if gente is null then return new; end if;
  select nome into clube from clubes where id = new.clube_id;
  perform enviar_aviso(gente, 'clube_entrou', coalesce(nome_de(new.usuario_id), 'alguém') || ' entrou no clube', clube, '/clubes/' || new.clube_id, 'entrou-c-' || new.clube_id || '-' || new.usuario_id);
  return new;
exception when others then
  raise warning 'aviso de entrada: %', sqlerrm;
  return new;
end $$;
drop trigger if exists aviso_entrou_clube on public.membros;
create trigger aviso_entrou_clube after insert on public.membros for each row execute function public.aviso_entrou_clube();

-- ───── alguém terminou o livro que o clube está lendo ─────
create or replace function public.aviso_terminou_clube() returns trigger
language plpgsql security definer set search_path = public as $$
declare l clube_livros%rowtype; gente uuid[]; total int; prontos int; quem text; t text;
begin
  if new.status <> 'terminei' or (tg_op = 'UPDATE' and old.status = 'terminei') then return new; end if;
  select * into l from clube_livros where id = new.clube_livro_id;
  -- livro antigo que a pessoa só está colocando em dia não vira aviso
  if l.id is null or l.estado <> 'lendo' then return new; end if;
  select array_agg(usuario_id) filter (where usuario_id <> new.usuario_id), count(*) into gente, total from membros where clube_id = l.clube_id;
  if gente is null then return new; end if;
  select count(*) into prontos from progresso_leitura p join membros m on m.clube_id = l.clube_id and m.usuario_id = p.usuario_id
  where p.clube_livro_id = l.id and p.status = 'terminei';
  quem := coalesce(nome_de(new.usuario_id), 'alguém');
  t := coalesce(l.livro ->> 'titulo', 'o livro do clube');
  if prontos >= total then
    perform enviar_aviso(gente, 'clube_terminou', 'todo mundo terminou', t || ': as fichas do clube já abriram', '/clubes/' || l.clube_id, 'terminou-' || l.id);
  else
    perform enviar_aviso(gente, 'clube_terminou', quem || ' terminou o livro do clube', t || ' · ' || prontos || ' de ' || total || ' já terminaram', '/clubes/' || l.clube_id, 'terminou-' || l.id);
  end if;
  return new;
exception when others then
  raise warning 'aviso de término: %', sqlerrm;
  return new;
end $$;
drop trigger if exists aviso_terminou_clube on public.progresso_leitura;
create trigger aviso_terminou_clube after insert or update of status on public.progresso_leitura for each row execute function public.aviso_terminou_clube();
revoke all on function public.aviso_entrou_clube() from public, anon, authenticated;
revoke all on function public.aviso_terminou_clube() from public, anon, authenticated;
