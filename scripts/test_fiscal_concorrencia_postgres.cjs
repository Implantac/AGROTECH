'use strict';
// PostgreSQL local descartável, exclusivamente por socket Unix privado.
// Não usa Supabase, JWT real, rede TCP ou dados do workspace.
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {Client}=require('pg');
const file=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
function executar(cmd,args){const r=spawnSync(cmd,args,{encoding:'utf8'});if(r.status!==0) throw Error(`Falha ao iniciar PostgreSQL local: ${cmd}\n${r.stderr || r.stdout}`);return r.stdout;}
async function main(){
 const bin=executar('pg_config',['--bindir']).trim(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'agrotech-pg-'));
 const data=path.join(dir,'data'),socket=path.join(dir,'socket'),log=path.join(dir,'postgres.log');fs.mkdirSync(socket,{mode:0o700});let started=false;const clients=[];
 const a='10000000-0000-4000-8000-000000000001',u='20000000-0000-4000-8000-000000000001',k1='30000000-0000-4000-8000-000000000001',k2='30000000-0000-4000-8000-000000000002';
 try{
  executar(path.join(bin,'initdb'),['-D',data,'--auth=trust','--no-locale','--encoding=UTF8']);
  executar(path.join(bin,'pg_ctl'),['-D',data,'-l',log,'-o',`-c listen_addresses='' -k ${socket} -p 5432`,'-w','start']);started=true;
  async function conectar(){const c=new Client({host:socket,port:5432,user:os.userInfo().username,database:'postgres'});await c.connect();clients.push(c);return c;}
  const admin=await conectar(),c1=await conectar(),c2=await conectar();
  await admin.query(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
   CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
   GRANT USAGE ON SCHEMA auth TO anon,authenticated; GRANT EXECUTE ON FUNCTION auth.uid() TO anon,authenticated;`);
  for(const p of ['supabase/migrations/20261112200130_agrotech_tenants_base.sql','supabase/migrations/20261112200142_agrotech_lcdpr_base.sql','supabase/migrations/20261112201246_agrotech_bloqueio_escrita_fiscal.sql','experimentos/sql/escrita_fiscal_idempotente.sql']) await admin.query(file(p));
  await admin.query('INSERT INTO auth.users(id) VALUES($1)',[u]);await admin.query('INSERT INTO public.agrotech_tenants(id,nome) VALUES($1,$2)',[a,'Teste']);
  await admin.query('INSERT INTO public.agrotech_tenant_members(tenant_id,user_id,papel) VALUES($1,$2,$3)',[a,u,'gestor']);
  // Concessão apenas neste cluster descartável; o SQL experimental não a concede.
  await admin.query('GRANT USAGE ON SCHEMA agrotech_fiscal_experimento TO authenticated; GRANT EXECUTE ON FUNCTION agrotech_fiscal_experimento.criar_lancamento(uuid,uuid,date,text,text,bigint) TO authenticated');
  for(const c of [c1,c2]){await c.query('SET ROLE authenticated');await c.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[u]);}
  const criar=(c,key)=>c.query('SELECT agrotech_fiscal_experimento.criar_lancamento($1,$2,$3,$4,$5,$6) AS id',[a,key,'2026-01-01','Sintético','receita',100]);
  await c1.query('BEGIN');const first=(await criar(c1,k1)).rows[0].id;
  await c2.query('BEGIN');await c2.query("SET LOCAL lock_timeout='300ms'");
  await assert.rejects(criar(c2,k1),e=>e.code==='55P03');await c2.query('ROLLBACK');
  await c1.query('COMMIT');assert.equal((await criar(c2,k1)).rows[0].id,first);
  let n=await admin.query('SELECT (SELECT count(*)::int FROM public.agrotech_lcdpr_lancamentos) AS lancamentos,(SELECT count(*)::int FROM agrotech_fiscal_experimento.auditoria) AS eventos');assert.deepEqual(n.rows,[{lancamentos:1,eventos:1}]);
  // Revogar vínculo aguarda a transação em curso; depois da revogação nova chamada é negada.
  await c1.query('BEGIN');await criar(c1,k2);await admin.query('BEGIN');await admin.query("SET LOCAL lock_timeout='300ms'");
  await assert.rejects(admin.query('DELETE FROM public.agrotech_tenant_members WHERE tenant_id=$1 AND user_id=$2',[a,u]),e=>e.code==='55P03');
  await admin.query('ROLLBACK');await c1.query('COMMIT');await admin.query('DELETE FROM public.agrotech_tenant_members WHERE tenant_id=$1 AND user_id=$2',[a,u]);
  await assert.rejects(criar(c2,k2),e=>e.message.includes('ACESSO_NEGADO'));
  n=await admin.query('SELECT (SELECT count(*)::int FROM public.agrotech_lcdpr_lancamentos) AS lancamentos,(SELECT count(*)::int FROM agrotech_fiscal_experimento.auditoria) AS eventos');assert.deepEqual(n.rows,[{lancamentos:2,eventos:2}]);
  console.log('OK: PostgreSQL local real em conexões distintas: contenção por chave, idempotência e revogação concorrente.');
 } finally {
  for(const c of clients)try{await c.end();}catch{}
  if(started)try{executar(path.join(bin,'pg_ctl'),['-D',data,'-m','immediate','-w','stop']);}catch(e){console.error('Falha ao encerrar cluster descartável:',e.message);}
  fs.rmSync(dir,{recursive:true,force:true});
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
