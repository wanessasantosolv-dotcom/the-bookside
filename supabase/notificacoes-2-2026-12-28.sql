-- the bookside · mais notificações (28/12/2026). Rode no SQL Editor do Supabase, depois de notificacoes-2026-12-23.sql.
-- Pode rodar mais de uma vez. Antes: troque SEGREDO_DOS_AVISOS pelo mesmo valor da variável AVISOS_SEGREDO da Vercel
-- (o mesmo que você usou no arquivo anterior).
create extension if not exists pg_net;
create extension if not exists pg_cron with schema pg_catalog;

-- ───── o que cada celular quer receber ─────
alter table public.avisos_inscricoes
  add column if not exists curtida boolean not null default true,
  add column if not exists resposta boolean not null default true,
  add column if not exists conjunto boolean not null default true,      -- leitura em conjunto e desafios
  add column if not exists encontro boolean not null default true,
  add column if not exists emprestimo boolean not null default true,
  add column if not exists lembrete boolean not null default false,     -- lembrete diário de leitura (a pessoa liga)
  add column if not exists resumo boolean not null default false,       -- resumo semanal (a pessoa liga)
  add column if not exists hora_lembrete smallint not null default 20 check (hora_lembrete between 0 and 23),
  add column if not exists silencio boolean not null default true,
  add column if not exists silencio_ini smallint not null default 22 check (silencio_ini between 0 and 23),
  add column if not exists silencio_fim smallint not null default 8 check (silencio_fim between 0 and 23),
  add column if not exists fuso text not null default 'America/Fortaleza',
  add column if not exists ultimo_lembrete date,
  add column if not exists ultimo_resumo date;

-- versão nova: recebe todas as escolhas de uma vez (a antiga continua para telas ainda abertas)
create or replace function public.guardar_inscricao_v2(p_endpoint text, p_p256dh text, p_auth text, p_prefs jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare f text := coalesce(nullif(p_prefs ->> 'fuso', ''), 'America/Fortaleza');
begin
  if auth.uid() is null then return; end if;
  if not exists (select 1 from pg_timezone_names where name = f) then f := 'America/Fortaleza'; end if;
  insert into avisos_inscricoes (endpoint, usuario, p256dh, auth, comentario, seguidor, clube, curtida, resposta, conjunto, encontro, emprestimo,
    lembrete, resumo, hora_lembrete, silencio, silencio_ini, silencio_fim, fuso)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth,
    coalesce((p_prefs ->> 'comentario')::boolean, true), coalesce((p_prefs ->> 'seguidor')::boolean, true), coalesce((p_prefs ->> 'clube')::boolean, true),
    coalesce((p_prefs ->> 'curtida')::boolean, true), coalesce((p_prefs ->> 'resposta')::boolean, true), coalesce((p_prefs ->> 'conjunto')::boolean, true),
    coalesce((p_prefs ->> 'encontro')::boolean, true), coalesce((p_prefs ->> 'emprestimo')::boolean, true),
    coalesce((p_prefs ->> 'lembrete')::boolean, false), coalesce((p_prefs ->> 'resumo')::boolean, false),
    coalesce((p_prefs ->> 'hora_lembrete')::smallint, 20), coalesce((p_prefs ->> 'silencio')::boolean, true),
    coalesce((p_prefs ->> 'silencio_ini')::smallint, 22), coalesce((p_prefs ->> 'silencio_fim')::smallint, 8), f)
  on conflict (endpoint) do update set usuario = excluded.usuario, p256dh = excluded.p256dh, auth = excluded.auth,
    comentario = excluded.comentario, seguidor = excluded.seguidor, clube = excluded.clube, curtida = excluded.curtida,
    resposta = excluded.resposta, conjunto = excluded.conjunto, encontro = excluded.encontro, emprestimo = excluded.emprestimo,
    lembrete = excluded.lembrete, resumo = excluded.resumo, hora_lembrete = excluded.hora_lembrete, silencio = excluded.silencio,
    silencio_ini = excluded.silencio_ini, silencio_fim = excluded.silencio_fim, fuso = excluded.fuso;
end $$;
revoke all on function public.guardar_inscricao_v2(text, text, text, jsonb) from public, anon;
grant execute on function public.guardar_inscricao_v2(text, text, text, jsonb) to authenticated;

-- ───── envio: respeita o tipo escolhido e o horário de silêncio de cada celular ─────
drop function if exists public.enviar_aviso(uuid[], text, text, text, text);
create or replace function public.enviar_aviso(destinos uuid[], tipo text, titulo text, corpo text, url text, tag text default null, ignora_silencio boolean default false)
returns void language plpgsql security definer set search_path = public as $$
declare lista jsonb;
begin
  select jsonb_agg(jsonb_build_object('endpoint', a.endpoint, 'p256dh', a.p256dh, 'auth', a.auth)) into lista
  from avisos_inscricoes a
  where a.usuario = any(destinos)
    and coalesce((to_jsonb(a) ->> tipo)::boolean, false)
    and (ignora_silencio or not a.silencio or not (
      case when a.silencio_ini > a.silencio_fim
        then extract(hour from now() at time zone a.fuso) >= a.silencio_ini or extract(hour from now() at time zone a.fuso) < a.silencio_fim
        else extract(hour from now() at time zone a.fuso) >= a.silencio_ini and extract(hour from now() at time zone a.fuso) < a.silencio_fim
      end));
  if lista is null then return; end if;
  perform net.http_post(
    url := 'https://the-bookside.vercel.app/api/avisar',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-aviso-segredo', 'SEGREDO_DOS_AVISOS'),
    body := jsonb_build_object('inscricoes', lista, 'titulo', titulo, 'corpo', corpo, 'url', url, 'tag', coalesce(tag, tipo), 'tipo', tipo)
  );
exception when others then
  raise warning 'aviso não enviado: %', sqlerrm;
end $$;
revoke all on function public.enviar_aviso(uuid[], text, text, text, text, text, boolean) from public, anon, authenticated;

create or replace function public.usuario_de(quem uuid) returns text
language sql stable security definer set search_path = public as $$
  select usuario from perfis where id = quem;
$$;
revoke all on function public.usuario_de(uuid) from public, anon, authenticated;

-- ───── comentário e resposta ─────
create or replace function public.aviso_comentario() returns trigger language plpgsql security definer set search_path = public as $$
declare dono uuid; pai uuid;
begin
  select autor into dono from atividades where id = new.atividade_id;
  if new.resposta_a is not null then select autor into pai from comentarios where id = new.resposta_a; end if;
  if pai is not null and pai <> new.autor then
    perform enviar_aviso(array[pai], 'resposta', coalesce(nome_de(new.autor), 'alguém') || ' respondeu seu comentário', left(new.texto, 120), '/novidades', 'resposta-' || new.atividade_id);
  end if;
  if dono is not null and dono <> new.autor and dono is distinct from pai then
    perform enviar_aviso(array[dono], 'comentario', coalesce(nome_de(new.autor), 'alguém') || ' comentou', left(new.texto, 120), '/novidades', 'comentario-' || new.atividade_id);
  end if;
  return new;
end $$;

-- ───── curtidas ─────
create or replace function public.aviso_curtida() returns trigger language plpgsql security definer set search_path = public as $$
declare dono uuid;
begin
  select autor into dono from atividades where id = new.atividade_id;
  if dono is not null and dono <> new.autor then
    perform enviar_aviso(array[dono], 'curtida', coalesce(nome_de(new.autor), 'alguém') || ' curtiu sua atividade', null, '/novidades', 'curtida-' || new.atividade_id);
  end if;
  return new;
end $$;
drop trigger if exists aviso_curtida on public.curtidas;
create trigger aviso_curtida after insert on public.curtidas for each row execute function public.aviso_curtida();

create or replace function public.aviso_curtida_comentario() returns trigger language plpgsql security definer set search_path = public as $$
declare dono uuid;
begin
  select autor into dono from comentarios where id = new.comentario_id;
  if dono is not null and dono <> new.autor then
    perform enviar_aviso(array[dono], 'curtida', coalesce(nome_de(new.autor), 'alguém') || ' curtiu seu comentário', null, '/novidades', 'curtida-c-' || new.comentario_id);
  end if;
  return new;
end $$;
drop trigger if exists aviso_curtida_comentario on public.curtidas_comentarios;
create trigger aviso_curtida_comentario after insert on public.curtidas_comentarios for each row execute function public.aviso_curtida_comentario();

create or replace function public.aviso_curtida_estante() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.dono <> new.autor then
    perform enviar_aviso(array[new.dono], 'curtida', coalesce(nome_de(new.autor), 'alguém') || ' curtiu sua estante', null, '/perfil', 'curtida-e-' || new.estante);
  end if;
  return new;
end $$;
drop trigger if exists aviso_curtida_estante on public.curtidas_estantes;
create trigger aviso_curtida_estante after insert on public.curtidas_estantes for each row execute function public.aviso_curtida_estante();

-- ───── novo seguidor: abre o perfil de quem seguiu ─────
create or replace function public.aviso_seguidor() returns trigger language plpgsql security definer set search_path = public as $$
declare u text := usuario_de(new.seguidor);
begin
  perform enviar_aviso(array[new.seguido], 'seguidor', 'você tem um novo seguidor', coalesce(nome_de(new.seguidor), 'alguém') || ' começou a te seguir',
    case when u is not null then '/u/' || u else '/novidades' end, 'seguidor');
  return new;
end $$;

-- ───── leitura em conjunto ─────
create or replace function public.aviso_recado() returns trigger language plpgsql security definer set search_path = public as $$
declare gente uuid[]; titulo_livro text;
begin
  select array_agg(usuario_id) into gente from leitura_junta_pessoas where leitura_id = new.leitura_id and usuario_id <> new.autor;
  select coalesce(livro ->> 'titulo', 'a leitura') into titulo_livro from leituras_juntas where id = new.leitura_id;
  -- recado de quem está mais adiante pode ter spoiler: o texto não vai na notificação
  perform enviar_aviso(gente, 'conjunto', coalesce(nome_de(new.autor), 'alguém') || ' deixou um recado', 'na leitura de ' || titulo_livro, '/co-read/' || new.leitura_id, 'recado-' || new.leitura_id);
  return new;
end $$;
drop trigger if exists aviso_recado on public.leitura_junta_recados;
create trigger aviso_recado after insert on public.leitura_junta_recados for each row execute function public.aviso_recado();

create or replace function public.aviso_reacao_recado() returns trigger language plpgsql security definer set search_path = public as $$
declare dono uuid;
begin
  if new.recado_id is null then return new; end if;
  select autor into dono from leitura_junta_recados where id = new.recado_id;
  if dono is not null and dono <> new.autor then
    perform enviar_aviso(array[dono], 'conjunto', coalesce(nome_de(new.autor), 'alguém') || ' reagiu ao seu recado', null, '/co-read/' || new.leitura_id, 'reacao-' || new.leitura_id);
  end if;
  return new;
end $$;
drop trigger if exists aviso_reacao_recado on public.leitura_junta_reacoes;
create trigger aviso_reacao_recado after insert on public.leitura_junta_reacoes for each row execute function public.aviso_reacao_recado();

create or replace function public.aviso_entrou_leitura() returns trigger language plpgsql security definer set search_path = public as $$
declare dono uuid; titulo_livro text;
begin
  select criado_por, coalesce(livro ->> 'titulo', 'a leitura') into dono, titulo_livro from leituras_juntas where id = new.leitura_id;
  if dono is not null and dono <> new.usuario_id then
    perform enviar_aviso(array[dono], 'conjunto', coalesce(nome_de(new.usuario_id), 'alguém') || ' entrou na sua leitura', titulo_livro, '/co-read/' || new.leitura_id, 'entrou-' || new.leitura_id);
  end if;
  return new;
end $$;
drop trigger if exists aviso_entrou_leitura on public.leitura_junta_pessoas;
create trigger aviso_entrou_leitura after insert on public.leitura_junta_pessoas for each row execute function public.aviso_entrou_leitura();

-- ───── desafios ─────
create or replace function public.aviso_pedido_desafio() returns trigger language plpgsql security definer set search_path = public as $$
declare dono uuid; t text;
begin
  select criado_por, titulo into dono, t from desafios where id = new.desafio_id;
  if dono is not null and dono <> new.usuario_id then
    perform enviar_aviso(array[dono], 'conjunto', coalesce(nome_de(new.usuario_id), 'alguém') || ' quer entrar no desafio', t, '/desafios/' || new.desafio_id, 'pedido-' || new.desafio_id);
  end if;
  return new;
end $$;
drop trigger if exists aviso_pedido_desafio on public.desafio_solicitacoes;
create trigger aviso_pedido_desafio after insert on public.desafio_solicitacoes for each row execute function public.aviso_pedido_desafio();

create or replace function public.aviso_entrou_desafio() returns trigger language plpgsql security definer set search_path = public as $$
declare dono uuid; t text;
begin
  select criado_por, titulo into dono, t from desafios where id = new.desafio_id;
  if dono is not null and dono <> new.usuario_id then
    perform enviar_aviso(array[dono], 'conjunto', coalesce(nome_de(new.usuario_id), 'alguém') || ' entrou no seu desafio', t, '/desafios/' || new.desafio_id, 'entrou-d-' || new.desafio_id);
  end if;
  return new;
end $$;
drop trigger if exists aviso_entrou_desafio on public.desafio_participantes;
create trigger aviso_entrou_desafio after insert on public.desafio_participantes for each row execute function public.aviso_entrou_desafio();

-- ───── encontro marcado ─────
create or replace function public.aviso_encontro() returns trigger language plpgsql security definer set search_path = public as $$
declare gente uuid[]; clube text;
begin
  select array_agg(usuario_id) into gente from membros where clube_id = new.clube_id and usuario_id is distinct from new.criado_por;
  select nome into clube from clubes where id = new.clube_id;
  perform enviar_aviso(gente, 'encontro', clube, 'encontro marcado: ' || new.titulo || ' · ' || to_char(new.quando at time zone 'America/Fortaleza', 'DD/MM "às" HH24"h"MI'), '/clubes/' || new.clube_id, 'encontro-' || new.id);
  return new;
end $$;
drop trigger if exists aviso_encontro on public.encontros;
create trigger aviso_encontro after insert on public.encontros for each row execute function public.aviso_encontro();

-- ───── avisos de horário (rodam de hora em hora) ─────
create or replace function public.avisos_agendados() returns void language plpgsql security definer set search_path = public as $$
declare r record; n int; t text;
begin
  -- encontro amanhã (a janela de 1 hora faz cada encontro avisar uma vez só)
  for r in select e.id, e.titulo, e.clube_id, c.nome from encontros e join clubes c on c.id = e.clube_id
           where e.quando >= now() + interval '23 hours' and e.quando < now() + interval '24 hours' loop
    perform enviar_aviso((select array_agg(usuario_id) from membros where clube_id = r.clube_id), 'encontro', r.nome, 'amanhã: ' || r.titulo, '/clubes/' || r.clube_id, 'encontro-amanha-' || r.id);
  end loop;

  -- desafio termina amanhã, para quem ainda não concluiu (às 18h de Fortaleza)
  if extract(hour from now() at time zone 'America/Fortaleza') = 18 then
    for r in select d.id, d.titulo from desafios d where d.fim = (now() at time zone 'America/Fortaleza')::date + 1 loop
      perform enviar_aviso((select array_agg(usuario_id) from desafio_participantes where desafio_id = r.id and concluido_em is null), 'conjunto', 'o desafio termina amanhã', r.titulo, '/desafios/' || r.id, 'fim-' || r.id);
    end loop;
  end if;

  -- lembrete diário de leitura, na hora que a pessoa escolheu
  for r in select a.endpoint, a.usuario from avisos_inscricoes a
           where a.lembrete and extract(hour from now() at time zone a.fuso) = a.hora_lembrete
             and (a.ultimo_lembrete is null or a.ultimo_lembrete < (now() at time zone a.fuso)::date) loop
    update avisos_inscricoes set ultimo_lembrete = (now() at time zone fuso)::date where endpoint = r.endpoint;
    perform enviar_aviso(array[r.usuario], 'lembrete', 'hora de ler um pouquinho', 'abra o bookside e registre a leitura de hoje', '/inicio', 'lembrete', true);
  end loop;

  -- resumo semanal, domingo às 10h de cada pessoa
  for r in select a.endpoint, a.usuario from avisos_inscricoes a
           where a.resumo and extract(dow from now() at time zone a.fuso) = 0 and extract(hour from now() at time zone a.fuso) = 10
             and (a.ultimo_resumo is null or a.ultimo_resumo < (now() at time zone a.fuso)::date) loop
    update avisos_inscricoes set ultimo_resumo = (now() at time zone fuso)::date where endpoint = r.endpoint;
    select count(*), (array_agg(at.livro ->> 'titulo' order by at.criado_em desc))[1] into n, t
    from atividades at join seguidores s on s.seguido = at.autor and s.seguidor = r.usuario
    where at.tipo = 'terminou' and at.criado_em > now() - interval '7 days';
    if n > 0 then
      perform enviar_aviso(array[r.usuario], 'resumo', 'sua semana no bookside',
        case when n = 1 then '1 pessoa que você segue terminou um livro: ' || coalesce(t, '') else n || ' pessoas que você segue terminaram livros esta semana' end,
        '/novidades', 'resumo', true);
    end if;
  end loop;

  -- livro emprestado há 30 dias ou mais: um lembrete por semana, às segundas às 10h
  if extract(dow from now() at time zone 'America/Fortaleza') = 1 and extract(hour from now() at time zone 'America/Fortaleza') = 10 then
    for r in select p.id as usuario, count(*) as qtd, max((now() at time zone 'America/Fortaleza')::date - (l -> 'emprestado' ->> 'em')::date) as dias
             from perfis p, jsonb_array_elements(case when jsonb_typeof(p.dados -> 'livros') = 'array' then p.dados -> 'livros' else '[]'::jsonb end) l
             where jsonb_typeof(l -> 'emprestado') = 'object' and (l -> 'emprestado' ->> 'em') ~ '^\d{4}-\d{2}-\d{2}$'
               and (l -> 'emprestado' ->> 'em')::date <= (now() at time zone 'America/Fortaleza')::date - 30
             group by p.id loop
      perform enviar_aviso(array[r.usuario], 'emprestimo', case when r.qtd = 1 then 'um livro seu está fora de casa' else r.qtd || ' livros seus estão fora de casa' end,
        'o mais antigo saiu há ' || r.dias || ' dias', '/inicio', 'emprestimo');
    end loop;
  end if;
exception when others then
  raise warning 'avisos agendados: %', sqlerrm;
end $$;
revoke all on function public.avisos_agendados() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'avisos-agendados';
select cron.schedule('avisos-agendados', '0 * * * *', 'select public.avisos_agendados()');
