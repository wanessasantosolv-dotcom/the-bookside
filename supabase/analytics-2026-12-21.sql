-- Telemetria mínima de primeira parte. Nenhum acesso de leitura pelo aplicativo.
create table public.analytics_eventos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users(id) on delete cascade,
  sessao_id uuid not null,
  evento text not null check (evento in ('session_start','page_view','active_time','onboarding_start','onboarding_complete','frontend_error')),
  tela text not null check (tela in ('inicio','estantes','livro','buscar','descobrir','comunidade','atividade','clubes','juntos','co-read','foco','perfil','pessoas','u','autor','avaliar','caderno','journal','listas','desafios','conquistas','nas-entrelinhas','teste','match','numeros','retrospectivas','revista','amigos-lendo','configuracoes','criar-perfil','bem-vinda','primeiros-passos','novidades','privacidade')),
  plataforma text not null check (plataforma in ('ios','android','desktop','outro')),
  segundos smallint not null default 0 check ((evento='active_time' and segundos between 1 and 30) or (evento<>'active_time' and segundos=0)),
  criado_em timestamptz not null default now()
);
alter table public.analytics_eventos enable row level security;
revoke all on public.analytics_eventos from public, anon, authenticated;
grant insert (usuario_id,sessao_id,evento,tela,plataforma,segundos) on public.analytics_eventos to authenticated;
create policy analytics_insert_proprio on public.analytics_eventos for insert to authenticated
  with check ((select auth.uid())=usuario_id);
create index analytics_eventos_criado_em_idx on public.analytics_eventos(criado_em);
create index analytics_eventos_usuario_idx on public.analytics_eventos(usuario_id);
