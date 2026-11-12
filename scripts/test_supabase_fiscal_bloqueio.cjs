'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
async function main() {
 const db = new PGlite();
 try {
  await db.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
   CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
   GRANT USAGE ON SCHEMA auth TO anon, authenticated; GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;`);
  for (const f of ['20261112200130_agrotech_tenants_base.sql','20261112200142_agrotech_lcdpr_base.sql','20261112201246_agrotech_bloqueio_escrita_fiscal.sql'])
    await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations',f),'utf8'));
  const user='20000000-0000-4000-8000-000000000001', tenant='10000000-0000-4000-8000-000000000001';
  await db.query('INSERT INTO auth.users(id) VALUES ($1)',[user]);
  await db.query('INSERT INTO public.agrotech_tenants(id,nome) VALUES ($1,$2)',[tenant,'Fazenda de teste']);
  await db.query('INSERT INTO public.agrotech_tenant_members(tenant_id,user_id,papel) VALUES ($1,$2,$3)',[tenant,user,'gestor']);
  await db.query('INSERT INTO public.agrotech_lcdpr_lancamentos(tenant_id,created_by,data_lancamento,descricao,tipo,valor_centavos) VALUES ($1,$2,$3,$4,$5,$6)',[tenant,user,'2026-01-01','Sintético','receita',100]);
  await db.exec('SET ROLE authenticated');await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)",[user]);
  assert.equal((await db.query('SELECT * FROM public.agrotech_lcdpr_lancamentos')).rows.length,1);
  await assert.rejects(db.query("INSERT INTO public.agrotech_lcdpr_lancamentos(tenant_id,data_lancamento,descricao,tipo,valor_centavos) VALUES ($1,'2026-01-01','Teste','receita',100)",[tenant]),/permission denied/i);
  await assert.rejects(db.query("UPDATE public.agrotech_lcdpr_lancamentos SET descricao='teste'"),/permission denied/i);
  await assert.rejects(db.query('DELETE FROM public.agrotech_lcdpr_lancamentos'),/permission denied/i);
  console.log('OK: gestor autorizado pode ler; INSERT, UPDATE e DELETE negados em PostgreSQL simulado.');
 } finally { await db.close(); }
}
main().catch(err=>{console.error(err);process.exitCode=1});
