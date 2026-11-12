'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
async function main() {
 const db = new PGlite();
 const user='20000000-0000-4000-8000-000000000001', other='20000000-0000-4000-8000-000000000002';
 const A='10000000-0000-4000-8000-000000000001', B='10000000-0000-4000-8000-000000000002';
 try {
  await db.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  GRANT USAGE ON SCHEMA auth TO authenticated, anon; GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated, anon;`);
  for (const file of ['20261112200130_agrotech_tenants_base.sql','20261112200148_agrotech_admin_global_preparacao.sql'])
   await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations',file),'utf8'));
  assert.equal((await db.query('SELECT user_id FROM agrotech_privado.administradores_globais')).rows.length,0);
  await db.query('INSERT INTO auth.users(id) VALUES ($1),($2)',[user,other]);
  await db.query('INSERT INTO public.agrotech_tenants(id,nome) VALUES ($1,$2),($3,$4)',[A,'Fazenda A',B,'Fazenda B']);
  await db.query('INSERT INTO public.agrotech_tenant_members(tenant_id,user_id,papel) VALUES ($1,$2,$3)',[A,user,'gestor']);
  await db.query('INSERT INTO agrotech_privado.administradores_globais(user_id) VALUES ($1)',[user]);
  assert.equal((await db.query('SELECT ativo FROM agrotech_privado.administradores_globais WHERE user_id=$1',[user])).rows[0].ativo,false);
  await db.query('UPDATE agrotech_privado.administradores_globais SET ativo=true WHERE user_id=$1',[user]);
  await db.exec('SET ROLE authenticated');
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)",[user]);
  for (const sql of ['SELECT * FROM agrotech_privado.administradores_globais','INSERT INTO agrotech_privado.administradores_globais(user_id) VALUES ($1)','UPDATE agrotech_privado.administradores_globais SET ativo=true','DELETE FROM agrotech_privado.administradores_globais'])
   await assert.rejects(db.query(sql,sql.includes('$1')?[other]:[]),/permission denied/i);
  assert.deepEqual((await db.query('SELECT id FROM public.agrotech_tenants ORDER BY id')).rows.map(r=>r.id),[A]);
  await db.exec('RESET ROLE; SET ROLE anon');
  await assert.rejects(db.query('SELECT * FROM agrotech_privado.administradores_globais'),/permission denied/i);
  console.log('OK: registro vazio, padrão inativo, acesso negado ao navegador e nenhuma ampliação RLS, em PostgreSQL simulado.');
 } finally { await db.close(); }
}
main().catch(err=>{console.error(err);process.exitCode=1});
