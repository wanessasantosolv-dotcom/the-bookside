-- the bookside · bloqueio de verdade, etapa 2: publicações e curtidas, mais "silenciar" e "denunciar" (28/12/2026)
-- Rode DEPOIS de bloqueios-2026-12-28.sql e bloqueios-2-2026-12-28.sql. Pode rodar mais de uma vez; roda numa transação.
-- Para desfazer a parte das regras: bloqueios-3-desfazer-2026-12-28.sql.
begin;

-- quem é a autora de uma publicação ou comentário, mesmo quando ela está escondida de você
-- (as regras de curtir e comentar precisam disso; sem isso, a publicação escondida "não existiria" para a regra)
create or replace function public.autor_da_atividade(p_id uuid) returns uuid
language sql stable security definer set search_path = public as $$ select autor from public.atividades where id = p_id $$;
create or replace function public.autor_do_comentario(p_id uuid) returns uuid
language sql stable security definer set search_path = public as $$ select autor from public.comentarios where id = p_id $$;
revoke all on function public.autor_da_atividade(uuid), public.autor_do_comentario(uuid) from public, anon;
grant execute on function public.autor_da_atividade(uuid), public.autor_do_comentario(uuid) to authenticated;

-- comentar: refaz a regra da etapa 1 com a função acima
drop policy if exists "sem bloqueados (comentar)" on public.comentarios;
create policy "sem bloqueados (comentar)" on public.comentarios as restrictive for insert to authenticated
  with check (not public.bloqueio_entre(public.autor_da_atividade(atividade_id), auth.uid()));

-- publicações: quem tem bloqueio com você não aparece no seu feed, nem você no dele
drop policy if exists "sem bloqueados (ver)" on public.atividades;
create policy "sem bloqueados (ver)" on public.atividades as restrictive for select to authenticated
  using (not public.bloqueio_entre(autor, auth.uid()));

-- curtidas e reações
drop policy if exists "sem bloqueados (ver)" on public.curtidas;
create policy "sem bloqueados (ver)" on public.curtidas as restrictive for select to authenticated
  using (not public.bloqueio_entre(autor, auth.uid()));
drop policy if exists "sem bloqueados (curtir)" on public.curtidas;
create policy "sem bloqueados (curtir)" on public.curtidas as restrictive for insert to authenticated
  with check (not public.bloqueio_entre(public.autor_da_atividade(atividade_id), auth.uid()));

drop policy if exists "sem bloqueados (ver)" on public.curtidas_comentarios;
create policy "sem bloqueados (ver)" on public.curtidas_comentarios as restrictive for select to authenticated
  using (not public.bloqueio_entre(autor, auth.uid()));
drop policy if exists "sem bloqueados (curtir)" on public.curtidas_comentarios;
create policy "sem bloqueados (curtir)" on public.curtidas_comentarios as restrictive for insert to authenticated
  with check (not public.bloqueio_entre(public.autor_do_comentario(comentario_id), auth.uid()));

drop policy if exists "sem bloqueados (ver)" on public.curtidas_estantes;
create policy "sem bloqueados (ver)" on public.curtidas_estantes as restrictive for select to authenticated
  using (not public.bloqueio_entre(autor, auth.uid()) and not public.bloqueio_entre(dono, auth.uid()));
drop policy if exists "sem bloqueados (curtir)" on public.curtidas_estantes;
create policy "sem bloqueados (curtir)" on public.curtidas_estantes as restrictive for insert to authenticated
  with check (not public.bloqueio_entre(dono, auth.uid()));

-- silenciar: some do seu feed, sem a pessoa saber e sem desfazer o seguir
create table if not exists public.silenciados (
  autor uuid not null references auth.users (id) on delete cascade default auth.uid(),
  silenciado uuid not null references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (autor, silenciado),
  check (autor <> silenciado)
);
alter table public.silenciados enable row level security;
drop policy if exists "ver meus silenciados" on public.silenciados;
create policy "ver meus silenciados" on public.silenciados for select to authenticated using (autor = auth.uid());
drop policy if exists "silenciar" on public.silenciados;
create policy "silenciar" on public.silenciados for insert to authenticated with check (autor = auth.uid());
drop policy if exists "reativar" on public.silenciados;
create policy "reativar" on public.silenciados for delete to authenticated using (autor = auth.uid());

-- denunciar: só quem denunciou vê a própria denúncia; você lê todas no Table Editor do Supabase (tabela denuncias)
create table if not exists public.denuncias (
  id uuid primary key default gen_random_uuid(),
  autor uuid not null references auth.users (id) on delete cascade default auth.uid(),
  denunciado uuid not null references auth.users (id) on delete cascade,
  motivo text not null check (motivo in ('spam', 'assedio', 'falso', 'improprio', 'outro')),
  detalhe text check (char_length(detalhe) <= 1000),
  resolvida boolean not null default false,
  criado_em timestamptz not null default now(),
  check (autor <> denunciado)
);
create index if not exists denuncias_recentes on public.denuncias (criado_em desc);
alter table public.denuncias enable row level security;
drop policy if exists "ver minhas denuncias" on public.denuncias;
create policy "ver minhas denuncias" on public.denuncias for select to authenticated using (autor = auth.uid());
drop policy if exists "denunciar" on public.denuncias;
create policy "denunciar" on public.denuncias for insert to authenticated with check (autor = auth.uid());

notify pgrst, 'reload schema';
commit;
