'use strict';
const { PGlite } = require('@electric-sql/pglite');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
async function main() {
  const db = new PGlite();
  const a = '10000000-0000-4000-8000-000000000001', b = '10000000-0000-4000-8000-000000000002';
  const ua = '20000000-0000-4000-8000-000000000001', ub = '20000000-0000-4000-8000-000000000002';
  const sql = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
  try {
    await db.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE SCHEMA auth;
      CREATE TABLE auth.users(id uuid PRIMARY KEY);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      GRANT USAGE ON SCHEMA auth TO authenticated, anon; GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated, anon;`);
    await db.exec(sql('supabase/migrations/20261112200130_agrotech_tenants_base.sql'));
    await db.exec(sql('experimentos/sql/recursos_fazenda_somente_leitura.sql'));
    await db.query('INSERT INTO auth.users(id) VALUES ($1),($2)', [ua, ub]);
    await db.query('INSERT INTO public.agrotech_tenants(id,nome) VALUES ($1,$2),($3,$4)', [a, 'Fazenda A', b, 'Fazenda B']);
    await db.query('INSERT INTO public.agrotech_tenant_members(tenant_id,user_id,papel) VALUES ($1,$2,$3),($4,$5,$6)', [a,ua,'proprietario',b,ub,'contador']);
    await db.query('INSERT INTO public.agrotech_recursos_fazenda_experimento(tenant_id,recurso,habilitado) VALUES ($1,$2,true),($3,$4,false)', [a,'FISCAL',b,'CREDITO']);
    await assert.rejects(db.query('INSERT INTO public.agrotech_recursos_fazenda_experimento(tenant_id,recurso) VALUES ($1,$2)', [a,'OUTRO']), /check constraint/i);
    await db.exec('SET ROLE authenticated');
    for (const [uid, tenant, modulo] of [[ua,a,'FISCAL'],[ub,b,'CREDITO']]) {
      await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[uid]);
      const result = await db.query('SELECT tenant_id,recurso FROM public.agrotech_recursos_fazenda_experimento');
      assert.deepEqual(result.rows, [{ tenant_id:tenant,recurso:modulo }]);
      await assert.rejects(db.query('UPDATE public.agrotech_recursos_fazenda_experimento SET habilitado=true'), /permission denied/i);
      await assert.rejects(db.query('INSERT INTO public.agrotech_recursos_fazenda_experimento VALUES ($1,$2,true)', [tenant,'OEE_FROTAS']), /permission denied/i);
      await assert.rejects(db.query('DELETE FROM public.agrotech_recursos_fazenda_experimento'), /permission denied/i);
    }
    await db.query("SELECT set_config('request.jwt.claim.sub','',false)");
    assert.equal((await db.query('SELECT * FROM public.agrotech_recursos_fazenda_experimento')).rows.length,0);
    await db.exec('RESET ROLE; SET ROLE anon');
    await assert.rejects(db.query('SELECT * FROM public.agrotech_recursos_fazenda_experimento'), /permission denied/i);
    console.log('OK: configuração experimental por fazenda isolada em PGlite; escrita e anônimo negados.');
  } finally { await db.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
