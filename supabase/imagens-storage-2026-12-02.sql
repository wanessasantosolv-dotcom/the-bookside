-- the bookside · imagens no Storage (02/12/2026)
-- Bucket público "imagens": cada conta envia só para a própria pasta (<id da conta>/arquivo).
-- Leitura pública (fotos e capas já eram públicas pelo perfil). Pode rodar mais de uma vez.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imagens', 'imagens', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "imagens: leitura pública" on storage.objects;
create policy "imagens: leitura pública" on storage.objects for select
  using (bucket_id = 'imagens');

drop policy if exists "imagens: envio na própria pasta" on storage.objects;
create policy "imagens: envio na própria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'imagens' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "imagens: troca na própria pasta" on storage.objects;
create policy "imagens: troca na própria pasta" on storage.objects for update to authenticated
  using (bucket_id = 'imagens' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "imagens: remoção na própria pasta" on storage.objects;
create policy "imagens: remoção na própria pasta" on storage.objects for delete to authenticated
  using (bucket_id = 'imagens' and (storage.foldername(name))[1] = auth.uid()::text);

select id, public, file_size_limit from storage.buckets where id = 'imagens';
