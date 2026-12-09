-- Curtidas nas estantes públicas. Registro da tabela como está em produção (09/12/2026).
-- Rode depois do perfil público (banco-completo.sql). Pode rodar mais de uma vez.
create table if not exists public.curtidas_estantes (
  dono uuid not null references auth.users (id) on delete cascade,
  estante text not null,
  autor uuid not null references auth.users (id) on delete cascade,
  primary key (dono, estante, autor)
);
alter table public.curtidas_estantes enable row level security;
grant select, insert, delete on public.curtidas_estantes to authenticated;

-- só se vê curtida de estante que continua pública
drop policy if exists "leitura" on public.curtidas_estantes;
create policy "leitura" on public.curtidas_estantes for select to authenticated
  using (exists (select 1 from public.perfis_publicos p where p.id = curtidas_estantes.dono
    and (p.dados -> 'estantesProprias') @> jsonb_build_array(jsonb_build_object('id', curtidas_estantes.estante, 'publica', true))));

drop policy if exists "inserir" on public.curtidas_estantes;
create policy "inserir" on public.curtidas_estantes for insert to authenticated
  with check (autor = (select auth.uid()) and exists (select 1 from public.perfis_publicos p where p.id = curtidas_estantes.dono
    and (p.dados -> 'estantesProprias') @> jsonb_build_array(jsonb_build_object('id', curtidas_estantes.estante, 'publica', true))));

drop policy if exists "excluir" on public.curtidas_estantes;
create policy "excluir" on public.curtidas_estantes for delete to authenticated
  using (autor = (select auth.uid()));
notify pgrst, 'reload schema';
