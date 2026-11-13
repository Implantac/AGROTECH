'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {PGlite}=require('@electric-sql/pglite');
const file=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
async function main(){
 const db=new PGlite();const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002';
 const u='20000000-0000-4000-8000-000000000001',v='20000000-0000-4000-8000-000000000002',c='20000000-0000-4000-8000-000000000003';
 const key='30000000-0000-4000-8000-000000000001',key2='30000000-0000-4000-8000-000000000002';
 const chamar=(tenant,chave,descricao=' Exemplo ',valor=100)=>db.query('SELECT agrotech_fiscal_experimento.criar_lancamento($1,$2,$3,$4,$5,$6) AS id',[tenant,chave,'2026-01-01',descricao,'receita',valor]);
 const identidade=id=>db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[id]);
 try{
  await db.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
   CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
   GRANT USAGE ON SCHEMA auth TO anon,authenticated; GRANT EXECUTE ON FUNCTION auth.uid() TO anon,authenticated;`);
  for(const p of ['supabase/migrations/20261112200130_agrotech_tenants_base.sql','supabase/migrations/20261112200142_agrotech_lcdpr_base.sql','supabase/migrations/20261112201246_agrotech_bloqueio_escrita_fiscal.sql','experimentos/sql/escrita_fiscal_idempotente.sql']) await db.exec(file(p));
  await db.query('INSERT INTO auth.users(id) VALUES($1),($2),($3)',[u,v,c]);
  await db.query('INSERT INTO public.agrotech_tenants(id,nome) VALUES($1,$2),($3,$4)',[a,'Fazenda A',b,'Fazenda B']);
  await db.query('INSERT INTO public.agrotech_tenant_members(tenant_id,user_id,papel) VALUES($1,$2,$3),($4,$5,$6),($7,$8,$9)',[a,u,'gestor',b,v,'gestor',a,c,'contador']);
  await db.exec('SET ROLE authenticated'); await identidade(u);
  await assert.rejects(chamar(a,key),/permission denied/i);
  await db.exec('RESET ROLE; GRANT USAGE ON SCHEMA agrotech_fiscal_experimento TO authenticated; GRANT EXECUTE ON FUNCTION agrotech_fiscal_experimento.criar_lancamento(uuid,uuid,date,text,text,bigint) TO authenticated; SET ROLE authenticated');
  await assert.rejects(db.query('SELECT * FROM agrotech_fiscal_experimento.auditoria'),/permission denied/i);
  await assert.rejects(db.query('SELECT * FROM agrotech_fiscal_experimento.requisicoes'),/permission denied/i);
  await assert.rejects(chamar(b,key),/ACESSO_NEGADO/);
  await assert.rejects(chamar(a,key,' ',100),/REQUISICAO_INVALIDA/);
  const id=(await chamar(a,key)).rows[0].id;assert.equal((await chamar(a,key,'Exemplo')).rows[0].id,id);
  await assert.rejects(chamar(a,key,'Alterado'),/CHAVE_CONFLITANTE/);
  await assert.rejects(db.query('INSERT INTO public.agrotech_lcdpr_lancamentos(tenant_id,data_lancamento,descricao,tipo,valor_centavos) VALUES($1,$2,$3,$4,$5)',[a,'2026-01-01','direto','receita',100]),/permission denied/i);
  await identidade(c);await assert.rejects(chamar(a,key2),/ACESSO_NEGADO/);
  await identidade(v);await assert.rejects(chamar(a,key),/ACESSO_NEGADO/);
  await identidade(u);await db.exec('BEGIN');await chamar(a,key2);await db.exec('ROLLBACK');
  // Falha de auditoria deve reverter não apenas o evento, mas também a reserva
  // de idempotência e o lançamento; não perder a possibilidade de nova tentativa.
  await db.exec(`RESET ROLE;
    CREATE FUNCTION agrotech_fiscal_experimento.falha_teste() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'FALHA_AUDITORIA_TESTE'; END $$;
    CREATE TRIGGER falha_teste BEFORE INSERT ON agrotech_fiscal_experimento.auditoria FOR EACH ROW EXECUTE FUNCTION agrotech_fiscal_experimento.falha_teste();
    SET ROLE authenticated`);
  await assert.rejects(chamar(a,key2),/FALHA_AUDITORIA_TESTE/);
  await db.exec('RESET ROLE');
  const n=await db.query('SELECT (SELECT count(*)::int FROM public.agrotech_lcdpr_lancamentos) AS lancamentos,(SELECT count(*)::int FROM agrotech_fiscal_experimento.requisicoes) AS requisicoes,(SELECT count(*)::int FROM agrotech_fiscal_experimento.auditoria) AS eventos');
  assert.deepEqual(n.rows,[{lancamentos:1,requisicoes:1,eventos:1}]);
  await db.exec('DROP TRIGGER falha_teste ON agrotech_fiscal_experimento.auditoria; SET ROLE authenticated');
  const novo=(await chamar(a,key2)).rows[0].id;assert.notEqual(novo,id);
  assert.equal((await chamar(a,key2)).rows[0].id,novo);
  await db.exec('RESET ROLE');
  const final=await db.query('SELECT (SELECT count(*)::int FROM public.agrotech_lcdpr_lancamentos) AS lancamentos,(SELECT count(*)::int FROM agrotech_fiscal_experimento.auditoria) AS eventos');
  assert.deepEqual(final.rows,[{lancamentos:2,eventos:2}]);
  await db.query('DELETE FROM public.agrotech_tenant_members WHERE tenant_id=$1 AND user_id=$2',[a,u]);await db.exec('SET ROLE authenticated');await identidade(u);await assert.rejects(chamar(a,key),/ACESSO_NEGADO/);
  console.log('OK: escrita experimental idempotente, isolamento, revogação e rollback em PGlite; sem JWT real.');
 } finally {await db.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
