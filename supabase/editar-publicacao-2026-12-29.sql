-- the bookside · cada pessoa pode atualizar a própria publicação (29/12/2026)
-- Mudar a nota ou escrever a resenha depois passa a completar a publicação que já existe,
-- com as curtidas e os comentários dela, em vez de criar outra igual.
-- Não apaga nem altera dado nenhum. Pode rodar mais de uma vez.
begin;
drop policy if exists "editar a própria atividade" on public.atividades;
create policy "editar a própria atividade" on public.atividades for update to authenticated
  using (autor = auth.uid())
  with check (autor = auth.uid() and (clube_id is null or public.e_membro(clube_id)));
grant update on public.atividades to authenticated;
notify pgrst, 'reload schema';
commit;
