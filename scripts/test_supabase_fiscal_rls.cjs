'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');

async function main() {
  const db = new PGlite();
  const a = '10000000-0000-4000-8000-000000000001';
  const b = '10000000-0000-4000-8000-000000000002';
  const gestorA = '20000000-0000-4000-8000-000000000001';
  const contadorA = '20000000-0000-4000-8000-000000000002';
  const gestorB = '20000000-0000-4000-8000-000000000003';
  const operadorA = '20000000-0000-4000-8000-000000000004';
  const estranho = '20000000-0000-4000-8000-000000000005';
  const migration = name => fs.readFileSync(path.join(__dirname, '../supabase/migrations', name), 'utf8');
  try {
    await db.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;
      CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      GRANT USAGE ON SCHEMA auth TO authenticated, anon;
      GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated, anon;`);
    await db.exec(migration('20261112200130_agrotech_tenants_base.sql'));
    await db.exec(migration('20261112200142_agrotech_lcdpr_base.sql'));
    for (const id of [gestorA, contadorA, gestorB, operadorA, estranho]) await db.query('INSERT INTO auth.users (id) VALUES ($1)', [id]);
    await db.query('INSERT INTO public.agrotech_tenants(id,nome) VALUES ($1,$2),($3,$4)', [a,'A',b,'B']);
    for (const [tenant,user,role] of [[a,gestorA,'gestor'],[a,contadorA,'contador'],[a,operadorA,'operador'],[b,gestorB,'gestor']])
      await db.query('INSERT INTO public.agrotech_tenant_members(tenant_id,user_id,papel) VALUES($1,$2,$3)', [tenant,user,role]);
    await db.exec('SET ROLE authenticated');
    async function identity(id) { await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [id]); }
    const insert = tenant => db.query("INSERT INTO public.agrotech_lcdpr_lancamentos (tenant_id,data_lancamento,descricao,tipo,valor_centavos) VALUES ($1,'2026-01-01','Teste','receita',12345)", [tenant]);
    await identity(gestorA);
    await insert(a);
    assert.equal((await db.query("UPDATE public.agrotech_lcdpr_lancamentos SET descricao='Revisado' RETURNING id")).rows.length, 1);
    await assert.rejects(insert(b), /row-level security/i);
    await assert.rejects(db.query("INSERT INTO public.agrotech_lcdpr_lancamentos (tenant_id,created_by,data_lancamento,descricao,tipo,valor_centavos) VALUES ($1,$2,'2026-01-01','Teste','receita',1)",[a,gestorB]), /permission denied/i);
    await assert.rejects(db.query('UPDATE public.agrotech_lcdpr_lancamentos SET tenant_id=$1', [b]), /permission denied/i);
    await assert.rejects(db.query('DELETE FROM public.agrotech_lcdpr_lancamentos'), /permission denied/i);
    await assert.rejects(db.query("INSERT INTO public.agrotech_lcdpr_lancamentos (tenant_id,data_lancamento,descricao,tipo,valor_centavos) VALUES ($1,'2026-01-01',' ','receita',0)",[a]), /check constraint/i);
    await identity(gestorB);
    assert.equal((await db.query('SELECT * FROM public.agrotech_lcdpr_lancamentos')).rows.length, 0);
    assert.equal((await db.query("UPDATE public.agrotech_lcdpr_lancamentos SET descricao='Indevido' RETURNING id")).rows.length, 0);
    await insert(b);
    assert.deepEqual((await db.query('SELECT tenant_id,created_by FROM public.agrotech_lcdpr_lancamentos')).rows, [{tenant_id:b,created_by:gestorB}]);
    await identity(contadorA);
    assert.deepEqual((await db.query('SELECT tenant_id,created_by FROM public.agrotech_lcdpr_lancamentos')).rows, [{tenant_id:a,created_by:gestorA}]);
    await assert.rejects(insert(a), /row-level security/i);
    assert.equal((await db.query("UPDATE public.agrotech_lcdpr_lancamentos SET descricao='Indevido' RETURNING id")).rows.length, 0);
    for (const user of [operadorA, estranho, '']) {
      await identity(user);
      assert.equal((await db.query('SELECT id FROM public.agrotech_lcdpr_lancamentos')).rows.length, 0);
      await assert.rejects(insert(a), /row-level security/i);
    }
    await db.exec('RESET ROLE; SET ROLE anon');
    await assert.rejects(db.query('SELECT * FROM public.agrotech_lcdpr_lancamentos'), /permission denied/i);
    console.log('OK: fiscal em PostgreSQL simulado: isolamento de tenants, papéis, integridade e bloqueio de escrita indevida.');
  } finally { await db.close(); }
}
main().catch(err => { console.error(err); process.exitCode = 1; });
