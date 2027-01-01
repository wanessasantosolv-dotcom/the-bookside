-- the bookside · textos dos avisos mais diretos (31/12/2026). Rode inteiro no SQL Editor do Supabase.
-- Pode rodar mais de uma vez. Não precisa trocar nenhum valor: o envio e o segredo continuam como estão.
-- Também corrige o convite de ler junto: agora avisa quem foi convidado, e quem criou só fica sabendo quando a pessoa aceita.
begin;

-- ───── pedaços de texto que se repetem ─────
create or replace function public.hora_curta(quando timestamptz) returns text language sql stable set search_path = public as $$
  select replace(to_char(quando at time zone 'America/Fortaleza', 'FMHH24"h"MI'), 'h00', 'h');
$$;
create or replace function public.trecho_do_aviso(texto text) returns text language sql immutable set search_path = public as $$
  select case when coalesce(btrim(texto), '') = '' then null
    when char_length(btrim(texto)) > 110 then '“' || btrim(left(btrim(texto), 110)) || '…”' else '“' || btrim(texto) || '”' end;
$$;
revoke all on function public.hora_curta(timestamptz) from public, anon, authenticated;
revoke all on function public.trecho_do_aviso(text) from public, anon, authenticated;

-- ───── comentário e resposta ─────
create or replace function public.aviso_comentario() returns trigger language plpgsql security definer set search_path = public as $$
declare dono uuid; pai uuid; quem text := coalesce(nome_de(new.autor), 'alguém');
begin
  select autor into dono from atividades where id = new.atividade_id;
  if new.resposta_a is not null then select autor into pai from comentarios where id = new.resposta_a; end if;
  if pai is not null and pai <> new.autor then
    perform enviar_aviso(array[pai], 'resposta', quem || ' respondeu você', trecho_do_aviso(new.texto), '/novidades', 'resposta-' || new.atividade_id);
  end if;
  if dono is not null and dono <> new.autor and dono is distinct from pai then
    perform enviar_aviso(array[dono], 'comentario', quem || ' comentou', trecho_do_aviso(new.texto), '/novidades', 'comentario-' || new.atividade_id);
  end if;
  return new;
end $$;

-- ───── curtidas: dizem no quê, e várias na mesma publicação viram um aviso só ─────
create or replace function public.aviso_curtida() returns trigger language plpgsql security definer set search_path = public as $$
declare a atividades%rowtype; n int; oque text;
begin
  select * into a from atividades where id = new.atividade_id;
  if a.id is null or a.autor = new.autor then return new; end if;
  select count(distinct autor) into n from curtidas where atividade_id = a.id and autor <> a.autor;
  oque := case
    when a.tipo in ('avaliou', 'ficha') then case when coalesce(btrim(a.texto), '') <> '' then 'sua resenha' else 'sua nota' end
    when a.tipo = 'trecho' then 'seu trecho'
    when a.tipo in ('post', 'clube') then 'sua publicação'
    else 'sua leitura' end;
  perform enviar_aviso(array[a.autor], 'curtida',
    case when n > 1 then n || ' curtidas n' || case when oque like 'seu%' then 'o ' else 'a ' end || oque else coalesce(nome_de(new.autor), 'alguém') || ' curtiu ' || oque end,
    nullif(btrim(a.livro ->> 'titulo'), ''), '/novidades', 'curtida-' || a.id);
  return new;
end $$;

create or replace function public.aviso_curtida_comentario() returns trigger language plpgsql security definer set search_path = public as $$
declare c comentarios%rowtype;
begin
  select * into c from comentarios where id = new.comentario_id;
  if c.id is not null and c.autor <> new.autor then
    perform enviar_aviso(array[c.autor], 'curtida', coalesce(nome_de(new.autor), 'alguém') || ' curtiu seu comentário', trecho_do_aviso(c.texto), '/novidades', 'curtida-c-' || c.id);
  end if;
  return new;
end $$;

-- ───── novo seguidor ─────
create or replace function public.aviso_seguidor() returns trigger language plpgsql security definer set search_path = public as $$
declare u text := usuario_de(new.seguidor); quem text := coalesce(nome_de(new.seguidor), 'alguém');
begin
  perform enviar_aviso(array[new.seguido], 'seguidor', quem || ' agora segue você', 'toque para ver a estante de ' || quem,
    case when u is not null then '/u/' || u else '/novidades' end, 'seguidor-' || new.seguidor);
  return new;
end $$;

-- ───── ler junto ─────
create or replace function public.aviso_recado() returns trigger language plpgsql security definer set search_path = public as $$
declare gente uuid[]; t text;
begin
  select array_agg(usuario_id) into gente from leitura_junta_pessoas where leitura_id = new.leitura_id and usuario_id <> new.autor and estado <> 'convidada';
  select coalesce(livro ->> 'titulo', 'a leitura') into t from leituras_juntas where id = new.leitura_id;
  -- recado de quem está mais adiante pode ter spoiler: o texto não vai no aviso, só a página
  perform enviar_aviso(gente, 'conjunto', coalesce(nome_de(new.autor), 'alguém') || ' deixou um recado',
    t || case when new.pagina > 0 then ', página ' || new.pagina else '' end, '/co-read/' || new.leitura_id, 'recado-' || new.leitura_id);
  return new;
end $$;

create or replace function public.aviso_reacao_recado() returns trigger language plpgsql security definer set search_path = public as $$
declare dono uuid; t text;
begin
  if new.recado_id is null then return new; end if;
  select autor into dono from leitura_junta_recados where id = new.recado_id;
  if dono is not null and dono <> new.autor then
    select livro ->> 'titulo' into t from leituras_juntas where id = new.leitura_id;
    perform enviar_aviso(array[dono], 'conjunto', coalesce(nome_de(new.autor), 'alguém') || ' reagiu ao seu recado', t, '/co-read/' || new.leitura_id, 'reacao-' || new.leitura_id);
  end if;
  return new;
end $$;

create or replace function public.aviso_entrou_leitura() returns trigger language plpgsql security definer set search_path = public as $$
declare l leituras_juntas%rowtype; t text; meses text[] := array['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
begin
  select * into l from leituras_juntas where id = new.leitura_id;
  if l.id is null then return new; end if;
  t := coalesce(l.livro ->> 'titulo', 'um livro');
  if new.estado = 'convidada' then
    -- o convite vai para quem foi chamado
    if tg_op = 'INSERT' and new.usuario_id is distinct from coalesce(new.convidada_por, l.criado_por) then
      perform enviar_aviso(array[new.usuario_id], 'conjunto', coalesce(nome_de(coalesce(new.convidada_por, l.criado_por)), 'alguém') || ' te convidou para ler junto',
        t || case when l.prazo is not null then ', até ' || extract(day from l.prazo)::int || ' de ' || meses[extract(month from l.prazo)::int] else '' end,
        '/co-read/' || l.id, 'convite-' || l.id);
    end if;
    return new;
  end if;
  -- entrou de verdade: sem convite, ou aceitando o convite (pausar e voltar não conta)
  if tg_op = 'UPDATE' and old.estado is distinct from 'convidada' then return new; end if;
  if l.criado_por is not null and l.criado_por <> new.usuario_id then
    perform enviar_aviso(array[l.criado_por], 'conjunto', coalesce(nome_de(new.usuario_id), 'alguém') || ' entrou na sua leitura', t, '/co-read/' || l.id, 'entrou-' || l.id);
  end if;
  return new;
end $$;
drop trigger if exists aviso_entrou_leitura on public.leitura_junta_pessoas;
create trigger aviso_entrou_leitura after insert or update of estado on public.leitura_junta_pessoas for each row execute function public.aviso_entrou_leitura();

-- ───── clube ─────
create or replace function public.aviso_clube() returns trigger language plpgsql security definer set search_path = public as $$
declare gente uuid[]; clube text; t text; dia date; hoje date := (now() at time zone 'America/Fortaleza')::date;
begin
  if new.estado = 'sugerido' and tg_op = 'INSERT' then null;
  elsif new.estado = 'lendo' and (tg_op = 'INSERT' or old.estado is distinct from 'lendo') then null;
  else return new;
  end if;
  select array_agg(usuario_id) into gente from membros where clube_id = new.clube_id and usuario_id is distinct from auth.uid();
  select nome into clube from clubes where id = new.clube_id;
  t := coalesce(new.livro ->> 'titulo', 'um livro');
  if new.estado = 'lendo' then
    dia := (new.iniciado_em at time zone 'America/Fortaleza')::date;
    perform enviar_aviso(gente, 'clube', clube || ': próxima leitura',
      case when dia > hoje then 'começa em ' || to_char(dia, 'DD/MM') || ': ' when dia < hoje then 'já começou: ' else 'começa hoje: ' end || t,
      '/clubes/' || new.clube_id, 'clube-leitura-' || new.clube_id);
  else
    perform enviar_aviso(gente, 'clube', clube || ': nova sugestão', coalesce(nome_de(new.sugerido_por), 'alguém') || ' quer ler ' || t,
      '/clubes/' || new.clube_id || '/estante', 'clube-sugestao-' || new.clube_id);
  end if;
  return new;
end $$;

create or replace function public.aviso_encontro() returns trigger language plpgsql security definer set search_path = public as $$
declare gente uuid[]; clube text;
begin
  select array_agg(usuario_id) into gente from membros where clube_id = new.clube_id and usuario_id is distinct from new.criado_por;
  select nome into clube from clubes where id = new.clube_id;
  perform enviar_aviso(gente, 'encontro', clube || ': encontro marcado', new.titulo || ', ' || to_char(new.quando at time zone 'America/Fortaleza', 'DD/MM') || ' às ' || hora_curta(new.quando),
    '/clubes/' || new.clube_id, 'encontro-' || new.id);
  return new;
end $$;

create or replace function public.convidar_para_clube(p_clube uuid, p_pessoas uuid[]) returns int
language plpgsql security definer set search_path = public as $$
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
    perform public.enviar_aviso(novos, 'conjunto', coalesce(nome_de(auth.uid()), 'alguém') || ' te convidou para um clube', c.nome, '/juntos', 'clube-convite-' || p_clube::text, false);
  end if;
  return coalesce(array_length(novos, 1), 0);
end $$;

-- ───── avisos de horário (o agendamento de hora em hora continua o mesmo) ─────
create or replace function public.avisos_agendados() returns void language plpgsql security definer set search_path = public as $$
declare r record; n int; t text;
begin
  -- encontro amanhã (a janela de 1 hora faz cada encontro avisar uma vez só)
  for r in select e.id, e.titulo, e.clube_id, e.quando, c.nome from encontros e join clubes c on c.id = e.clube_id
           where e.quando >= now() + interval '23 hours' and e.quando < now() + interval '24 hours' loop
    perform enviar_aviso((select array_agg(usuario_id) from membros where clube_id = r.clube_id), 'encontro', r.nome || ': encontro amanhã', r.titulo || ', às ' || public.hora_curta(r.quando), '/clubes/' || r.clube_id, 'encontro-amanha-' || r.id);
  end loop;

  -- desafio termina amanhã, para quem ainda não concluiu (às 18h de Fortaleza)
  if extract(hour from now() at time zone 'America/Fortaleza') = 18 then
    for r in select d.id, d.titulo from desafios d where d.fim = (now() at time zone 'America/Fortaleza')::date + 1 loop
      perform enviar_aviso((select array_agg(usuario_id) from desafio_participantes where desafio_id = r.id and concluido_em is null), 'conjunto', 'último dia amanhã', 'o desafio ' || r.titulo || ' está acabando', '/desafios/' || r.id, 'fim-' || r.id);
    end loop;
  end if;

  -- lembrete diário de leitura, na hora que a pessoa escolheu
  for r in select a.endpoint, a.usuario from avisos_inscricoes a
           where a.lembrete and extract(hour from now() at time zone a.fuso) = a.hora_lembrete
             and (a.ultimo_lembrete is null or a.ultimo_lembrete < (now() at time zone a.fuso)::date) loop
    update avisos_inscricoes set ultimo_lembrete = (now() at time zone fuso)::date where endpoint = r.endpoint;
    perform enviar_aviso(array[r.usuario], 'lembrete', 'hora de ler', 'uma página já conta', '/inicio', 'lembrete', true);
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
        case when n = 1 then 'alguém que você segue terminou ' || coalesce(t, 'um livro') else n || ' livros terminados por quem você segue' end,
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

commit;
