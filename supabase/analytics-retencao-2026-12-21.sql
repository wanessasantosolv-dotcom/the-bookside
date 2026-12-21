-- Remoção automática de eventos com mais de 90 dias, diariamente às 04h UTC.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('bookside-analytics-retencao', '0 4 * * *',
  $$delete from public.analytics_eventos where criado_em < now() - interval '90 days'$$);
