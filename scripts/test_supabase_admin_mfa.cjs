'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {PGlite}=require('@electric-sql/pglite');
async function main(){
 const db=new PGlite();const a='20000000-0000-4000-8000-000000000001',b='20000000-0000-4000-8000-000000000002',c='20000000-0000-4000-8000-000000000003';
 try {
  await db.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
   CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT NULLIF(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $$SELECT COALESCE(NULLIF(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb)$$;
   GRANT USAGE ON SCHEMA auth TO authenticated, anon; GRANT EXECUTE ON FUNCTION auth.uid(),auth.jwt() TO authenticated, anon;`);
  for(const f of ['20261112200148_agrotech_admin_global_preparacao.sql','20261112210000_agrotech_verificar_admin_global.sql']) await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations',f),'utf8'));
  await db.query('INSERT INTO auth.users(id) VALUES ($1),($2),($3)',[a,b,c]);
  await db.query('INSERT INTO agrotech_privado.administradores_globais(user_id,ativo) VALUES ($1,true),($2,false)',[a,b]);
  await db.exec('SET ROLE authenticated');
  async function valid(uid,aal){await db.query("SELECT set_config('request.jwt.claim.sub', $1, false),set_config('request.jwt.claims',$2,false)",[uid,JSON.stringify(aal?{aal}:{})]);return (await db.query('SELECT public.agrotech_eh_admin_global() AS ativo')).rows[0].ativo}
  assert.equal(await valid(a,'aal2'),true);assert.equal(await valid(a,'aal1'),false);assert.equal(await valid(a,''),false);
  assert.equal(await valid(b,'aal2'),false);assert.equal(await valid(c,'aal2'),false);assert.equal(await valid('','aal2'),false);
  await assert.rejects(db.query('SELECT * FROM agrotech_privado.administradores_globais'),/permission denied/i);
  await assert.rejects(db.query('SELECT public.agrotech_eh_admin_global($1)',[a]),/does not exist/i);
  await db.exec('RESET ROLE; SET ROLE anon');await assert.rejects(db.query('SELECT public.agrotech_eh_admin_global()'),/permission denied/i);
  console.log('OK: verificação global exige registro ativo e MFA AAL2; dados privados e usuário arbitrário inacessíveis em PostgreSQL simulado.');
 }finally{await db.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
