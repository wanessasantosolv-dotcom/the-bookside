-- libera mais emojis nas reações dos recados (rode no SQL Editor do Supabase; pode rodar de novo)
alter table public.curtidas drop constraint if exists curtidas_emoji_valido;
alter table public.curtidas add constraint curtidas_emoji_valido check (char_length(emoji) between 1 and 8);
