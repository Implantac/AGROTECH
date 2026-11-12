'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');

async function main() {
  const db = new PGlite();
  const tenantA = '10000000-0000-4000-8000-000000000001';
  const tenantB = '10000000-0000-4000-8000-000000000002';
  const userA = '20000000-0000-4000-8000-000000000001';
  const userB = '20000000-0000-4000-8000-000000000002';
  const userC = '20000000-0000-4000-8000-000000000003';
  try {
    // Contrato mínimo Supabase simulado: não é um teste de implantação remota.
    await db.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;
      CREATE SCHEMA auth;
      CREATE TABLE auth.users(id uuid PRIMARY KEY);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      GRANT USAGE ON SCHEMA auth TO authenticated, anon;
      GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated, anon;`);
    const migration = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261112200130_agrotech_tenants_base.sql'), 'utf8');
    await db.exec(migration);
    await db.query('INSERT INTO auth.users(id) VALUES ($1), ($2), ($3)', [userA, userB, userC]);
    await db.query('INSERT INTO public.agrotech_tenants(id,nome) VALUES ($1,$2),($3,$4)', [tenantA,'Fazenda A',tenantB,'Fazenda B']);
    await db.query('INSERT INTO public.agrotech_tenant_members(tenant_id,user_id,papel) VALUES ($1,$2,$3),($4,$5,$6)', [tenantA,userA,'gestor',tenantB,userB,'contador']);
    await db.exec('SET ROLE authenticated');
    async function identity(id) { await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [id]); }
    for (const [user, tenant] of [[userA, tenantA], [userB, tenantB]]) {
      await identity(user);
      let r = await db.query('SELECT id FROM public.agrotech_tenants ORDER BY id');
      assert.deepEqual(r.rows.map(x => x.id), [tenant]);
      const otherTenant = tenant === tenantA ? tenantB : tenantA;
      assert.equal((await db.query('SELECT id FROM public.agrotech_tenants WHERE id=$1', [otherTenant])).rows.length, 0);
      r = await db.query('SELECT tenant_id,user_id FROM public.agrotech_tenant_members');
      assert.deepEqual(r.rows, [{ tenant_id: tenant, user_id: user }]);
      await assert.rejects(db.query('UPDATE public.agrotech_tenant_members SET papel=$1 WHERE user_id=$2', ['proprietario',user]), /permission denied/i);
      await assert.rejects(db.query('INSERT INTO public.agrotech_tenant_members (tenant_id,user_id,papel) VALUES ($1,$2,$3)', [tenant === tenantA ? tenantB : tenantA,user,'proprietario']), /permission denied/i);
      await assert.rejects(db.query('DELETE FROM public.agrotech_tenants WHERE id=$1', [tenant]), /permission denied/i);
    }
    await identity('');
    assert.equal((await db.query('SELECT id FROM public.agrotech_tenants')).rows.length, 0);
    await identity(userC);
    assert.equal((await db.query('SELECT id FROM public.agrotech_tenants')).rows.length, 0);
    assert.equal((await db.query('SELECT user_id FROM public.agrotech_tenant_members')).rows.length, 0);
    await db.exec('RESET ROLE; SET ROLE anon');
    await assert.rejects(db.query('SELECT * FROM public.agrotech_tenants'), /permission denied/i);
    await assert.rejects(db.query('SELECT * FROM public.agrotech_tenant_members'), /permission denied/i);
    console.log('OK: RLS em Postgres local simulado, isolamento de dois tenants, sem vínculo, anônimo e proibição de escrita.');
  } finally { await db.close(); }
}
main().catch(err => { console.error(err); process.exitCode = 1; });
