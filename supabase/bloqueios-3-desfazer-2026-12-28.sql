-- desfaz as regras da etapa 2 do bloqueio (as tabelas silenciados e denuncias ficam, com os dados)
drop policy if exists "sem bloqueados (ver)" on public.atividades;
drop policy if exists "sem bloqueados (ver)" on public.curtidas;
drop policy if exists "sem bloqueados (curtir)" on public.curtidas;
drop policy if exists "sem bloqueados (ver)" on public.curtidas_comentarios;
drop policy if exists "sem bloqueados (curtir)" on public.curtidas_comentarios;
drop policy if exists "sem bloqueados (ver)" on public.curtidas_estantes;
drop policy if exists "sem bloqueados (curtir)" on public.curtidas_estantes;
