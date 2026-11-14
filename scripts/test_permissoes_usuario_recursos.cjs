'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PGlite}=require('@electric-sql/pglite');
const sql=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
async function main(){
 const db=new PGlite();
 const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002';
 const u='20000000-0000-4000-8000-000000000001',v='20000000-0000-4000-8000-000000000002';
 try {
  await db.exec(`CREATE ROLE anon NOLOGIN;CREATE ROLE authenticated NOLOGIN;CREATE SCHEMA auth;CREATE TABLE auth.users(id uuid PRIMARY KEY);
   CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
   GRANT USAGE ON SCHEMA auth TO anon,authenticated;GRANT EXECUTE ON FUNCTION auth.uid() TO anon,authenticated;`);
  for(const p of ['supabase/migrations/20261112200130_agrotech_tenants_base.sql','experimentos/sql/recursos_fazenda_somente_leitura.sql','experimentos/sql/permissoes_usuario_recursos.sql']) await db.exec(sql(p));
  await db.query('INSERT INTO auth.users(id) VALUES($1),($2)',[u,v]);
  await db.query('INSERT INTO public.agrotech_tenants(id,nome) VALUES($1,$2),($3,$4)',[a,'Fazenda A',b,'Fazenda B']);
  await db.query('INSERT INTO public.agrotech_tenant_members(tenant_id,user_id,papel) VALUES($1,$2,$3),($4,$5,$6)',[a,u,'proprietario',b,v,'contador']);
  await db.query('INSERT INTO public.agrotech_recursos_fazenda_experimento(tenant_id,recurso,habilitado) VALUES($1,$2,true),($1,$3,false),($1,$4,true),($5,$2,true)',[a,'FISCAL','CREDITO','OEE_FROTAS',b]);
  // Recurso e usuário precisam estar habilitados independentemente; padrão fechado.
  await db.query('INSERT INTO public.agrotech_usuario_recursos_experimento(tenant_id,user_id,recurso,habilitado) VALUES($1,$2,$3,true),($1,$2,$4,true),($5,$6,$3,true)',[a,u,'FISCAL','CREDITO',b,v]);
  await db.query('INSERT INTO public.agrotech_usuario_recursos_experimento(tenant_id,user_id,recurso) VALUES($1,$2,$3)',[a,u,'OEE_FROTAS']);
  await assert.rejects(db.query('INSERT INTO public.agrotech_usuario_recursos_experimento(tenant_id,user_id,recurso) VALUES($1,$2,$3)',[b,u,'FISCAL']),/foreign key/i);
  await assert.rejects(db.query('INSERT INTO public.agrotech_usuario_recursos_experimento(tenant_id,user_id,recurso) VALUES($1,$2,$3)',[b,v,'OEE_FROTAS']),/foreign key/i);
  await db.exec('SET ROLE authenticated');
  const identidade=id=>db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[id]);
  await identidade(u);
  let r=await db.query('SELECT tenant_id,user_id,recurso,habilitado FROM public.agrotech_usuario_recursos_experimento ORDER BY recurso');
  assert.deepEqual(r.rows,[{tenant_id:a,user_id:u,recurso:'CREDITO',habilitado:true},{tenant_id:a,user_id:u,recurso:'FISCAL',habilitado:true},{tenant_id:a,user_id:u,recurso:'OEE_FROTAS',habilitado:false}]);
  // Exemplo apenas de leitura: ambos os níveis devem estar habilitados.
  r=await db.query(`SELECT p.recurso FROM public.agrotech_usuario_recursos_experimento p JOIN public.agrotech_recursos_fazenda_experimento f USING(tenant_id,recurso) WHERE p.habilitado AND f.habilitado`);
  assert.deepEqual(r.rows,[{recurso:'FISCAL'}]);
  for(const q of ['UPDATE public.agrotech_usuario_recursos_experimento SET habilitado=true','DELETE FROM public.agrotech_usuario_recursos_experimento']) await assert.rejects(db.query(q),/permission denied/i);
  await assert.rejects(db.query('INSERT INTO public.agrotech_usuario_recursos_experimento VALUES($1,$2,$3,true)',[a,u,'OEE_FROTAS']),/permission denied/i);
  await identidade(v);r=await db.query('SELECT tenant_id,user_id,recurso FROM public.agrotech_usuario_recursos_experimento');
  assert.deepEqual(r.rows,[{tenant_id:b,user_id:v,recurso:'FISCAL'}]);
  await identidade('');assert.equal((await db.query('SELECT * FROM public.agrotech_usuario_recursos_experimento')).rows.length,0);
  await db.exec('RESET ROLE; SET ROLE anon');await assert.rejects(db.query('SELECT * FROM public.agrotech_usuario_recursos_experimento'),/permission denied/i);
  await db.exec('RESET ROLE');await db.query('DELETE FROM public.agrotech_tenant_members WHERE tenant_id=$1 AND user_id=$2',[a,u]);
  assert.equal((await db.query('SELECT count(*)::int AS n FROM public.agrotech_usuario_recursos_experimento WHERE user_id=$1',[u])).rows[0].n,0);
  console.log('OK: habilitação experimental por usuário e fazenda, padrões fechados, isolamento e remoção de vínculos em PGlite.');
 }finally{await db.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
