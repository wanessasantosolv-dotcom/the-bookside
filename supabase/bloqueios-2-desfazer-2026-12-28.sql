-- desfaz a etapa 1 do bloqueio de verdade (volta ao que era antes). Depois, rode de novo privacidade-emprestimo-2026-12-23.sql para o perfil público voltar ao normal.
drop policy if exists "sem bloqueados (ver)" on public.comentarios;
drop policy if exists "sem bloqueados (comentar)" on public.comentarios;
