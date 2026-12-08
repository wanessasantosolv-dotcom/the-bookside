-- the bookside · conversa do clube (02/12/2026)
-- Página e sorteio das mensagens do clube em colunas próprias.
-- Só acrescenta colunas e passa as marcações antigas do texto para elas. Pode rodar mais de uma vez.

alter table public.atividades add column if not exists pagina integer;
alter table public.atividades add column if not exists sorteio jsonb;

do $$ begin
  alter table public.atividades add constraint atividades_pagina_positiva check (pagina is null or pagina > 0);
exception when duplicate_object then null; end $$;

-- mensagens antigas: "[p:85] texto" → pagina = 85, texto = "texto"
update public.atividades
   set pagina = substring(texto from '^\[p:(\d+)\]')::int,
       texto  = nullif(regexp_replace(texto, '^\[p:\d+\]\s*', ''), '')
 where tipo = 'clube' and texto ~ '^\[p:\d+\]';

-- sorteios antigos: "[sorteio:a,b,c|b] …" → sorteio = {"ids":[a,b,c],"escolhido":"b"}
update public.atividades
   set sorteio = jsonb_build_object(
         'ids', to_jsonb(string_to_array(substring(texto from '^\[sorteio:([^|\]]*)\|'), ',')),
         'escolhido', substring(texto from '^\[sorteio:[^|\]]*\|([^\]]*)\]')
       ),
       texto = nullif(regexp_replace(texto, '^\[sorteio:[^\]]*\]\s*', ''), '')
 where tipo = 'clube' and texto ~ '^\[sorteio:';

-- conferência
select count(*) filter (where pagina is not null) as mensagens_com_pagina,
       count(*) filter (where sorteio is not null) as sorteios
  from public.atividades where tipo = 'clube';
