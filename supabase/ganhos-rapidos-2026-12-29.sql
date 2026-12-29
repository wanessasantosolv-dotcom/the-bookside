-- the bookside · menos pedidos ao banco (29/12/2026)
-- 1. O sininho passa a contar tudo em um pedido só (eram nove a cada checagem).
-- 2. Índices para buscas que hoje leem a tabela inteira.
-- Não muda nem apaga dados. Pode rodar mais de uma vez.
-- Precisa das funções novidades_conversa, novidades_coread e avisos_nas_minhas_resenhas, que já existem.

-- ───── sininho ─────
-- "security invoker": valem as mesmas regras de quem pode ver o quê, como nos nove pedidos de antes.
-- Os avisos de spoiler vão em lista, porque só o app sabe quais resenhas a pessoa já marcou.
create or replace function public.contar_novidades(p_desde timestamptz)
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with eu as materialized (select auth.uid() as uid)
  select jsonb_build_object(
    'total',
      (select count(*) from public.curtidas c join public.atividades a on a.id = c.atividade_id
        where a.autor = eu.uid and c.autor <> eu.uid and c.criado_em > p_desde)
    + (select count(*) from public.comentarios c join public.atividades a on a.id = c.atividade_id
        where a.autor = eu.uid and c.autor <> eu.uid and c.criado_em > p_desde)
    + (select count(*) from public.seguidores s where s.seguido = eu.uid and s.criado_em > p_desde)
    + (select count(*) from public.encontros e where e.criado_por <> eu.uid and e.criado_em > p_desde)
    + (select count(*) from public.reacoes_leituras r where r.dono = eu.uid and r.criado_em > p_desde)
    -- convite sem resposta continua contando, mesmo depois de visto
    + (select count(*) from public.leitura_junta_pessoas p where p.usuario_id = eu.uid and p.estado = 'convidada')
    + (select count(*) from public.novidades_conversa(p_desde, 1000))
    + (select count(*) from public.novidades_coread(p_desde, 1000)),
    'avisos',
      coalesce((select jsonb_agg(jsonb_build_object('livro_id', v.livro_id, 'quando', v.quando))
        from public.avisos_nas_minhas_resenhas() v where v.quando > p_desde), '[]'::jsonb)
  )
  from eu;
$$;
revoke all on function public.contar_novidades(timestamptz) from public, anon;
grant execute on function public.contar_novidades(timestamptz) to authenticated;

-- ───── índices ─────
create index if not exists seguidores_seguido on public.seguidores (seguido, criado_em desc);
create index if not exists membros_usuario on public.membros (usuario_id);
create index if not exists curtidas_autor on public.curtidas (autor, criado_em desc);
create index if not exists comentarios_autor on public.comentarios (autor, criado_em desc);
create index if not exists encontros_clube on public.encontros (clube_id, quando);
create index if not exists encontros_recentes on public.encontros (criado_em desc);
create index if not exists leitura_junta_pessoas_usuario on public.leitura_junta_pessoas (usuario_id, estado);
create index if not exists leitura_junta_recados_leitura on public.leitura_junta_recados (leitura_id, criado_em);
create index if not exists fichas_autor on public.fichas (autor, criado_em desc);
create index if not exists desafio_participantes_usuario on public.desafio_participantes (usuario_id);
create index if not exists desafios_clube on public.desafios (clube_id);
create index if not exists clube_convites_convidada on public.clube_convites (convidada);

notify pgrst, 'reload schema';
