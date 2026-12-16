// Executar APENAS em uma instância PostgreSQL descartável; PGlite usa memória local.
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite();
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',C='33333333-3333-4333-8333-333333333333',CL='44444444-4444-4444-8444-444444444444';
await db.exec(`create schema auth; create role authenticated; create role anon; grant usage on schema public,auth to authenticated,anon;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create table public.clubes(id uuid primary key);
create table public.membros(clube_id uuid,usuario_id uuid);
create function public.e_membro(c uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from membros where clube_id=c and usuario_id=auth.uid()) $$;
insert into auth.users values ('${A}'),('${B}'),('${C}'); insert into public.clubes values('${CL}');insert into public.membros values('${CL}','${A}'),('${CL}','${B}');`);
const old=fs.readFileSync(new URL('../supabase/social.sql',import.meta.url),'utf8');
await db.exec(old.slice(old.indexOf('create table if not exists public.desafios'),old.indexOf('-- foto (avatar) do clube')));
await db.exec(`grant select,insert,update,delete on all tables in schema public to authenticated; alter default privileges grant select,insert,update,delete on tables to authenticated;`);
const migration=fs.readFileSync(new URL('../supabase/desafios-2026-12-16.sql',import.meta.url),'utf8');
const antigo = (await db.query("insert into public.desafios(titulo,tipo,meta,inicio,fim,codigo,clube_id,criado_por) values('antigo clube','livros',3,'2026-01-01','2099-12-31','OLD123',$1,$2) returning id",[CL,A])).rows[0].id;
await db.query("insert into public.desafio_participantes(desafio_id,usuario_id,progresso) values($1,$2,1)",[antigo,A]);
await db.exec(migration);
await db.exec(migration); // idempotência
assert.equal((await db.query("select visibilidade,codigo from desafios where id=$1",[antigo])).rows[0].visibilidade,"clube");
assert.equal((await db.query("select codigo from desafios where id=$1",[antigo])).rows[0].codigo,null);
assert.equal((await db.query("select progresso from desafio_participantes where desafio_id=$1",[antigo])).rows[0].progresso,1);
async function as(u){await db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);}
async function one(sql,params=[]){return (await db.query(sql,params)).rows[0];}
async function create(vis,extra={}){const data={titulo:'test '+vis,tipo:'livros',meta:3,inicio:'2026-01-01',fim:'2099-12-31',visibilidade:vis,config:{},...extra};return (await one('select criar_desafio_v2($1::jsonb) id',[JSON.stringify(data)])).id;}
async function join(id,c=null){return (await one('select participar_desafio($1,$2) r',[id,c])).r;}
await as(A);
const privateId=await create('privado'), inviteId=await create('convite',{codigo:'ABC123'}),clubId=await create('clube',{clube_id:CL}),pubId=await create('publico',{entrada:'aprovacao',limite_participantes:2,mostrar_ranking:false,config:{juntos:true}});
assert.equal((await one('select count(*) n from listar_meus_desafios()')).n,5);
await as(C);
assert.equal((await one('select count(*) n from desafios')).n,1);
assert.equal((await join(privateId)).estado,'indisponivel');
assert.equal((await join(clubId)).estado,'indisponivel');
assert.equal((await join(null,'OLD123')).estado,'indisponivel');
assert.equal((await one('select ver_convite_desafio($1) p',['ABC123'])).p.id,inviteId);
assert.equal((await join(null,'ABC123')).estado,'entrou');
assert.equal((await join(pubId)).estado,'pendente');
assert.equal((await one('select count(*) n from desafio_participantes where desafio_id=$1',[pubId])).n,0);
await as(A);
await db.query('select responder_solicitacao_desafio($1,$2,true)',[pubId,C]);
await as(C);
assert.equal((await one('select count(*) n from desafio_participantes where desafio_id=$1',[pubId])).n,1);
assert.equal((await one('select total from resumos_desafios(array[$1::uuid])',[pubId])).total,2);
await assert.rejects(db.query('update desafio_participantes set desafio_id=$1 where desafio_id=$2',[inviteId,pubId]));
await as(B);
assert.equal((await join(pubId)).estado,'lotado');
assert.equal((await join(clubId)).estado,'entrou');
await as(A);
await assert.rejects(db.query('update desafios set meta=4 where id=$1',[pubId]));
await db.query("update desafios set descricao='teste editado' where id=$1",[pubId]);
await db.query("update desafios set cancelado_em=now() where id=$1",[pubId]);
await as(B);
assert.equal((await join(pubId)).estado,'encerrado');
await db.exec("reset role");
await db.query("delete from membros where usuario_id=$1",[B]);
await as(B);
assert.equal((await one('select count(*) n from desafios where id=$1',[clubId])).n,0);
console.log('RLS OK: criação atômica, privado, convite, clube, público, aprovação, lotação, ranking privado, regras travadas e cancelamento.');
await db.close();
