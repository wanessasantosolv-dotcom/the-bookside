-- Auditoria pré-lançamento, fase 1: projeção pública e privilégios mínimos.
-- A view é intencionalmente uma projeção dos perfis privados: NÃO conceder SELECT
-- da tabela perfis a outros usuários para resolver o alerta do advisor.
-- SECURITY BARRIER + allowlist, sem campos de empréstimo, foco ou anotações.
create or replace view public.perfis_publicos with (security_barrier = true) as
select p.id, p.usuario, p.nome, p.dados ->> 'foto' as foto,
  (
    select coalesce(jsonb_object_agg(campo, p.dados -> campo), '{}'::jsonb)
    from unnest(array[
      'capa', 'capaImagem', 'capaPosY', 'frase', 'meta', 'tema', 'estante', 'gostos',
      'favoritos', 'cartaLiteraria', 'ligaPessoal', 'resenhaFixada', 'citacaoPerfil',
      'estiloEstante', 'decoracao', 'temaApp', 'perfilSegueApp'
    ]) as campos(campo)
    where p.dados ? campo
  ) || jsonb_build_object(
    'estantesProprias', (
      select coalesce(jsonb_agg(
        (select coalesce(jsonb_object_agg(k,e->k),'{}'::jsonb) from unnest(array['id','nome','cor','publica','criadaEm','descricao','ordem']) k where e ? k)
        || jsonb_build_object('livros', (select coalesce(jsonb_agg(
          (select coalesce(jsonb_object_agg(k,item->k),'{}'::jsonb) from unnest(array['id','titulo','autor','capa','paginas','adicionadoEm']) k where item ? k) order by ord),'[]'::jsonb)
          from jsonb_array_elements(case when jsonb_typeof(e->'livros')='array' then e->'livros' else '[]'::jsonb end)
            with ordinality as itens(item,ord) where jsonb_typeof(item)='object')) order by pos), '[]'::jsonb)
      from jsonb_array_elements(case when jsonb_typeof(p.dados -> 'estantesProprias') = 'array'
        then p.dados -> 'estantesProprias' else '[]'::jsonb end) with ordinality as listas(e, pos)
      where jsonb_typeof(e)='object' and e ->> 'publica' = 'true'
    ),
    'livros', (
      select coalesce(jsonb_agg(
        (select coalesce(jsonb_object_agg(k,l->k),'{}'::jsonb)
          from unnest(array['id','idsAlternativos','titulo','autor','sinopse','status','formato','capa',
            'genero','categorias','classificacao','autoriaPais','autoriaGenero','adicionadoEm','paginas','ano',
            'paginaAtual','unidadeProgresso','capituloAtual','totalCapitulos','minutosOuvidos','duracaoAudio',
            'percentualAtual','iniciadoEm','lidoEm','lidoSoAno','lidoSoMes','nota','reacao','possuido','amei',
            'notas','resenha','personagem','sensacoes','recomendaria','releria','resenhaSpoiler','naoAplica',
            'citacao','soNaLista']) k where l ? k)
        || jsonb_build_object('releituras',(
          select coalesce(jsonb_agg((select coalesce(jsonb_object_agg(k,r->k),'{}'::jsonb)
            from unnest(array['iniciadoEm','lidoEm','lidoSoAno','lidoSoMes','nota','formato']) k where r ? k) order by ord),'[]'::jsonb)
          from jsonb_array_elements(case when jsonb_typeof(l->'releituras')='array' then l->'releituras' else '[]'::jsonb end)
            with ordinality as rel(r,ord) where jsonb_typeof(r)='object'
        )) || jsonb_build_object('estantes', (
          select coalesce(jsonb_agg(ref), '[]'::jsonb)
          from jsonb_array_elements_text(case when jsonb_typeof(l -> 'estantes') = 'array'
            then l -> 'estantes' else '[]'::jsonb end) as refs(ref)
          where exists (
            select 1 from jsonb_array_elements(case when jsonb_typeof(p.dados -> 'estantesProprias') = 'array'
              then p.dados -> 'estantesProprias' else '[]'::jsonb end) as e
            where e ->> 'publica' = 'true' and e ->> 'id' = ref
          )
        )) order by pos
      ), '[]'::jsonb)
      from jsonb_array_elements(case when jsonb_typeof(p.dados -> 'livros') = 'array'
        then p.dados -> 'livros' else '[]'::jsonb end) with ordinality as livros(l, pos)
      where jsonb_typeof(l) = 'object'
    )
  ) as dados, p.atualizado_em
from public.perfis p;

revoke all on public.perfis_publicos from anon, public, authenticated;
grant select on public.perfis_publicos to authenticated;


-- Login e verificação de @ são os únicos RPCs privilegiados que precisam ser anônimos.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.prosecdef and p.proname in ('criar_clube','definir_favoritos_do_clube','e_membro','e_moderadora','e_organizadora','entrar_na_leitura_junta','entrar_no_clube','entrar_no_desafio','le_junto','le_junto_ativa','minha_pagina_no_coread','mudar_papel','novo_codigo','papel_de','participa_do_desafio','pode_sugerir','recados_guardados')
      and has_function_privilege('anon',p.oid,'EXECUTE')
  loop
    -- preserva grants explícitos existentes de authenticated; herança de PUBLIC precisa ser convertida
    if has_function_privilege('authenticated',f.sig::oid,'EXECUTE') then
      execute format('grant execute on function %s to authenticated',f.sig);
    end if;
    execute format('revoke execute on function %s from public, anon',f.sig);
  end loop;
end $$;

-- A consulta de cargo só pode ser feita por quem pertence ao grupo.
create or replace function public.papel_de(c uuid,u uuid) returns text
language sql stable security definer set search_path='' as $$
  select papel from public.membros where clube_id=c and usuario_id=u and public.e_membro(c);
$$;
revoke execute on function public.papel_de(uuid,uuid) from public,anon;
grant execute on function public.papel_de(uuid,uuid) to authenticated;

-- Campos de identidade não podem ser mudados por UPDATE: preserva upserts normais.
create or replace function public.impedir_troca_vinculo() returns trigger
language plpgsql set search_path='' as $$
declare campo text;
begin
  foreach campo in array tg_argv loop
    if (to_jsonb(old)->campo) is distinct from (to_jsonb(new)->campo) then
      raise exception 'vínculo não pode ser alterado' using errcode='42501';
    end if;
  end loop;
  return new;
end $$;
revoke execute on function public.impedir_troca_vinculo() from public,anon,authenticated;
drop trigger if exists proteger_vinculo on public.fichas;
create trigger proteger_vinculo before update on public.fichas for each row execute function public.impedir_troca_vinculo('clube_livro_id','autor');
drop trigger if exists proteger_vinculo on public.progresso_leitura;
create trigger proteger_vinculo before update on public.progresso_leitura for each row execute function public.impedir_troca_vinculo('clube_livro_id','usuario_id');
drop trigger if exists proteger_vinculo on public.leitura_junta_pessoas;
create trigger proteger_vinculo before update on public.leitura_junta_pessoas for each row execute function public.impedir_troca_vinculo('leitura_id','usuario_id');
drop trigger if exists proteger_vinculo on public.desafio_participantes;
create trigger proteger_vinculo before update on public.desafio_participantes for each row execute function public.impedir_troca_vinculo('desafio_id','usuario_id');

-- Funções de parsing não precisam resolver objetos do search_path do chamador.
alter function public.titulo_normalizado(text) set search_path='';
alter function public.data_ou_nada(text) set search_path='';
alter function public.usuario_valido(text) set search_path='';

-- Serializa as tentativas por usuário para impedir ultrapassar a cota concorrente.
create index if not exists tentativas_login_usuario_em_idx on public.tentativas_login(usuario,em);
create or replace function public.email_para_entrar(p_usuario text,p_senha text) returns text
language plpgsql volatile security definer set search_path='' as $$
declare
  u text:=lower(btrim(replace(coalesce(p_usuario,''),'@','')));
  v_email text;
  v_hash text;
begin
  if u='' or char_length(u)>128 or p_senha is null or char_length(p_senha)>1024 then return null; end if;
  perform pg_advisory_xact_lock(hashtextextended(u,0));
  delete from public.tentativas_login where em<now()-interval '1 day';
  if (select count(*) from public.tentativas_login where usuario=u and em>now()-interval '15 minutes')>=8 then
    raise exception 'muitas tentativas, espere alguns minutos';
  end if;
  insert into public.tentativas_login(usuario) values(u);
  select au.email,au.encrypted_password into v_email,v_hash from auth.users au join public.perfis p on p.id=au.id where lower(p.usuario)=u;
  if v_email is null or v_hash is null or extensions.crypt(p_senha,v_hash)<>v_hash then return null; end if;
  return v_email;
end $$;
revoke execute on function public.email_para_entrar(text,text) from public;
grant execute on function public.email_para_entrar(text,text) to anon,authenticated;

-- Cota por conta, persistida e atômica em todas as instâncias da Vercel.
create table if not exists public.limites_api_descoberta(
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  janela timestamptz not null,
  quantidade int not null check(quantidade between 1 and 40)
);
alter table public.limites_api_descoberta enable row level security;
revoke all on public.limites_api_descoberta from public,anon,authenticated;
create or replace function public.consumir_limite_descoberta() returns boolean
language plpgsql volatile security definer set search_path='' as $$
declare eu uuid:=auth.uid(); agora timestamptz:=clock_timestamp(); ok boolean;
begin
  if eu is null then return false; end if;
  insert into public.limites_api_descoberta as c(usuario_id,janela,quantidade) values(eu,agora,1)
  on conflict(usuario_id) do update set
    janela=case when c.janela<=agora-interval '1 hour' then agora else c.janela end,
    quantidade=case when c.janela<=agora-interval '1 hour' then 1 else c.quantidade+1 end
  where c.janela<=agora-interval '1 hour' or c.quantidade<40
  returning true into ok;
  return coalesce(ok,false);
end $$;
revoke execute on function public.consumir_limite_descoberta() from public,anon;
grant execute on function public.consumir_limite_descoberta() to authenticated;
