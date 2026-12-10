-- reações com emoji nos recados do clube (rode no SQL Editor do Supabase; pode rodar de novo)
alter table public.curtidas add column if not exists emoji text not null default '♥';
alter table public.curtidas drop constraint if exists curtidas_emoji_valido;
alter table public.curtidas add constraint curtidas_emoji_valido check (emoji in ('♥', '😭', '😂', '😮', '🔥'));
