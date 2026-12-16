-- Uma escolha imutável por conta e dia, compartilhada entre os dispositivos.
create table public.curiosidades_diarias (
  usuario_id uuid not null references auth.users(id) on delete cascade,
  dia integer not null check (dia >= 0),
  contexto text not null default '',
  escolha jsonb not null check (
    jsonb_typeof(escolha) = 'object'
    and escolha ?& array['texto','rotulo','fonte','livro','link']
    and jsonb_typeof(escolha->'texto') = 'string'
    and jsonb_typeof(escolha->'rotulo') = 'string'
    and jsonb_typeof(escolha->'fonte') = 'string'
    and jsonb_typeof(escolha->'livro') in ('string','null')
    and jsonb_typeof(escolha->'link') in ('string','null')
  ),
  criado_em timestamptz not null default now(),
  primary key (usuario_id, dia)
);
alter table public.curiosidades_diarias enable row level security;
revoke all on public.curiosidades_diarias from public, anon, authenticated;
grant select, insert on public.curiosidades_diarias to authenticated;
create policy "ler curiosidades da propria conta" on public.curiosidades_diarias
  for select to authenticated using ((select auth.uid()) = usuario_id);
create policy "registrar curiosidades da propria conta" on public.curiosidades_diarias
  for insert to authenticated with check ((select auth.uid()) = usuario_id);
