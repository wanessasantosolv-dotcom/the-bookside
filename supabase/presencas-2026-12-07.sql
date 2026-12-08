-- Confirmação de presença nos encontros do clube (vou / talvez / não vou).
-- Só adiciona; não mexe em nada que já existe. Pode rodar mais de uma vez.

create table if not exists public.presencas (
  encontro_id uuid not null references public.encontros (id) on delete cascade,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  resposta text not null check (resposta in ('vou', 'talvez', 'nao')),
  atualizado_em timestamptz not null default now(),
  primary key (encontro_id, usuario_id)
);

alter table public.presencas enable row level security;

-- quem é do clube vê as respostas de todo mundo
drop policy if exists "membros veem presencas" on public.presencas;
create policy "membros veem presencas" on public.presencas for select to authenticated
  using (exists (select 1 from public.encontros e where e.id = encontro_id and public.e_membro(e.clube_id)));

-- cada pessoa responde por si, só em encontros do próprio clube
drop policy if exists "responder presenca" on public.presencas;
create policy "responder presenca" on public.presencas for insert to authenticated
  with check (usuario_id = auth.uid() and exists (select 1 from public.encontros e where e.id = encontro_id and public.e_membro(e.clube_id)));

drop policy if exists "mudar presenca" on public.presencas;
create policy "mudar presenca" on public.presencas for update to authenticated
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());

drop policy if exists "apagar presenca" on public.presencas;
create policy "apagar presenca" on public.presencas for delete to authenticated
  using (usuario_id = auth.uid());

-- Qual ficha o clube pede no fim da leitura: 'rapida' (nota e frase) ou 'completa'.
alter table public.clubes add column if not exists ficha text check (ficha in ('rapida', 'completa'));
