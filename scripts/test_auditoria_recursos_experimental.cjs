'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
const sql = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
async function main() {
 const db = new PGlite();
 const tenant='10000000-0000-4000-8000-000000000001', ator='20000000-0000-4000-8000-000000000001';
 try {
  await db.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE SCHEMA auth;
   CREATE TABLE auth.users(id uuid PRIMARY KEY);
   CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
   GRANT USAGE ON SCHEMA auth TO authenticated, anon; GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated, anon;`);
  await db.exec(sql('supabase/migrations/20261112200130_agrotech_tenants_base.sql'));
  await db.exec(sql('experimentos/sql/recursos_fazenda_somente_leitura.sql'));
  await db.exec(sql('experimentos/sql/auditoria_recursos_experimental.sql'));
  await db.query('INSERT INTO auth.users(id) VALUES ($1)',[ator]);
  await db.query('INSERT INTO public.agrotech_tenants(id,nome) VALUES ($1,$2)',[tenant,'Fazenda teste']);
  await assert.rejects(db.query('INSERT INTO public.agrotech_recursos_fazenda_experimento VALUES ($1,$2,true)',[tenant,'FISCAL']),/ATOR_OBRIGATORIO/);
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[ator]);
  await db.query('INSERT INTO public.agrotech_recursos_fazenda_experimento VALUES ($1,$2,false)',[tenant,'FISCAL']);
  await db.query('UPDATE public.agrotech_recursos_fazenda_experimento SET habilitado=true WHERE tenant_id=$1',[tenant]);
  await db.query('UPDATE public.agrotech_recursos_fazenda_experimento SET habilitado=true WHERE tenant_id=$1',[tenant]);
  let r=await db.query('SELECT tenant_id,ator_id,recurso,acao,anterior,atual FROM agrotech_auditoria_experimento.eventos_recursos ORDER BY id');
  assert.deepEqual(r.rows,[{tenant_id:tenant,ator_id:ator,recurso:'FISCAL',acao:'INSERT',anterior:null,atual:false},{tenant_id:tenant,ator_id:ator,recurso:'FISCAL',acao:'UPDATE',anterior:false,atual:true}]);
  await assert.rejects(db.query('UPDATE public.agrotech_recursos_fazenda_experimento SET recurso=$1',['CREDITO']),/IDENTIDADE_IMUTAVEL/);
  await db.exec('BEGIN; UPDATE public.agrotech_recursos_fazenda_experimento SET habilitado=false; ROLLBACK;');
  assert.equal((await db.query('SELECT count(*)::int AS n FROM agrotech_auditoria_experimento.eventos_recursos')).rows[0].n,2);
  assert.equal((await db.query('SELECT habilitado FROM public.agrotech_recursos_fazenda_experimento')).rows[0].habilitado,true);
  await db.exec('SET ROLE authenticated');
  await assert.rejects(db.query('SELECT * FROM agrotech_auditoria_experimento.eventos_recursos'),/permission denied/i);
  await assert.rejects(db.query('UPDATE public.agrotech_recursos_fazenda_experimento SET habilitado=false'),/permission denied/i);
  await db.exec('RESET ROLE;');
  await db.query('DELETE FROM public.agrotech_recursos_fazenda_experimento WHERE tenant_id=$1',[tenant]);
  r=await db.query('SELECT acao,anterior,atual FROM agrotech_auditoria_experimento.eventos_recursos ORDER BY id DESC LIMIT 1');
  assert.deepEqual(r.rows,[{acao:'DELETE',anterior:true,atual:null}]);
  console.log('OK: auditoria experimental transacional, negação de escrita e rollback em PGlite.');
 } finally { await db.close(); }
}
main().catch(e=>{ console.error(e);process.exitCode=1; });
