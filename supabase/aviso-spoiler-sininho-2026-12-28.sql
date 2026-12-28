-- O sininho conta para quem escreveu que um leitor avisou de spoiler. Pode rodar mais de uma vez.
-- Precisa do avisos-spoiler-2026-12-28.sql, que já foi rodado. Nunca diz quem avisou.
create or replace function public.avisos_nas_minhas_resenhas()
returns table (livro_id text, quando timestamptz)
language sql stable security definer set search_path = public as $$
  select a.livro_id, min(a.criado_em)
  from public.avisos_spoiler a
  where a.autor = auth.uid() and a.quem <> auth.uid()
  group by a.livro_id
$$;
revoke all on function public.avisos_nas_minhas_resenhas() from anon, public;
grant execute on function public.avisos_nas_minhas_resenhas() to authenticated;
notify pgrst, 'reload schema';
