// Banco descartável em memória: verifica a projeção pública e as revogações de acesso.
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const sql = nome => fs.readFileSync(new URL("../supabase/" + nome, import.meta.url), "utf8");
await db.exec(`create role anon; create role authenticated;
  create table public.perfis(id integer primary key, usuario text, nome text, dados jsonb, atualizado_em timestamptz);
  alter table perfis enable row level security;`);
const caderno = { publico: true, nome: "Caderno de teste", capa: "rosa", paginas: {"2026":[{ id:"teste", texto:"página pública" }]}, anotacoes: { "livro": ["privado"] }, outroCampoPrivado: "não publicar" };
await db.query("insert into perfis values (1,'publica','Publica',$1,now()),(2,'privada','Privada',$2,now()),(3,'sem-escolha','Sem escolha',$3,now()),(4,'string','String',$4,now())", [
  JSON.stringify({ caderno, livros: [{ id:"livro", anotacao:"privada", trechos:[], sessoes:[] }] }),
  JSON.stringify({ caderno: { ...caderno, publico: false } }),
  JSON.stringify({ caderno: { ...caderno, publico: undefined } }),
  JSON.stringify({ caderno: { ...caderno, publico: "true" } }),
]);
const verificar = async () => {
  await db.exec("set role authenticated");
  const { rows } = await db.query("select id,dados from perfis_publicos order by id");
  const prefs = rows[0].dados.caderno;
  assert.equal(prefs.publico, true);
  assert.equal(prefs.nome,caderno.nome);
  assert.deepEqual(prefs.paginas,caderno.paginas);
  assert.equal(prefs.capa,caderno.capa);
  assert(!("anotacoes" in prefs));
  assert(!("outroCampoPrivado" in prefs));
  assert(!("anotacao" in rows[0].dados.livros[0]));
  assert(rows.slice(1).every(r=>!("caderno" in r.dados)));
  await assert.rejects(db.query("select * from perfis"));
  await db.exec("reset role;set role anon");
  await assert.rejects(db.query("select dados from perfis_publicos"));
  await db.exec("reset role");
};
for (const nome of ["estabilizacao-perfis-publicos.sql", "caderno-publico-2026-12-17.sql"]) {
  await db.exec(sql(nome));
  await db.exec(sql(nome));
  await verificar();
}
for (const nome of ["social.sql", "banco-completo.sql"]) {
  const trecho=sql(nome);
  const inicio=trecho.indexOf("drop view if exists public.perfis_publicos;");
  const fim=trecho.indexOf("grant select on public.perfis_publicos to authenticated;",inicio)+"grant select on public.perfis_publicos to authenticated;".length;
  assert(inicio>=0 && fim>inicio);
  await db.exec(trecho.slice(inicio,fim));
  await verificar();
}
await db.exec("update perfis set dados = jsonb_set(dados, '{caderno,publico}', 'false'::jsonb) where id=1;set role authenticated");
assert.equal((await db.query("select count(*)::int as n from perfis_publicos where dados ? 'caderno'")).rows[0].n,0);
console.log("Caderninho público: 4 instalações, opt-in explícito, anotações preservadas, acesso anônimo bloqueado e revogação OK.");
await db.close();
